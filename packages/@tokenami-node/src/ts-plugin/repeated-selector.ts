import { isCheckableSource } from '../source-files';
import type ts from 'typescript/lib/tsserverlibrary.js';
import * as TokenamiConfig from '@tokenami/config';
import type { createSelectorMatcher } from './matching-selector';
import type { ComposeMatcher } from '../compose-matcher';
import { isTokenPropertyAssignment, mayContainTokenProperty } from './common';
import { REPEATED_ARBITRARY_SELECTOR } from './error-codes';

export type RecordSelector = (
  node: ts.PropertyAssignment,
  selector: string,
  query?: string
) => void;

type SelectorSite = {
  selector: string;
  query?: string;
  unscoped?: SelectorSite;
  file: ts.SourceFile;
  start: number;
  length: number;
};

function selectorWarning(
  typescript: typeof ts,
  site: SelectorSite,
  related: SelectorSite,
  isFirst: boolean
): ts.Diagnostic {
  const { file, start, length, selector } = site;
  return {
    file,
    start,
    length,
    category: typescript.DiagnosticCategory.Warning,
    code: REPEATED_ARBITRARY_SELECTOR,
    messageText: `Repeated arbitrary selector '{${selector}}'. Consider a named selector.`,
    relatedInformation: [
      {
        file: related.file,
        start: related.start,
        length: related.length,
        category: typescript.DiagnosticCategory.Message,
        code: REPEATED_ARBITRARY_SELECTOR,
        messageText: isFirst ? 'Also used here.' : 'First used here.',
      },
    ],
  };
}

// The CLI streams files. Keep the first location and source text per selector,
// plus a bounded set of frequently referenced files for cross-file diagnostics.
const MAX_RELATED_FILES = 16;

export function createSelectorScan(typescript: typeof ts) {
  const firstUses = new Map<
    string,
    {
      fileName: string;
      text: string;
      start: number;
      length: number;
      reported: boolean;
    }
  >();
  const recentFiles = new Map<string, ts.SourceFile>();

  function remember(file: ts.SourceFile) {
    recentFiles.delete(file.fileName);
    recentFiles.set(file.fileName, file);
    if (recentFiles.size > MAX_RELATED_FILES) {
      recentFiles.delete(recentFiles.keys().next().value!);
    }
    return file;
  }

  return (sites: SelectorSite[], diagnostics: ts.Diagnostic[]) => {
    for (const site of sites) {
      const { selector, file, start, length } = site;
      const first = firstUses.get(selector);
      if (!first) {
        remember(file);
        firstUses.set(selector, {
          fileName: file.fileName,
          text: file.text,
          start,
          length,
          reported: false,
        });
        continue;
      }
      const relatedFile = remember(
        recentFiles.get(first.fileName) ??
          // The CLI formatter only reads the file name, text and line positions.
          // SourceMapSource provides those without reparsing, but lacks a SourceFile's AST.
          (typescript.createSourceMapSource(first.fileName, first.text) as ts.SourceFile)
      );
      const related = { selector, file: relatedFile, start: first.start, length: first.length };
      if (!first.reported) {
        diagnostics.push(selectorWarning(typescript, related, site, true));
        first.reported = true;
      }
      diagnostics.push(selectorWarning(typescript, site, related, false));
    }
  };
}

export class RepeatedSelectors {
  #selectorSites = new WeakMap<ts.SourceFile, SelectorSite[]>();
  #refreshDiagnostics?: () => void;
  #pendingBatch?: NodeJS.Immediate;
  #indexedFiles: readonly ts.SourceFile[] = [];
  #firstUses = new Map<string, SelectorSite[]>();
  #selectorIndex = new Map<string, SelectorSite[]>();
  #fileOrder = new WeakMap<ts.SourceFile, number>();

  constructor(
    private typescript: typeof ts,
    private config: TokenamiConfig.Config,
    private compose: ComposeMatcher,
    private suggestion: ReturnType<typeof createSelectorMatcher>['suggestion'],
    private suppressed: (node: ts.Node, file: ts.SourceFile) => boolean,
    refresh?: () => void,
    private matchesSource?: (fileName: string) => boolean
  ) {
    this.#refreshDiagnostics = refresh;
  }

  getWarnings(file: ts.SourceFile, files: readonly ts.SourceFile[]) {
    const warnings: ts.Diagnostic[] = [];
    if (this.#pendingBatch) return warnings;
    const sites = this.#getSites(file);
    if (!sites.length) return warnings;
    this.#updateSelectorIndex(files);
    if (this.#pendingBatch) return warnings;
    for (const site of sites) {
      const uses = this.#selectorIndex.get(site.selector);
      if (!uses?.[1]) continue;
      const current = this.#eligibleSite(site);
      if (!current) continue;
      let firstUses = this.#firstUses.get(site.selector);
      if (!firstUses) {
        firstUses = [];
        for (const use of uses) {
          const eligible = this.#eligibleSite(use);
          if (eligible) firstUses.push(eligible);
          if (firstUses.length === 2) break;
        }
        this.#firstUses.set(site.selector, firstUses);
      }
      const [first, second] = firstUses;
      if (!first || !second) continue;
      const isFirst = current === first;
      warnings.push(selectorWarning(this.typescript, current, isFirst ? second : first, isFirst));
    }
    return warnings;
  }

  #eligibleSite(site: SelectorSite): SelectorSite | undefined {
    const selector = `{${site.selector}}`;
    if (!this.suggestion({ selector, query: site.query })) return site;
    if (site.unscoped && !this.suggestion({ selector })) return site.unscoped;
  }

  #getSites(file: ts.SourceFile) {
    const cached = this.#selectorSites.get(file);
    if (cached) return cached;
    const { sites, record } = this.createCollector(file);
    this.#selectorSites.set(file, sites);
    if (file.isDeclarationFile || !isCheckableSource(file.fileName)) return sites;
    if (this.matchesSource && !this.matchesSource(file.fileName)) return sites;
    if (!mayContainTokenProperty(file.text)) return sites;

    const visit = (node: ts.Node) => {
      if (
        isTokenPropertyAssignment(this.typescript, node) &&
        TokenamiConfig.hasArbitrarySelector(node.name.text)
      ) {
        const property = TokenamiConfig.TokenProperty.safeParse(node.name.text);
        const parts = property.success
          ? TokenamiConfig.getTokenPropertyParts(property.output, this.config)
          : null;
        const selector = TokenamiConfig.getArbitrarySelector(parts?.selector);
        if (selector) record(node, selector, parts?.query);
      }

      this.typescript.forEachChild(node, visit);
    };
    this.typescript.forEachChild(file, visit);
    return sites;
  }

  createCollector(file: ts.SourceFile) {
    const sites: SelectorSite[] = [];
    const seen = new Map<ts.ObjectLiteralExpression, Map<string, SelectorSite>>();
    const record: RecordSelector = (node, selector, query) => {
      if (!this.typescript.isObjectLiteralExpression(node.parent) || this.suppressed(node, file))
        return;
      // Only resolve scope for actual selectors. The nearest call bounds nested compose variants.
      let scope = node.parent;
      for (let child: ts.Node = scope; child.parent; child = child.parent) {
        const parent = child.parent;
        if (!this.typescript.isCallExpression(parent)) continue;
        if (parent.arguments[0] === child) scope = this.compose.getStyles(parent) ?? scope;
        break;
      }
      let selectors = seen.get(scope);
      if (!selectors) {
        selectors = new Map();
        seen.set(scope, selectors);
      }
      // A named suggestion can exclude a queried use but leave the plain use eligible.
      const first = selectors.get(selector);
      if (first && (!first.query || query || first.unscoped)) return;
      const site = {
        selector,
        query,
        file,
        start: node.name.getStart(file),
        length: node.name.getWidth(file),
      };
      if (first) first.unscoped = site;
      else {
        selectors.set(selector, site);
        sites.push(site);
      }
    };

    return { sites, record };
  }

  dispose() {
    if (this.#pendingBatch) clearImmediate(this.#pendingBatch);
    this.#pendingBatch = undefined;
  }

  // Finish one snapshot even if the user keeps typing. The refreshed diagnostic
  // request reconciles edits against the latest program before exposing warnings.
  #buildSelectorIndex(files: readonly ts.SourceFile[], refresh: () => void) {
    let i = 0;
    const batch = () => {
      const deadline = performance.now() + 3;
      const end = Math.min(i + 64, files.length);
      do {
        this.#addSelectorSites(files[i]!, i, true);
        i++;
      } while (i < end && performance.now() < deadline);
      if (i < files.length) {
        this.#pendingBatch = setImmediate(batch);
        return;
      }
      this.#indexedFiles = files;
      this.#pendingBatch = undefined;
      refresh();
    };
    this.#pendingBatch = setImmediate(batch);
  }

  #updateSelectorIndex(files: readonly ts.SourceFile[]): void {
    const previous = this.#indexedFiles;
    if (files === previous) return;
    this.#firstUses.clear();
    if (!previous.length && files.length && this.#refreshDiagnostics) {
      return this.#buildSelectorIndex(files, this.#refreshDiagnostics);
    }
    // Programs expose snapshots, not a change list. Compare references before touching sites.
    // Rebuild in source order if files moved, so no old positions survive a project reload.
    const changed: number[] = [];
    for (let i = 0; i < files.length; i++) {
      if (files[i] === previous[i]) continue;
      if (previous[i] && previous[i]!.fileName !== files[i]!.fileName) {
        this.#selectorIndex.clear();
        this.#indexedFiles = [];
        return this.#updateSelectorIndex(files);
      }
      changed.push(i);
    }
    for (let i = files.length; i < previous.length; i++) this.#removeSelectorSites(previous[i]!);
    for (const i of changed) {
      const file = files[i]!;
      if (previous[i]) this.#removeSelectorSites(previous[i]!);
      this.#addSelectorSites(file, i, i >= previous.length);
    }
    this.#indexedFiles = files;
  }

  #addSelectorSites(file: ts.SourceFile, i: number, append: boolean) {
    this.#fileOrder.set(file, i);
    for (const site of this.#getSites(file)) {
      const uses = this.#selectorIndex.get(site.selector);
      if (!uses) this.#selectorIndex.set(site.selector, [site]);
      else if (append) uses.push(site);
      else uses.splice(this.#sitePosition(uses, site), 0, site);
    }
  }

  #removeSelectorSites(file: ts.SourceFile) {
    for (const site of this.#getSites(file)) {
      const uses = this.#selectorIndex.get(site.selector)!;
      uses.splice(this.#sitePosition(uses, site), 1);
      if (!uses.length) this.#selectorIndex.delete(site.selector);
    }
  }

  // Preserve program order regardless of which editor tab requests diagnostics first.
  #sitePosition(uses: SelectorSite[], site: SelectorSite) {
    const order = this.#fileOrder.get(site.file)!;
    let low = 0;
    let high = uses.length;
    while (low < high) {
      const mid = (low + high) >>> 1;
      const other = uses[mid]!;
      const comparison = this.#fileOrder.get(other.file)! - order || other.start - site.start;
      if (comparison < 0) low = mid + 1;
      else high = mid;
    }
    return low;
  }
}
