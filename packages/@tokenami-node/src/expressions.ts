import type ts from 'typescript/lib/tsserverlibrary.js';

function unwrapExpression(typescript: typeof ts, node: ts.Expression) {
  let expression = node;
  while (
    typescript.isParenthesizedExpression(expression) ||
    typescript.isAsExpression(expression) ||
    typescript.isSatisfiesExpression(expression)
  ) {
    expression = expression.expression;
  }
  return expression;
}

/* ---------------------------------------------------------------------------------------------- */

export { unwrapExpression };
