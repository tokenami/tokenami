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

export type TokenamiDiagnostic = ts.Diagnostic & {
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
    const isString = isNaN(Number(value));
    return isString ? Boolean(culori.parse(replaceCssVarsWithFallback(value))) : false;
  } catch {
    return false;
  }
}

/* -----------------------------------------------------------------------------------------------
 * isColorThemeEntry
 * ---------------------------------------------------------------------------------------------*/

function isColorThemeEntry(modeValues: Record<string, string>) {
  const firstValue = Object.values(modeValues)?.[0];
  return isColorValue(firstValue);
}

/* -----------------------------------------------------------------------------------------------
 * replaceCssVarsWithFallback
 * ---------------------------------------------------------------------------------------------*/

function replaceCssVarsWithFallback(value: string) {
  // regular expression to find CSS variables with fallback values
  const regex = /var\([\w-_]+,\s*([\w-_]+)\)/g;
  // replace the CSS variables with their fallback values
  return value.replace(regex, (_, fallback) => fallback);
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
  const result: Theme = Object.create(null);
  for (const theme of [root, ...Object.values(modes)]) {
    for (const [key, tokens] of Object.entries(theme)) {
      result[key] = { ...result[key], ...tokens };
    }
  }
  return result;
}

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
