import * as Tokenami from '@tokenami/config';
import { generate, parse } from 'css-tree';
import ts from 'typescript/lib/tsserverlibrary.js';
import { getPropertyName } from './common';
import { MATCHING_SELECTOR, SELECTOR_ORDER } from './error-codes';

// Only reorder adjacent conditions on the same element. Keep functional
// arguments intact and never cross a combinator, nesting point or pseudo-element.
function orderSelector(selector: string) {
  try {
    const ast = parse(selector, { context: 'selector', positions: true });
    if (ast.type !== 'Selector') return selector;
    let result = '';
    let cursor = 0;
    const conditions: string[] = [];
    for (const child of ast.children) {
      if (!child.loc) return selector;
      const { start, end } = child.loc;
      const condition =
        child.type === 'ClassSelector' ||
        child.type === 'IdSelector' ||
        child.type === 'AttributeSelector' ||
        (child.type === 'PseudoClassSelector' &&
          !/^(before|after|first-line|first-letter)$/i.test(child.name));
      if (!condition || start.offset !== cursor) {
        result += conditions.sort().join('') + selector.slice(cursor, start.offset);
        conditions.length = 0;
      }
      const text = selector.slice(start.offset, end.offset);
      if (condition) conditions.push(text);
      else result += text;
      cursor = end.offset;
    }
    return result + conditions.sort().join('') + selector.slice(cursor);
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

export function createSelectorMatcher(config: Tokenami.Config) {
  const names = new Map<string, string[]>();
  for (const [name, definition] of Object.entries(config.selectors ?? {})) {
    if (Array.isArray(definition) && definition.length !== 1) continue;
    const selector = typeof definition === 'string' ? definition : definition[0];
    if (!selector) continue;
    const key = selectorKey(orderSelector(selector));
    const matches = names.get(key);
    if (matches) matches.push(name);
    else names.set(key, [name]);
  }

  return (selector: string | undefined, node: ts.PropertyAssignment, file: ts.SourceFile) => {
    if (!selector || !ts.isStringLiteral(node.name)) return;
    const arbitrary = Tokenami.getArbitrarySelector(selector);
    if (!arbitrary) return;
    const source = arbitrary.replace(/_/g, ' ');
    const ordered = orderSelector(source);
    const matches = names.size ? names.get(selectorKey(ordered)) : undefined;
    if (!matches && ordered === source) return;
    const name = matches?.length === 1 ? matches[0] : undefined;
    const variant = matches ? name : `{${ordered.replace(/ /g, '_')}}`;
    const replacement = variant && node.name.text.replace(selector, () => variant);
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
      category: matches ? ts.DiagnosticCategory.Error : ts.DiagnosticCategory.Warning,
      code: matches ? MATCHING_SELECTOR : SELECTOR_ORDER,
      messageText: !matches
        ? 'Name this selector or sort its conditions alphabetically to reduce stylesheet size'
        : name
        ? `Use the named selector '${name}' instead.`
        : `Use one of the named selectors '${matches.join("', '")}' instead.`,
    };
  };
}

// Naming a selector raises its priority over other arbitrary conditions.
// Index each declaration by the longhands it can affect at this breakpoint.
export function competingSelectors(object: ts.ObjectLiteralExpression, config: Tokenami.Config) {
  const conflicts = new Set<ts.ObjectLiteralElementLike>();
  const owners = new Map<string, ts.ObjectLiteralElementLike>();
  for (const prop of object.properties) {
    if (!prop.name) continue;
    const name =
      ts.isComputedPropertyName(prop.name) && ts.isStringLiteralLike(prop.name.expression)
        ? prop.name.expression.text
        : getPropertyName(prop.name);
    if (!name?.includes('{')) continue;
    const key = Tokenami.TokenProperty.safeParse(name);
    if (!key.success) continue;
    const parts = Tokenami.getTokenPropertyParts(key.output, config);
    if (!parts || !Tokenami.getArbitrarySelector(parts.selector)) continue;
    const properties = new Set(Tokenami.getCSSPropertiesForAlias(parts.alias, config.aliases));
    for (const property of properties) {
      const longhands = Tokenami.mapShorthandToLonghands.get(property as Tokenami.CSSProperty);
      for (const longhand of longhands ?? []) properties.add(longhand);
      const scope = (parts.responsive ?? '') + ':' + property;
      const previous = owners.get(scope);
      if (previous) {
        conflicts.add(previous);
        conflicts.add(prop);
      } else {
        owners.set(scope, prop);
      }
    }
  }
  return conflicts;
}
