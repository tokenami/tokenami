import * as Tokenami from '@tokenami/config';
import { parse, walk, type CssNode, type Identifier } from 'css-tree';
import ts from 'typescript/lib/tsserverlibrary.js';
import { getReferenceTheme } from './common';
import { INVALID_VALUE } from './error-codes';

// A CSS identifier character keeps interpolated names intact and counts as a value
// in compound styles, so a neighbouring token isn't treated as standalone.
const INTERPOLATION = '\uFFFC';

export function visitVariableReferences(
  input: string,
  context: 'value' | 'declarationList',
  visit: (name: Identifier, standalone: boolean) => void
) {
  if (!input.match(/var\(/i)) return;

  let value: CssNode;
  try {
    value = parse(input, { context, parseCustomProperty: true, positions: true });
  } catch {
    // The author may still be typing an incomplete value.
    return;
  }

  const standalone = value.type === 'Value' && value.children.size === 1 && value.children.first;
  walk(value, {
    visit: 'Function',
    enter(fn) {
      const name = fn.children.first;
      if (fn.name.toLowerCase() !== 'var' || name?.type !== 'Identifier') return;
      if (Tokenami.isCustomVariable(name.name)) return;
      visit(name, fn === standalone);
    },
  });
}

export function getPrivateVariableError(name: string, path?: string) {
  if (!name.startsWith('--_')) return;
  const location = path ? ` in '${path}'` : '';
  const message = `Cannot reference private variable '${name}'${location}.`;
  if (name === Tokenami.gridProperty())
    return `${message} Use 'config.grid' to define a theme token.`;
  return message;
}

export function createTokenReferenceValidator(config: Tokenami.Config) {
  const theme = getReferenceTheme(config.theme);

  return (alias: string, initializer: ts.Expression, file: ts.SourceFile) => {
    const diagnostics: (ts.Diagnostic & { token?: string; editorOnly?: boolean })[] = [];
    for (const { node, value } of getStyleValues(initializer, file)) {
      // Escapes in a JS string can shift CSS offsets relative to the source.
      const offsetsMatch = value.length === node.getWidth(file) - 2;
      visitVariableReferences(value, 'value', (name, standalone) => {
        if (name.name.includes(INTERPOLATION)) return;
        const privateError = getPrivateVariableError(name.name);
        if (privateError) return report(privateError);

        const ref = Tokenami.TokenValue.safeParse(`var(${name.name})`);
        if (!ref.success) return;

        const { themeKey, token } = Tokenami.getTokenValueParts(ref.output);
        const scale = theme[themeKey];
        let messageText: string | undefined;
        let suggestedToken: string | undefined;
        let editorOnly = false;
        if (!scale || !Object.hasOwn(scale, token)) {
          // A selector property can also have the form --group_name.
          if (config.selectors?.[themeKey] || config.responsive?.[themeKey]) return;
          const candidates = scale ? Object.keys(scale).filter((key) => isTypo(token, key)) : [];
          const suggestion = candidates.length === 1 ? candidates[0] : undefined;
          messageText = `Unknown theme token '${themeKey}.${token}'.`;
          if (suggestion) {
            // Short names and changes to a numeric step need manual review.
            editorOnly =
              Math.min(token.length, suggestion.length) < 4 ||
              token.match(/\d+/g)?.join(',') !== suggestion.match(/\d+/g)?.join(',');
            suggestedToken = Tokenami.tokenValue(themeKey, suggestion);
            messageText += ` Did you mean '${suggestedToken}'?`;
          }
        } else if (standalone) {
          // A nested colour in a gradient need not be a surface token.
          // An explicit mapping takes precedence over alias expansion.
          const keys =
            config.properties?.[alias] || config.customProperties?.[alias]
              ? [alias]
              : Tokenami.getCSSPropertiesForAlias(alias, config.aliases);
          if (!Array.isArray(keys)) return;
          for (const key of keys) {
            const allowed = config.customProperties?.[key] ?? config.properties?.[key];
            if (Array.isArray(allowed) && allowed.length && !allowed.includes(themeKey)) {
              messageText = `'${alias}' expects tokens from ${allowed.join(' or ')}, but '${
                ref.output
              }' is from ${themeKey}.`;
              break;
            }
          }
        }
        if (messageText) report(messageText, suggestedToken, editorOnly);

        function report(messageText: string, suggestedToken?: string, editorOnly = false) {
          const location = offsetsMatch && name.loc;
          diagnostics.push({
            file,
            category: ts.DiagnosticCategory.Error,
            code: INVALID_VALUE,
            start: node.getStart(file) + (location ? 1 + location.start.offset : 0),
            length: location ? name.name.length : node.getWidth(file),
            messageText,
            editorOnly,
            token: location ? suggestedToken : undefined,
          });
        }
      });
    }
    return diagnostics.length ? diagnostics : undefined;
  };
}

function* getStyleValues(
  node: ts.Expression,
  file: ts.SourceFile
): Generator<{ node: ts.Expression; value: string }> {
  if (ts.isConditionalExpression(node)) {
    yield* getStyleValues(node.whenTrue, file);
    yield* getStyleValues(node.whenFalse, file);
    return;
  }
  if (
    ts.isParenthesizedExpression(node) ||
    ts.isAsExpression(node) ||
    ts.isSatisfiesExpression(node)
  ) {
    yield* getStyleValues(node.expression, file);
    return;
  }
  if (ts.isStringLiteralLike(node)) {
    yield { node, value: node.text };
    return;
  }
  if (!ts.isTemplateExpression(node)) return;

  // Preserve the source width of each ${...} for diagnostics and quick fixes.
  let value = node.head.text;
  for (const span of node.templateSpans) {
    const width = span.literal.getStart(file) - span.pos + 3;
    value += INTERPOLATION.repeat(width) + span.literal.text;
  }
  yield { node, value };
}

// One insertion, deletion, replacement or transposition (e.g. txet → text).
function isTypo(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length !== b.length) {
    return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
  }
  return (
    a.slice(i + 1) === b.slice(i + 1) ||
    (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2))
  );
}
