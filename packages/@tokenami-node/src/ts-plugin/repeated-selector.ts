import ts from 'typescript/lib/tsserverlibrary.js';
import * as TokenamiConfig from '@tokenami/config';
import type { ComposeMatcher } from '../compose-matcher';
import { REPEATED_ARBITRARY_SELECTOR } from './error-codes';

export type RecordSelector = (node: ts.PropertyAssignment, selector: string) => void;

type SelectorSite = {
  selector: string;
  file: ts.SourceFile;
  start: number;
  length: number;
};

function selectorWarning(
  site: SelectorSite,
  related: SelectorSite,
  isFirst: boolean
): ts.Diagnostic {
  const { file, start, length, selector } = site;
  return {
    file,
    start,
    length,
    category: ts.DiagnosticCategory.Warning,
    code: REPEATED_ARBITRARY_SELECTOR,
    messageText: `Repeated arbitrary selector '{${selector}}'. Consider a named selector.`,
    relatedInformation: [
      {
        file: related.file,
        start: related.start,
        length: related.length,
        category: ts.DiagnosticCategory.Message,
        code: REPEATED_ARBITRARY_SELECTOR,
        messageText: isFirst ? 'Also used here.' : 'First used here.',
      },
    ],
  };
}

// The CLI streams files. Keep the first location and source text per selector,
// plus a bounded set of frequently referenced files for cross-file diagnostics.
const MAX_RELATED_FILES = 16;

export function createSelectorScan() {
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
          ts.createSourceFile(first.fileName, first.text, ts.ScriptTarget.Latest)
      );
      const related = { selector, file: relatedFile, start: first.start, length: first.length };
      if (!first.reported) {
        diagnostics.push(selectorWarning(related, site, true));
        first.reported = true;
      }
      diagnostics.push(selectorWarning(site, related, false));
    }
  };
}

export class RepeatedSelectors {
  #selectorSites = new WeakMap<ts.SourceFile, SelectorSite[]>();
  #refreshDiagnostics?: () => void;
  #pendingBatch?: NodeJS.Immediate;
  #indexedFiles: readonly ts.SourceFile[] = [];
  #selectorIndex = new Map<string, SelectorSite[]>();
  #fileOrder = new WeakMap<ts.SourceFile, number>();

  constructor(
    private config: TokenamiConfig.Config,
    private compose: ComposeMatcher,
    private suppressed: (node: ts.Node, file: ts.SourceFile) => boolean,
    refresh?: () => void
  ) {
    this.#refreshDiagnostics = refresh;
  }

  getWarnings(file: ts.SourceFile, files: readonly ts.SourceFile[], excluded: Set<string>) {
    const warnings: ts.Diagnostic[] = [];
    if (this.#pendingBatch) return warnings;
    const sites = this.#getSites(file);
    if (!sites.length) return warnings;
    this.#updateSelectorIndex(files);
    if (this.#pendingBatch) return warnings;
    for (const site of sites) {
      if (excluded.has(site.selector)) continue;
      const uses = this.#selectorIndex.get(site.selector);
      if (!uses?.[1]) continue;
      const first = uses[0]!;
      const isFirst = site === first;
      warnings.push(selectorWarning(site, isFirst ? uses[1] : first, isFirst));
    }
    return warnings;
  }

  #getSites(file: ts.SourceFile) {
    const cached = this.#selectorSites.get(file);
    if (cached) return cached;
    const sites = this.collectSites(file);
    this.#selectorSites.set(file, sites);
    return sites;
  }

  // The CLI supplies its diagnostic visitor so each property is parsed only once.
  // Background indexing in the editor only needs the selector portion of a key.
  collectSites(file: ts.SourceFile, check?: (node: ts.Node, record: RecordSelector) => void) {
    const sites: SelectorSite[] = [];
    if (!check && (file.isDeclarationFile || file.fileName.includes('/node_modules/')))
      return sites;
    if (!check && !file.text.includes('--') && !/\\[ux]/.test(file.text)) return sites;

    let scope: ts.ObjectLiteralExpression | undefined;
    let composed: ts.ObjectLiteralExpression | undefined;
    const seen = new Map<ts.ObjectLiteralExpression, Set<string>>();
    const record: RecordSelector = (node, selector) => {
      if (!scope || this.suppressed(node, file)) return;
      let selectors = seen.get(scope);
      if (!selectors) {
        selectors = new Set();
        seen.set(scope, selectors);
      }
      if (selectors.has(selector)) return;
      selectors.add(selector);
      sites.push({
        selector,
        file,
        start: node.name.getStart(file),
        length: node.name.getWidth(file),
      });
    };

    const visit = (node: ts.Node) => {
      if (check) check(node, record);
      else if (
        ts.isPropertyAssignment(node) &&
        ts.isStringLiteral(node.name) &&
        TokenamiConfig.hasArbitrarySelector(node.name.text)
      ) {
        const property = TokenamiConfig.TokenProperty.safeParse(node.name.text);
        const parts = property.success
          ? TokenamiConfig.getTokenPropertyParts(property.output, this.config)
          : null;
        const selector = TokenamiConfig.getArbitrarySelector(parts?.selector);
        if (selector) record(node, selector);
      }

      // A compose definition shares one scope across its base and nested variants.
      // An independent call inside it starts its own scope.
      if (ts.isCallExpression(node)) {
        const outer = composed;
        const styles = this.compose.getStyles(node);
        ts.forEachChild(node, (child) => {
          composed = child === node.arguments[0] ? styles : undefined;
          visit(child);
        });
        composed = outer;
      } else if (ts.isObjectLiteralExpression(node)) {
        const outer = scope;
        scope = composed ?? node;
        ts.forEachChild(node, visit);
        scope = outer;
      } else {
        ts.forEachChild(node, visit);
      }
    };
    ts.forEachChild(file, visit);
    return sites;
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
