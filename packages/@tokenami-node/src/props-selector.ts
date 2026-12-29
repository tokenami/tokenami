import { generate, parse } from 'css-tree';

// Keep only the generated class outside :where(). Combinators must stay
// between compounds, and pseudo-elements cannot appear inside :where().
function propsSelector(selector: string, selectors: string[]) {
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
    const staysOutsideWhere =
      node.type === 'Combinator' ||
      node.type === 'NestingSelector' ||
      node.type === 'PseudoElementSelector';
    if (!staysOutsideWhere) {
      condition += generate(node);
      continue;
    }
    if (condition) result += `:where(${condition})`;
    condition = '';
    result += node.type === 'NestingSelector' ? target : generate(node);
  }
  if (condition) result += `:where(${condition})`;
  return result;
}

// A combinator before & constrains the source. One after & changes the
// target. Ignore combinators nested in conditions such as &:has(> img).
function targetsAnotherElement(selector: string) {
  if (selector === '&' || selector.startsWith('@')) return false;
  const ast = parse(selector, { context: 'selector' });
  if (ast.type !== 'Selector') return true;
  let isPastSource = false;
  for (const node of ast.children) {
    if (node.type === 'NestingSelector') isPastSource = true;
    if (isPastSource && node.type === 'Combinator') return true;
  }
  return false;
}

/* ---------------------------------------------------------------------------------------------- */

export { propsSelector, targetsAnotherElement };
