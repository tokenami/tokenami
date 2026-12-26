import type ts from 'typescript/lib/tsserverlibrary.js';

export function unwrapExpression(typescript: typeof ts, node: ts.Expression) {
  while (
    typescript.isParenthesizedExpression(node) ||
    typescript.isAsExpression(node) ||
    typescript.isSatisfiesExpression(node)
  ) {
    node = node.expression;
  }
  return node;
}
