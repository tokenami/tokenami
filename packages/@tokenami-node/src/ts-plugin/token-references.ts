import * as Tokenami from '@tokenami/config';
import { parse, walk, type CssNode, type FunctionNode, type Identifier } from 'css-tree';
import type ts from 'typescript/lib/tsserverlibrary.js';
import { unwrapExpression } from '../expressions';
import { getPropertyScales, type TokenamiDiagnostic } from './common';
import { INVALID_VALUE } from './error-codes';

/* -------------------------------------------------------------------------------------------------
 * createTokenReferenceValidator
 * -----------------------------------------------------------------------------------------------*/

function createTokenReferenceValidator(
  config: Tokenami.Config,
  theme: Tokenami.Theme,
  typescript: typeof ts
) {
  return (alias: string, initializer: ts.Expression, file: ts.SourceFile) => {
    const diagnostics: TokenamiDiagnostic[] = [];
    const styleValues = getStyleValues(typescript, initializer, file);
    for (const { node, value } of styleValues) {
      const nodeStart = node.getStart(file);
      const nodeWidth = node.getWidth(file);
      // Escapes in a JS string can shift CSS offsets relative to the source.
      const offsetsMatch = value.length === nodeWidth - 2;
      visitVariableReferences(value, 'value', (name, standalone) => {
        if (name.name.includes(INTERPOLATION)) return;

        const report = (
          messageText: string,
          missingTokenAssignment?: ts.PropertyAssignment,
          suggestedIdentifier?: string
        ) => {
          const location = offsetsMatch && name.loc;
          // Only the identifier is underlined, even inside a var() fallback.
          const canReplaceIdentifier =
            location && suggestedIdentifier && /^--[\w-]+$/.test(suggestedIdentifier);
          diagnostics.push({
            file,
            category: typescript.DiagnosticCategory.Error,
            code: INVALID_VALUE,
            start: nodeStart + (location ? 1 + location.start.offset : 0),
            length: location ? name.name.length : nodeWidth,
            messageText,
            missingTokenAssignment,
            fix: canReplaceIdentifier ? { text: suggestedIdentifier, quote: false } : undefined,
          });
        };

        const privateError = getPrivateVariableError(name.name);
        if (privateError) return report(privateError);

        const ref = Tokenami.TokenValue.safeParse(`var(${name.name})`);
        if (!ref.success) return;

        const { themeKey, token } = Tokenami.getTokenValueParts(ref.output);
        const scale = theme[themeKey];
        if (scale && Object.hasOwn(scale, token)) {
          // A nested colour in a gradient need not be a surface token.
          if (!standalone) return;
          const propertyScales = getPropertyScales(alias, config);
          for (const allowed of propertyScales) {
            const excludesTheme =
              Array.isArray(allowed) && allowed.length > 0 && !allowed.includes(themeKey);
            if (!excludesTheme) continue;
            const allowedKeys = allowed.join(' or ');
            return report(
              `'${alias}' expects tokens from ${allowedKeys}, but '${ref.output}' is from ${themeKey}.`
            );
          }
          return;
        }

        // A selector property can also have the form --group_name.
        if (config.system.selectors?.[themeKey] || config.system.queries?.[themeKey]) return;

        // Only a direct token literal can explain an error on the entire assignment.
        const isDirectToken = node === initializer && value === ref.output;
        const missingTokenAssignment =
          isDirectToken && typescript.isPropertyAssignment(node.parent) ? node.parent : undefined;
        const messageText = `Unknown theme token '${themeKey}.${token}'.`;
        const suggestion = scale && Object.keys(scale).find((key) => isTypo(token, key));
        if (!suggestion) return report(messageText, missingTokenAssignment);

        const identifier = Tokenami.variantProperty(themeKey, suggestion);
        const suggestionText = `${messageText} Did you mean 'var(${identifier})'?`;
        report(suggestionText, missingTokenAssignment, identifier);
      });
    }
    return diagnostics.length ? diagnostics : undefined;
  };
}

// A CSS identifier character keeps interpolated names intact and counts as a value
// in compound styles, so a neighbouring token isn't treated as standalone.
const INTERPOLATION = '\uFFFC';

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

/* -------------------------------------------------------------------------------------------------
 * visitVariableReferences
 * -----------------------------------------------------------------------------------------------*/

function visitVariableReferences(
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

  const standaloneNode =
    value.type === 'Value' && value.children.size === 1 && value.children.first;
  walk(value, {
    visit: 'Function',
    enter: (fn: FunctionNode) => {
      const name = fn.children.first;
      if (fn.name.toLowerCase() !== 'var' || name?.type !== 'Identifier') return;
      if (Tokenami.isCustomVariable(name.name)) return;
      visit(name, fn === standaloneNode);
    },
  });
}

/* -------------------------------------------------------------------------------------------------
 * getPrivateVariableError
 * -----------------------------------------------------------------------------------------------*/

function getPrivateVariableError(name: string, path?: string) {
  if (!name.startsWith('--_')) return;
  const location = path ? ` in '${path}'` : '';
  const message = `Cannot reference private variable '${name}'${location}.`;
  if (name === Tokenami.gridProperty())
    return `${message} Use 'config.grid' to define a theme token.`;
  return message;
}

/* ---------------------------------------------------------------------------------------------- */

export { createTokenReferenceValidator, visitVariableReferences, getPrivateVariableError };
