import { isCheckableSource } from '../source-files';
import type ts from 'typescript/lib/tsserverlibrary.js';
import * as TokenamiConfig from '@tokenami/config';
import type { createSelectorMatcher } from './matching-selector';
import type { ComposeMatcher } from '../compose-matcher';
import { isTokenPropertyAssignment, mayContainTokenProperty } from './common';
import { REPEATED_ARBITRARY_SELECTOR } from './error-codes';

/* -------------------------------------------------------------------------------------------------
 * RepeatedSelectors
 * -----------------------------------------------------------------------------------------------*/

class RepeatedSelectors {
  #selectorSites = new WeakMap<ts.SourceFile, SelectorSite[]>();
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
    private refreshDiagnostics?: () => void,
    private matchesSource?: (fileName: string) => boolean
  ) {}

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
      const related = isFirst ? second : first;
      const warning = selectorWarning(this.typescript, current, related, isFirst);
      warnings.push(warning);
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
      const isAlreadyRecorded = first && (!first.query || query || first.unscoped);
      if (isAlreadyRecorded) return;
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
      const batchFiles = files.slice(i, i + 64);
      for (const file of batchFiles) {
        this.#addSelectorSites(file, i, true);
        i++;
        if (performance.now() >= deadline) break;
      }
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
    if (!previous.length && files.length && this.refreshDiagnostics) {
      return this.#buildSelectorIndex(files, this.refreshDiagnostics);
    }
    // Programs expose snapshots, not a change list. Compare references before touching sites.
    // Rebuild in source order if files moved, so no old positions survive a project reload.
    const changes: { file: ts.SourceFile; index: number; replaced?: ts.SourceFile }[] = [];
    for (let index = 0; index < files.length; index++) {
      const file = files[index];
      const replaced = previous[index];
      if (!file || file === replaced) continue;
      if (replaced && replaced.fileName !== file.fileName) {
        this.#selectorIndex.clear();
        this.#indexedFiles = [];
        return this.#updateSelectorIndex(files);
      }
      changes.push({ file, index, replaced });
    }
    const removedFiles = previous.slice(files.length);
    for (const file of removedFiles) this.#removeSelectorSites(file);
    for (const { file, index, replaced } of changes) {
      if (replaced) this.#removeSelectorSites(replaced);
      this.#addSelectorSites(file, index, !replaced);
    }
    this.#indexedFiles = files;
  }

  #addSelectorSites(file: ts.SourceFile, order: number, append: boolean) {
    this.#fileOrder.set(file, order);
    const sites = this.#getSites(file);
    for (const site of sites) {
      const uses = this.#selectorIndex.get(site.selector);
      if (!uses) this.#selectorIndex.set(site.selector, [site]);
      else if (append) uses.push(site);
      else {
        const position = this.#sitePosition(uses, site);
        uses.splice(position, 0, site);
      }
    }
  }

  #removeSelectorSites(file: ts.SourceFile) {
    const sites = this.#getSites(file);
    for (const site of sites) {
      const uses = this.#selectorIndex.get(site.selector);
      if (!uses) continue;
      const position = this.#sitePosition(uses, site);
      uses.splice(position, 1);
      if (!uses.length) this.#selectorIndex.delete(site.selector);
    }
  }

  // Preserve program order regardless of which editor tab requests diagnostics first.
  // The assertions hold because a file's order is set before its sites are indexed.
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

type RecordSelector = (node: ts.PropertyAssignment, selector: string, query?: string) => void;

type SelectorSite = {
  selector: string;
  query?: string;
  unscoped?: SelectorSite;
  file: ts.SourceFile;
  start: number;
  length: number;
};

/* -------------------------------------------------------------------------------------------------
 * createSelectorScan
 * -----------------------------------------------------------------------------------------------*/

// The CLI streams files. Keep the first location and source text per selector,
// plus a bounded set of frequently referenced files for cross-file diagnostics.
const MAX_RELATED_FILES = 16;

function createSelectorScan(typescript: typeof ts) {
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
    if (recentFiles.size <= MAX_RELATED_FILES) return file;
    const [oldestFileName] = recentFiles.keys();
    if (oldestFileName !== undefined) recentFiles.delete(oldestFileName);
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
      const firstFile =
        recentFiles.get(first.fileName) ??
        // The CLI formatter only reads the file name, text and line positions.
        // SourceMapSource provides those without reparsing, but lacks a SourceFile's AST.
        (typescript.createSourceMapSource(first.fileName, first.text) as ts.SourceFile);
      const relatedFile = remember(firstFile);
      const related = { selector, file: relatedFile, start: first.start, length: first.length };
      if (!first.reported) {
        const firstUseWarning = selectorWarning(typescript, related, site, true);
        diagnostics.push(firstUseWarning);
        first.reported = true;
      }
      const repeatedUseWarning = selectorWarning(typescript, site, related, false);
      diagnostics.push(repeatedUseWarning);
    }
  };
}

/* -------------------------------------------------------------------------------------------------
 * selectorWarning
 * -----------------------------------------------------------------------------------------------*/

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

/* ---------------------------------------------------------------------------------------------- */

export { RepeatedSelectors, createSelectorScan };
export type { RecordSelector };
