import ts from 'typescript/lib/tsserverlibrary.js';

export class ComposeMatcher {
  #patterns: RegExp[];

  constructor(patterns: readonly string[] = []) {
    this.#patterns = patterns.map((pattern, index) => {
      try {
        return new RegExp(`^(?:${pattern})$`);
      } catch (error) {
        throw new Error(`Invalid composeFunctions[${index}]: ${error}`);
      }
    });
  }

  // Avoid parsing files without compose calls in the default configuration.
  mayContainCall(source: string) {
    return source.includes(this.#patterns.length ? '(' : 'compose');
  }

  getStyles(node: ts.Node) {
    if (!ts.isCallExpression(node)) return;
    let styles = node.arguments[0];
    if (!styles) return;
    while (
      ts.isAsExpression(styles) ||
      ts.isSatisfiesExpression(styles) ||
      ts.isParenthesizedExpression(styles)
    ) {
      styles = styles.expression;
    }
    if (!ts.isObjectLiteralExpression(styles)) return;

    const name = getFunctionName(node.expression);
    if (name === 'css.compose' || (name && this.#patterns.some((pattern) => pattern.test(name)))) {
      return styles;
    }
  }
}

function getFunctionName(expression: ts.Expression): string | undefined {
  if (ts.isIdentifier(expression)) return expression.text;
  if (!ts.isPropertyAccessExpression(expression)) return;
  const parent = getFunctionName(expression.expression);
  if (parent) return `${parent}.${expression.name.text}`;
}
