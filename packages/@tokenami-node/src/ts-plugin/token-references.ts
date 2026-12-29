import * as Tokenami from '@tokenami/config';
import { parse, walk, type CssNode, type Identifier } from 'css-tree';
import type ts from 'typescript/lib/tsserverlibrary.js';
import { unwrapExpression } from '../expressions';
import { getPropertyScales, type TokenamiDiagnostic } from './common';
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

export function createTokenReferenceValidator(
  config: Tokenami.Config,
  theme: Tokenami.Theme,
  typescript: typeof ts
) {
  return (alias: string, initializer: ts.Expression, file: ts.SourceFile) => {
    const diagnostics: TokenamiDiagnostic[] = [];
    for (const { node, value } of getStyleValues(typescript, initializer, file)) {
      // Escapes in a JS string can shift CSS offsets relative to the source.
      const offsetsMatch = value.length === node.getWidth(file) - 2;
      visitVariableReferences(value, 'value', (name, standalone) => {
        if (name.name.includes(INTERPOLATION)) return;
        let missingTokenAssignment: ts.PropertyAssignment | undefined;
        const privateError = getPrivateVariableError(name.name);
        if (privateError) return report(privateError);

        const ref = Tokenami.TokenValue.safeParse(`var(${name.name})`);
        if (!ref.success) return;

        const { themeKey, token } = Tokenami.getTokenValueParts(ref.output);
        const scale = theme[themeKey];
        let messageText: string | undefined;
        if (!scale || !Object.hasOwn(scale, token)) {
          // A selector property can also have the form --group_name.
          if (config.system.selectors?.[themeKey] || config.system.queries?.[themeKey]) return;
          // Only a direct token literal can explain an error on the entire assignment.
          if (
            node === initializer &&
            value === ref.output &&
            typescript.isPropertyAssignment(node.parent)
          ) {
            missingTokenAssignment = node.parent;
          }
          const suggestion = scale && Object.keys(scale).find((key) => isTypo(token, key));
          messageText = `Unknown theme token '${themeKey}.${token}'.`;
          if (suggestion) {
            const identifier = Tokenami.variantProperty(themeKey, suggestion);
            return report(`${messageText} Did you mean 'var(${identifier})'?`, identifier);
          }
        } else if (standalone) {
          // A nested colour in a gradient need not be a surface token.
          for (const allowed of getPropertyScales(alias, config)) {
            if (Array.isArray(allowed) && allowed.length && !allowed.includes(themeKey)) {
              messageText = `'${alias}' expects tokens from ${allowed.join(' or ')}, but '${
                ref.output
              }' is from ${themeKey}.`;
              break;
            }
          }
        }
        if (messageText) report(messageText);

        function report(messageText: string, identifier?: string) {
          const location = offsetsMatch && name.loc;
          // Only the identifier is underlined, even inside a var() fallback.
          const fix =
            location && identifier && /^--[\w-]+$/.test(identifier)
              ? { text: identifier, quote: false }
              : undefined;
          diagnostics.push({
            file,
            category: typescript.DiagnosticCategory.Error,
            code: INVALID_VALUE,
            start: node.getStart(file) + (location ? 1 + location.start.offset : 0),
            length: location ? name.name.length : node.getWidth(file),
            messageText,
            missingTokenAssignment,
            fix,
          });
        }
      });
    }
    return diagnostics.length ? diagnostics : undefined;
  };
}

function* getStyleValues(
  typescript: typeof ts,
  expression: ts.Expression,
  file: ts.SourceFile
): Generator<{ node: ts.Expression; value: string }> {
  const node = unwrapExpression(typescript, expression);
  if (typescript.isConditionalExpression(node)) {
    yield* getStyleValues(typescript, node.whenTrue, file);
    yield* getStyleValues(typescript, node.whenFalse, file);
    return;
  }
  if (typescript.isStringLiteralLike(node)) {
    yield { node, value: node.text };
    return;
  }
  if (!typescript.isTemplateExpression(node)) return;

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
