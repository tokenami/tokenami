import * as Tokenami from '@tokenami/config';
import { generate, parse } from 'css-tree';
import type ts from 'typescript/lib/tsserverlibrary.js';
import { LEGACY_PSEUDO_ELEMENTS } from '../specificity';
import { decodeArbitrarySelector, getSelectorFromConfig } from '../utils';
import { MATCHING_SELECTOR, SELECTOR_ORDER } from './error-codes';

// Only reorder adjacent conditions on the same element. Keep functional
// arguments intact and never cross a combinator, nesting point or pseudo-element.
function orderSelector(selector: string) {
  try {
    const ast = parse(selector, { context: 'selector', positions: true });
    if (ast.type !== 'Selector') return selector;
    let result = '';
    let cursor = 0;
    // Ignore formatting when comparing conditions, but preserve it in the edit.
    const conditions: { key: string; text: string }[] = [];
    function flush() {
      conditions.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
      for (const condition of conditions) result += condition.text;
      conditions.length = 0;
    }

    for (const child of ast.children) {
      if (!child.loc) return selector;
      const { start, end } = child.loc;
      const condition =
        child.type === 'ClassSelector' ||
        child.type === 'IdSelector' ||
        child.type === 'AttributeSelector' ||
        (child.type === 'PseudoClassSelector' &&
          !LEGACY_PSEUDO_ELEMENTS.has(child.name.toLowerCase()));
      if (!condition || start.offset !== cursor) {
        flush();
        result += selector.slice(cursor, start.offset);
      }
      const text = selector.slice(start.offset, end.offset);
      if (condition) conditions.push({ key: generate(child), text });
      else result += text;
      cursor = end.offset;
    }
    flush();
    return result + selector.slice(cursor);
  } catch {
    // Fall back to exact matches for syntax the parser doesn't support.
    return selector;
  }
}

function selectorKey(selector: string) {
  try {
    return generate(parse(selector, { context: 'selector' }));
  } catch {
    return selector;
  }
}

export function createSelectorMatcher(config: Tokenami.Config, typescript: typeof ts) {
  const names = new Map<string, string[]>();
  for (const [name, definition] of Object.entries(config.system.selectors ?? {})) {
    // Underscores separate variants, so the name must occupy a single segment.
    if (!name || name.includes('_') || !definition) continue;
    const selectors = getSelectorFromConfig(name, config);
    const [selector] = selectors;
    if (!selector || selectors.length !== 1) continue;
    const key = selectorKey(orderSelector(selector));
    const matches = names.get(key);
    if (matches) matches.push(name);
    else names.set(key, [name]);
  }

  // Reserve simple pseudo-classes only after indexing equivalent selectors.
  // A design system may add conditions such as a fine-pointer media query.
  for (const name of Object.keys(config.system.selectors ?? {})) {
    if (!/^[a-zA-Z][a-zA-Z0-9-]*$/.test(name)) continue;
    const key = selectorKey(`&:${name}`);
    if (!names.has(key)) names.set(key, [name]);
  }

  const cache = Tokenami.createLRUCache<{ ordered: string; key: string }>();
  function suggestion({ selector, query }: { selector?: string; query?: string }) {
    if (!selector) return;
    const source = decodeArbitrarySelector(selector);
    if (!source) return;
    let parsed = cache.get(source);
    if (!parsed) {
      const ordered = orderSelector(source);
      parsed = { ordered, key: selectorKey(ordered) };
      cache.set(source, parsed);
    }
    const { ordered, key } = parsed;
    const candidates = names.get(key);
    const matches = query
      ? candidates
      : candidates?.filter((name) => !config.system.queries?.[name]);
    if (!matches?.length && ordered === source) return;
    return { selector, ordered, matches };
  }

  function diagnose(
    parts: { selector?: string; query?: string },
    node: ts.PropertyAssignment & { name: ts.StringLiteral },
    file: ts.SourceFile
  ) {
    const match = suggestion(parts);
    if (!match) return;
    const { selector, ordered, matches } = match;
    let variant: string | undefined;
    let diagnostic: Pick<ts.Diagnostic, 'category' | 'code' | 'messageText'>;
    if (matches?.length) {
      variant = matches.length === 1 ? matches[0] : undefined;
      diagnostic = {
        category: typescript.DiagnosticCategory.Error,
        code: MATCHING_SELECTOR,
        messageText: variant
          ? `Use the named selector '${variant}' instead.`
          : `Use one of the named selectors '${matches.join("', '")}' instead.`,
      };
    } else {
      variant = `{${ordered.replace(/ /g, '_')}}`;
      diagnostic = {
        category: typescript.DiagnosticCategory.Warning,
        code: SELECTOR_ORDER,
        messageText:
          'Name this selector or sort its conditions alphabetically to reduce stylesheet size',
      };
    }
    const replacement = variant && node.name.text.replace(selector, () => variant);
    const duplicate =
      replacement &&
      node.parent.properties.some((prop) => {
        const key =
          prop.name && typescript.isComputedPropertyName(prop.name)
            ? prop.name.expression
            : prop.name;
        return key && typescript.isStringLiteralLike(key) && key.text === replacement;
      });
    return {
      fix: replacement && !duplicate ? { text: replacement, quote: true } : undefined,
      file,
      start: node.name.getStart(file),
      length: node.name.getWidth(file),
      ...diagnostic,
    };
  }

  return { suggestion, diagnose };
}
