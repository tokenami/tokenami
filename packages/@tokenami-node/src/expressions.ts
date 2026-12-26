import ts from 'typescript/lib/tsserverlibrary.js';

export function unwrapExpression(node: ts.Expression) {
  while (
    ts.isParenthesizedExpression(node) ||
    ts.isAsExpression(node) ||
    ts.isSatisfiesExpression(node)
  ) {
    node = node.expression;
  }
  return node;
}
