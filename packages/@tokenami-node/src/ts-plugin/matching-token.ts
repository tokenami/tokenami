import * as Tokenami from '@tokenami/config';
import ts from 'typescript/lib/tsserverlibrary.js';
import { getThemeFromConfig } from '../utils';
import { MATCHING_TOKEN } from './error-codes';

// Index only substitutions that preserve the value in every theme mode.
export function createTokenMatcher(config: Tokenami.Config) {
  const { root, modes } = getThemeFromConfig(config.theme);
  const overrides = Object.values(modes);
  const tokens = new Map<string, Map<string, string | null>>();
  for (const [scale, entries] of Object.entries(root)) {
    const values = new Map<string, string | null>();
    tokens.set(scale, values);
    for (const [name, value] of Object.entries(entries)) {
      const changesByMode = overrides.some((mode) => {
        const override = mode[scale]?.[name];
        return override != null && override !== value;
      });
      if (changesByMode) continue;
      // Avoid recommending one of several tokens with the same value.
      const literal = String(value);
      values.set(literal, values.has(literal) ? null : Tokenami.tokenValue(scale, name));
    }
  }

  return (
    property: Tokenami.TokenProperty,
    value: ts.Expression,
    file: ts.SourceFile
  ): ts.Diagnostic | undefined => {
    if (!config.properties && !config.customProperties) return;
    if (!ts.isStringLiteralLike(value) && !ts.isNumericLiteral(value)) return;
    const literal = value.text;
    if (!literal || /^(initial|unset|inherit|revert|revert-layer)$/i.test(literal)) return;
    if (Tokenami.TokenValue.safeParse(literal).success) return;
    const parts = Tokenami.getTokenPropertyParts(property, config);
    if (!parts) return;
    const names =
      config.customProperties?.[parts.alias] || config.properties?.[parts.alias]
        ? [parts.alias]
        : Tokenami.getCSSPropertiesForAlias(parts.alias, config.aliases);
    if (!Array.isArray(names)) return;
    let match: string | undefined;
    for (const name of names) {
      const scales = config.customProperties?.[name] ?? config.properties?.[name];
      if (!Array.isArray(scales)) return;
      if (ts.isNumericLiteral(value) && scales.includes('grid')) return;
      let candidate: string | undefined;
      for (const scale of scales) {
        const token = tokens.get(scale)?.get(literal);
        if (token === undefined) continue;
        if (!token || candidate) return;
        candidate = token;
      }
      if (!candidate || (match && candidate !== match)) return;
      match = candidate;
    }
    if (!match) return;
    return {
      file,
      start: value.getStart(file),
      length: value.getWidth(file),
      category: ts.DiagnosticCategory.Warning,
      code: MATCHING_TOKEN,
      messageText: `Use '${match}' instead of '${literal}' to follow the theme.`,
    };
  };
}
