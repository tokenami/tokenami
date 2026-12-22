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
  const names = new Map<string, string[]>();
  for (const [name, definition] of Object.entries(config.selectors ?? {})) {
    if (Array.isArray(definition) && definition.length !== 1) continue;
    const selector = typeof definition === 'string' ? definition : definition[0];
    if (!selector) continue;
    const key = selectorKey(selector);
    const matches = names.get(key);
    if (matches) matches.push(name);
    else names.set(key, [name]);
  }

  // Reserve simple pseudo-classes only after indexing equivalent selectors.
  // A design system may add conditions such as a fine-pointer media query.
  for (const name of Object.keys(config.selectors ?? {})) {
    if (!/^[a-zA-Z][a-zA-Z0-9-]*$/.test(name)) continue;
    const key = selectorKey(`&:${name}`);
    if (!names.has(key)) names.set(key, [name]);
  }

  return (selector: string | undefined, node: ts.PropertyAssignment, file: ts.SourceFile) => {
    if (!selector || !names.size || !ts.isStringLiteral(node.name)) return;
    const arbitrary = Tokenami.getArbitrarySelector(selector);
    if (!arbitrary) return;
    const matches = names.get(selectorKey(arbitrary.replace(/_/g, ' ')));
    if (!matches) return;
    const name = matches.length === 1 ? matches[0] : undefined;
    const replacement = name && node.name.text.replace(selector, () => name);
    const duplicate =
      replacement &&
      node.parent.properties.some((prop) => {
        if (!prop.name) return false;
        if (ts.isComputedPropertyName(prop.name)) {
          return (
            ts.isStringLiteralLike(prop.name.expression) &&
            prop.name.expression.text === replacement
          );
        }
        return getPropertyName(prop.name) === replacement;
      });
    return {
      token: duplicate ? undefined : replacement,
      file,
      start: node.name.getStart(file),
      length: node.name.getWidth(file),
      category: ts.DiagnosticCategory.Error,
      code: MATCHING_SELECTOR,
      messageText: name
        ? `Use the named selector '${name}' instead.`
        : `Use one of the named selectors '${matches.join("', '")}' instead.`,
    };
  };
}
