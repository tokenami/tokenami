import ts from 'typescript/lib/tsserverlibrary.js';
import { unwrapExpression } from './expressions';

export class ComposeMatcher {
  #patterns: RegExp[] = [];

  constructor(
    patterns: readonly string[] = [],
    onInvalid?: (index: number, message: string) => void,
    private typescript = ts
  ) {
    for (const [index, pattern] of patterns.entries()) {
      // The generated config lists css.compose, which getStyles already handles.
      if (pattern === 'css\\.compose') continue;
      try {
        this.#patterns.push(new RegExp(`^(?:${pattern})$`));
      } catch (error) {
        const message = `Invalid composeFunctions[${index}]: ${error}`;
        if (!onInvalid) throw new Error(message);
        onInvalid(index, message);
      }
    }
  }

  // Avoid parsing files without compose calls in the default configuration.
  mayContainCall(source: string) {
    return source.includes(this.#patterns.length ? '(' : 'compose');
  }

  getStyles(node: ts.Node) {
    if (!this.typescript.isCallExpression(node)) return;
    const input = node.arguments[0];
    if (!input) return;
    const styles = unwrapExpression(this.typescript, input);
    if (!this.typescript.isObjectLiteralExpression(styles)) return;

    const name = getFunctionName(this.typescript, node.expression);
    if (name === 'css.compose' || (name && this.#patterns.some((pattern) => pattern.test(name)))) {
      return styles;
    }
  }
}

function getFunctionName(typescript: typeof ts, expression: ts.Expression): string | undefined {
  if (typescript.isIdentifier(expression)) return expression.text;
  if (!typescript.isPropertyAccessExpression(expression)) return;
  const parent = getFunctionName(typescript, expression.expression);
  if (parent) return `${parent}.${expression.name.text}`;
}

export function getLiteralValue(typescript: typeof ts, node: ts.Expression) {
  if (typescript.isStringLiteralLike(node)) return node.text;
  if (typescript.isNumericLiteral(node)) return Number(node.text);

  if (
    typescript.isPrefixUnaryExpression(node) &&
    node.operator === typescript.SyntaxKind.MinusToken &&
    typescript.isNumericLiteral(node.operand)
  ) {
    return -Number(node.operand.text);
  }
}
