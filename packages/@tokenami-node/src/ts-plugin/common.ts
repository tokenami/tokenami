import type ts from 'typescript/lib/tsserverlibrary.js';
import * as culori from 'culori';
import {
  getCSSPropertiesForAlias,
  hasTokenProperty,
  isTokenProperty,
  type Config,
  type Theme,
} from '@tokenami/config';
import { getThemeFromConfig } from '../utils';

type TokenamiDiagnostic = ts.Diagnostic & {
  missingTokenAssignment?: ts.PropertyAssignment;
  fix?: { text: string; quote: boolean };
};

/* -----------------------------------------------------------------------------------------------
 * isColorValue
 * ---------------------------------------------------------------------------------------------*/

function isColorValue(value: string | undefined): boolean {
  if (!value) return false;
  try {
    // culori parses number strings as colours e.g. "300" becomes `{ mode: 'rgb', r: 0,2, g: 0, b: 0 }`
    // so we make sure value cannot coerce to a number before parsing
    const numericValue = Number(value);
    if (!Number.isNaN(numericValue)) return false;
    const color = replaceCssVarsWithFallback(value);
    return culori.parse(color) !== undefined;
  } catch {
    return false;
  }
}

/* -----------------------------------------------------------------------------------------------
 * isColorThemeEntry
 * ---------------------------------------------------------------------------------------------*/

function isColorThemeEntry(modeValues: Record<string, string>) {
  const [firstValue] = Object.values(modeValues);
  return isColorValue(firstValue);
}

/* -----------------------------------------------------------------------------------------------
 * replaceCssVarsWithFallback
 * ---------------------------------------------------------------------------------------------*/

function replaceCssVarsWithFallback(value: string) {
  // regular expression to find CSS variables with fallback values
  const regex = /var\([\w-]+,\s*([\w-]+)\)/g;
  // replace the CSS variables with their fallback values
  return value.replace(regex, '$1');
}

/* ---------------------------------------------------------------------------------------------- */

function mayContainTokenProperty(text: string) {
  // Escape sequences and line continuations can hide either leading hyphen.
  return hasTokenProperty(text) || text.includes('\\');
}

function isTokenPropertyAssignment(
  typescript: typeof ts,
  node: ts.Node
): node is ts.PropertyAssignment & { name: ts.StringLiteral } {
  return (
    typescript.isPropertyAssignment(node) &&
    typescript.isStringLiteral(node.name) &&
    isTokenProperty(node.name.text)
  );
}

function getPropertyName(typescript: typeof ts, name: ts.PropertyName) {
  if (
    typescript.isIdentifier(name) ||
    typescript.isStringLiteral(name) ||
    typescript.isNumericLiteral(name)
  ) {
    return name.text;
  }
}

function getPropertyScales(alias: string, config: Config) {
  const scales = (key: string) =>
    config.system.customProperties?.[key] ?? config.system.properties?.[key];
  // An explicit mapping (including an empty list) takes precedence over alias expansion.
  const explicit = scales(alias);
  if (explicit) return [explicit];
  const keys = getCSSPropertiesForAlias(alias, config.system.aliases);
  return Array.isArray(keys) ? keys.map(scales) : [];
}

// A mode can add tokens to a category that already exists in the root theme.
function getReferenceTheme(config: Config['system']['theme']): Theme {
  const { root, modes } = getThemeFromConfig(config);
  const themes = [root, ...Object.values(modes)];
  const result = Object.create(null) as Theme;
  for (const theme of themes) {
    for (const [key, tokens] of Object.entries(theme)) {
      result[key] = { ...result[key], ...tokens };
    }
  }
  return result;
}

/* ---------------------------------------------------------------------------------------------- */

export {
  getPropertyScales,
  getReferenceTheme,
  getPropertyName,
  isTokenPropertyAssignment,
  mayContainTokenProperty,
  isColorValue,
  isColorThemeEntry,
  replaceCssVarsWithFallback,
};
export type { TokenamiDiagnostic };
