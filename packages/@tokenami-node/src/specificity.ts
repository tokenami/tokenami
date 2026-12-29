import {
  parse,
  type CssNode,
  type PseudoClassSelector,
  type PseudoElementSelector,
} from 'css-tree';

type Specificity = [ids: number, classes: number, types: number];

function compareSpecificity(a: Specificity, b: Specificity) {
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
}

// Measure the authored condition before propsSelector wraps it in :where().
// An at-rule only gates the generated class, just like a bare &.
function getSpecificity(selector: string): Specificity {
  if (selector.startsWith('@')) return [0, 1, 0];
  const ast = parse(selector, { context: 'selector' });
  return getNodeSpecificity(ast);
}

function getNodeSpecificity(node: CssNode): Specificity {
  switch (node.type) {
    case 'SelectorList': {
      // :is(), :not(), :has() and the "of" list in :nth-child() take the maximum.
      const branches = node.children.toArray().map(getNodeSpecificity);
      return branches.reduce(
        (max, value) => (compareSpecificity(value, max) > 0 ? value : max),
        [0, 0, 0]
      );
    }
    case 'Selector': {
      const parts = node.children.toArray().map(getNodeSpecificity);
      return parts.reduce((a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], [0, 0, 0]);
    }
    case 'IdSelector':
      return [1, 0, 0];
    case 'ClassSelector':
    case 'AttributeSelector':
    case 'NestingSelector':
      return [0, 1, 0];
    case 'TypeSelector':
      return [0, 0, node.name.endsWith('*') ? 0 : 1];
    case 'PseudoElementSelector':
    case 'PseudoClassSelector':
      return getPseudoSpecificity(node);
    case 'Nth':
      return node.selector ? getNodeSpecificity(node.selector) : [0, 0, 0];
    default:
      return [0, 0, 0];
  }
}

function getPseudoSpecificity(node: PseudoElementSelector | PseudoClassSelector): Specificity {
  const name = node.name.toLowerCase();
  if (name === 'where') return [0, 0, 0];
  const argument = node.children?.first;
  const [ids, classes, types] = argument ? getNodeSpecificity(argument) : [0, 0, 0];
  if (node.type === 'PseudoElementSelector' || LEGACY_PSEUDO_ELEMENTS.has(name)) {
    return [ids, classes, types + 1];
  }
  const countsArgumentOnly = name === 'is' || name === 'not' || name === 'has';
  return [ids, countsArgumentOnly ? classes : classes + 1, types];
}

const LEGACY_PSEUDO_ELEMENTS = new Set(['before', 'after', 'first-line', 'first-letter']);

/* ---------------------------------------------------------------------------------------------- */

export { compareSpecificity, getSpecificity, LEGACY_PSEUDO_ELEMENTS };
export type { Specificity };
