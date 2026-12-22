import { parse, type CssNode } from 'css-tree';

export type Specificity = [ids: number, classes: number, types: number];

export function compareSpecificity(a: Specificity, b: Specificity) {
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
}

// Measure the authored condition before propsSelector wraps it in :where().
// An at-rule only gates the generated class, just like a bare &.
export function getSpecificity(selector: string): Specificity {
  if (selector.startsWith('@')) return [0, 1, 0];
  return specificity(parse(selector, { context: 'selector' }));
}

function specificity(node: CssNode): Specificity {
  const total: Specificity = [0, 0, 0];
  if (node.type === 'SelectorList') {
    // :is(), :not(), :has() and the "of" list in :nth-child() take the maximum.
    let max = total;
    for (const child of node.children) {
      const value = specificity(child);
      if (compareSpecificity(value, max) > 0) max = value;
    }
    return max;
  }
  if (node.type !== 'Selector') return total;

  for (const child of node.children) {
    switch (child.type) {
      case 'IdSelector':
        total[0]++;
        break;
      case 'ClassSelector':
      case 'AttributeSelector':
      case 'NestingSelector':
        total[1]++;
        break;
      case 'TypeSelector':
        if (!child.name.endsWith('*')) total[2]++;
        break;
      case 'PseudoElementSelector':
      case 'PseudoClassSelector': {
        const name = child.name.toLowerCase();
        if (name === 'where') break;
        if (child.type === 'PseudoElementSelector' || LEGACY_PSEUDO_ELEMENTS.has(name)) {
          total[2]++;
        } else if (name !== 'is' && name !== 'not' && name !== 'has') {
          total[1]++;
        }
        const arg = child.children?.first;
        const selectors = arg?.type === 'Nth' ? arg.selector : arg;
        if (selectors?.type === 'Selector' || selectors?.type === 'SelectorList') {
          const [ids, classes, types] = specificity(selectors);
          total[0] += ids;
          total[1] += classes;
          total[2] += types;
        }
      }
    }
  }
  return total;
}

export const LEGACY_PSEUDO_ELEMENTS = new Set(['before', 'after', 'first-line', 'first-letter']);
