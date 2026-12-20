import ts from 'typescript/lib/tsserverlibrary.js';

export class ComposeMatcher {
  #patterns: RegExp[] = [];

  constructor(
    patterns: readonly string[] = [],
    onInvalid?: (index: number, message: string) => void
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
