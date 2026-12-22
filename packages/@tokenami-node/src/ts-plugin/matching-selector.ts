import * as Tokenami from '@tokenami/config';
import { generate, parse } from 'css-tree';
import ts from 'typescript/lib/tsserverlibrary.js';
import { getPropertyName } from './common';
import { MATCHING_SELECTOR } from './error-codes';

// Only reorder adjacent conditions on the same element. Keep functional
// arguments intact and never cross a combinator, nesting point or pseudo-element.
function selectorKey(selector: string) {
  try {
    const ast = parse(selector, { context: 'selector' });
    if (ast.type !== 'Selector') return selector;
    const parts: string[] = [];
    const conditions: string[] = [];
    for (const child of ast.children) {
      const condition =
        child.type === 'ClassSelector' ||
        child.type === 'IdSelector' ||
        child.type === 'AttributeSelector' ||
        (child.type === 'PseudoClassSelector' &&
          !/^(before|after|first-line|first-letter)$/i.test(child.name));
      if (condition) {
        conditions.push(generate(child));
      } else {
        parts.push(...conditions.sort(), generate(child));
        conditions.length = 0;
      }
    }
    return JSON.stringify([...parts, ...conditions.sort()]);
  } catch {
    // Fall back to exact matches for syntax the parser doesn't support.
    return selector;
  }
}

export function createSelectorMatcher(config: Tokenami.Config) {
  const names = new Map<string, string | null>();
  for (const [name, definition] of Object.entries(config.selectors ?? {})) {
    if (Array.isArray(definition) && definition.length !== 1) continue;
    const selector = typeof definition === 'string' ? definition : definition[0];
    if (!selector) continue;
    const key = selectorKey(selector);
    names.set(key, names.has(key) ? null : name);
  }

  return (selector: string | undefined, node: ts.PropertyAssignment, file: ts.SourceFile) => {
    if (!selector || !names.size || !ts.isStringLiteral(node.name)) return;
    const arbitrary = Tokenami.getArbitrarySelector(selector);
    if (!arbitrary) return;
    const name = names.get(selectorKey(arbitrary.replace(/_/g, ' ')));
    if (!name) return;
    const replacement = node.name.text.replace(selector, () => name);
    if (
      node.parent.properties.some((prop) => prop.name && getPropertyName(prop.name) === replacement)
    )
      return;
    return {
      token: replacement,
      file,
      start: node.name.getStart(file),
      length: node.name.getWidth(file),
      category: ts.DiagnosticCategory.Warning,
      code: MATCHING_SELECTOR,
      messageText: `Use '${replacement}' to reuse the named selector '${name}'.`,
    };
  };
}
