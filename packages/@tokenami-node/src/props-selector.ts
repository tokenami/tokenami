import { generate, parse } from 'css-tree';

// Keep only the generated class or [style] outside :where(). Combinators must stay
// between compounds, and pseudo-elements cannot appear inside :where().
export function propsSelector(selector: string, selectors: string[]) {
  if (selector.startsWith('@')) return selector;
  const targets = selectors.join(',');
  if (selector === '&') return targets;
  const target = selectors.length > 1 ? `:is(${targets})` : targets;
  const ast = parse(selector, { context: 'selector' });
  if (ast.type !== 'Selector' || !selector.includes('&')) {
    throw new Error(`Selector '${selector}' must include '&'`);
  }
  let result = '';
  let condition = '';
  for (const node of ast.children) {
    if (
      node.type === 'Combinator' ||
      node.type === 'NestingSelector' ||
      node.type === 'PseudoElementSelector'
    ) {
      if (condition) result += `:where(${condition})`;
      condition = '';
      result += node.type === 'NestingSelector' ? target : generate(node);
    } else {
      condition += generate(node);
    }
  }
  if (condition) result += `:where(${condition})`;
  return result;
}
