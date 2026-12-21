import { generate, parse } from 'css-tree';

// Keep only the generated class outside :where(). Combinators must stay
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
  // Each & separates two fragments. Keep earlier compounds grouped so
  // only classes on the element being matched become separate selectors.
  const fragments: string[] = [];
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
      if (node.type === 'NestingSelector') {
        fragments.push(result);
        result = '';
      } else {
        result += generate(node);
        if (node.type === 'Combinator' && fragments.length) {
          fragments.push(result);
          result = fragments.join(target);
          fragments.length = 0;
        }
      }
    } else {
      condition += generate(node);
    }
  }
  if (condition) result += `:where(${condition})`;
  if (!fragments.length) return result;
  fragments.push(result);
  return selectors.map((selector) => fragments.join(selector)).join(',');
}

// A combinator before & constrains the source. One after & changes the
// target. Ignore combinators nested in conditions such as &:has(> img).
export function targetsAnotherElement(selector: string) {
  if (selector === '&' || selector.startsWith('@')) return false;
  const ast = parse(selector, { context: 'selector' });
  if (ast.type !== 'Selector') return true;
  let source = false;
  for (const node of ast.children) {
    if (node.type === 'NestingSelector') source = true;
    if (source && node.type === 'Combinator') return true;
  }
  return false;
}
