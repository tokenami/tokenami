import * as Tokenami from '@tokenami/config';
import { parse, walk, type CssNode } from 'css-tree';
import ts from 'typescript/lib/tsserverlibrary.js';
import { getReferenceTheme } from './common';
import { INVALID_VALUE } from './error-codes';

export function createTokenReferenceValidator(config: Tokenami.Config) {
  const theme = getReferenceTheme(config.theme);

  return (alias: string, node: ts.Expression, file: ts.SourceFile) => {
    if (!ts.isStringLiteralLike(node) || !node.text.includes('var(')) return;

    let value: CssNode;
    try {
      value = parse(node.text, { context: 'value', parseCustomProperty: true, positions: true });
    } catch {
      // The author may still be typing an incomplete value.
      return;
    }
    if (value.type !== 'Value') return;

    const standalone = value.children.size === 1 && value.children.first;
    const diagnostics: (ts.Diagnostic & { token?: string })[] = [];
    walk(value, {
      visit: 'Function',
      enter(fn) {
        const name = fn.children.first;
        if (fn.name !== 'var' || name?.type !== 'Identifier') return;
        if (Tokenami.isCustomVariable(name.name)) return;
        const ref = Tokenami.TokenValue.safeParse(`var(${name.name})`);
        if (!ref.success) return;

        const { themeKey, token } = Tokenami.getTokenValueParts(ref.output);
        const scale = theme[themeKey];
        let messageText: string | undefined;
        let suggestedToken: string | undefined;
        if (!scale || !Object.hasOwn(scale, token)) {
          // A selector property can also have the form --group_name.
          if (config.selectors?.[themeKey] || config.responsive?.[themeKey]) return;
          const suggestion = scale && Object.keys(scale).find((key) => isTypo(token, key));
          messageText = `Unknown theme token '${themeKey}.${token}'.`;
          if (suggestion) {
            suggestedToken = Tokenami.tokenValue(themeKey, suggestion);
            messageText += ` Did you mean '${suggestedToken}'?`;
          }
        } else if (fn === standalone) {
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
        if (!messageText) return;

        // Escapes in a JS string can shift CSS offsets relative to the source.
        const location = node.text === node.getText(file).slice(1, -1) && name.loc;
        diagnostics.push({
          file,
          category: ts.DiagnosticCategory.Error,
          code: INVALID_VALUE,
          start: node.getStart(file) + (location ? 1 + location.start.offset : 0),
          length: location ? name.name.length : node.getWidth(file),
          messageText,
          token: location ? suggestedToken : undefined,
        });
      },
    });
    return diagnostics.length ? diagnostics : undefined;
  };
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
