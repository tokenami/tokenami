import * as Tokenami from '@tokenami/config';
import type ts from 'typescript/lib/tsserverlibrary.js';
import { getThemeFromConfig } from '../utils';
import { getPropertyScales } from './common';
import { MATCHING_TOKEN } from './error-codes';

// Index only substitutions that preserve the value in every theme mode.
function createTokenMatcher(config: Tokenami.Config, typescript: typeof ts) {
  const { root, modes } = getThemeFromConfig(config.system.theme);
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
      const token = values.has(literal) ? null : Tokenami.tokenValue(scale, name);
      values.set(literal, token);
    }
  }

  return (alias: string, value: ts.Expression, file: ts.SourceFile) => {
    if (!config.system.properties && !config.system.customProperties) return;
    if (!typescript.isStringLiteralLike(value) && !typescript.isNumericLiteral(value)) return;
    const literal = value.text;
    const isGlobalKeyword = /^(initial|unset|inherit|revert|revert-layer)$/i.test(literal);
    if (!literal || isGlobalKeyword) return;
    if (Tokenami.TokenValue.safeParse(literal).success) return;
    let match: string | undefined;
    const propertyScales = getPropertyScales(alias, config);
    for (const scales of propertyScales) {
      if (!Array.isArray(scales)) return;
      if (typescript.isNumericLiteral(value) && scales.includes('grid')) return;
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
      fix: { text: match, quote: true },
      file,
      start: value.getStart(file),
      length: value.getWidth(file),
      category: typescript.DiagnosticCategory.Warning,
      code: MATCHING_TOKEN,
      messageText: `Use '${match}' instead of '${literal}' to follow the theme.`,
    };
  };
}

/* ---------------------------------------------------------------------------------------------- */

export { createTokenMatcher };
