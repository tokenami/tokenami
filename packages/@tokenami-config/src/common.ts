import { type Config } from './config';

// MurmurHash2 with the seed and low-byte encoding used by @emotion/hash.
// The CLI and runtime must hash the same input identically.
const multiply = (word: number) => Math.imul(word, 0x5bd1e995);

function hashNumber(input: string) {
  const byte = (index: number) => input.charCodeAt(index) & 255;
  let h = 0;
  let i = 0;
  for (; i + 4 <= input.length; i += 4) {
    const word = multiply(byte(i) | (byte(i + 1) << 8) | (byte(i + 2) << 16) | (byte(i + 3) << 24));
    h = multiply(h) ^ multiply(word ^ (word >>> 24));
  }
  // A partial final word is mixed directly into the hash.
  if (i < input.length) {
    let word = 0;
    // Shifts wrap at 32, so this fills one byte of the word.
    for (; i < input.length; i++) word |= byte(i) << (i * 8);
    h = multiply(h ^ word);
  }
  h = multiply(h ^ (h >>> 13));
  return (h ^ (h >>> 15)) >>> 0;
}

function hash(input: string) {
  return hashNumber(input).toString(36);
}

/* -------------------------------------------------------------------------------------------------
 * GridProperty
 * -----------------------------------------------------------------------------------------------*/

type GridProperty = '--_grid';
const gridPropertyRegex = /--_grid/;

const GridProperty = {
  safeParse: (input: unknown) => validate<GridProperty>(gridPropertyRegex, input),
};

function gridProperty(): GridProperty {
  return `--_grid`;
}

/* -------------------------------------------------------------------------------------------------
 * GridValue
 * -----------------------------------------------------------------------------------------------*/

type GridValue = number;
const gridValueRegex = /^\d+/;

const GridValue = {
  safeParse: (input: unknown) => validate<GridValue>(gridValueRegex, input),
};

/* -------------------------------------------------------------------------------------------------
 * TokenProperty
 * -----------------------------------------------------------------------------------------------*/

type TokenProperty<P extends string = string> = `--${P}`;
// will match css variable names that start with `--` and optionally include curly brackets
// (for arbitrary values), while excluding those prefixed with `var(`
const tokenPropertyRegex = /(?<!var\()--(?:[^'":{}]+|{[^}]*})+/g;

const TokenProperty = {
  safeParse: (input: unknown) => validate<TokenProperty>(tokenPropertyRegex, input),
};

function tokenProperty(name: string): TokenProperty {
  return `--${name}`;
}

function parsedTokenProperty(name: string): TokenProperty {
  return parseProperty(tokenProperty(name));
}

/* -------------------------------------------------------------------------------------------------
 * VariantProperty
 * -----------------------------------------------------------------------------------------------*/

type VariantProperty<P extends string = string, V extends string = string> = `--${V}_${P}`;
const variantPropertyRegex = /(?<!var\()--((\w)([\w-]+)_([\w-]+))/;

const VariantProperty = {
  safeParse: (input: unknown) => validate<VariantProperty>(variantPropertyRegex, input),
};

function variantProperty(variant: string, name: string): VariantProperty {
  return `--${variant}_${name}`;
}

function parsedVariantProperty(variant: string, name: string): VariantProperty {
  return parseProperty(variantProperty(variant, name));
}

/* -------------------------------------------------------------------------------------------------
 * TokenValue
 * -----------------------------------------------------------------------------------------------*/

type TokenValue<TK extends string = string, V extends string = string> = `var(--${TK}_${V})`;

const TokenValue = {
  safeParse: (input: unknown) => validateTokenValue(input),
};

function tokenValue<TK extends string, N extends string>(themeKey: TK, name: N): TokenValue<TK, N> {
  return `var(--${themeKey}_${name})`;
}

/* -------------------------------------------------------------------------------------------------
 * Validate
 * -----------------------------------------------------------------------------------------------*/

type Validated<T> = { success: true; output: T } | { success: false };

function validate<T>(regex: RegExp, input: unknown): Validated<T> {
  try {
    const [match] = String(input).match(regex) || [];
    if (match) {
      return { success: true, output: match as T };
    } else {
      return { success: false };
    }
  } catch (e) {
    return { success: false };
  }
}

function validateTokenValue(input: unknown): Validated<TokenValue> {
  const value = String(input);
  const prefix = 'var(--';
  const suffix = ')';
  const tokenParts = value.slice(prefix.length, -suffix.length);
  const underscoreIndex = tokenParts.indexOf('_');
  const hasSingleInternalUnderscore =
    underscoreIndex > 0 &&
    underscoreIndex < tokenParts.length - 1 &&
    underscoreIndex === tokenParts.lastIndexOf('_');

  if (value.startsWith(prefix) && value.endsWith(suffix) && hasSingleInternalUnderscore) {
    return { success: true, output: value as TokenValue };
  }

  return { success: false };
}

/* -------------------------------------------------------------------------------------------------
 * getTokenPropertyName
 * -----------------------------------------------------------------------------------------------*/

function getTokenPropertyName(property: TokenProperty) {
  const propertyPrefix = tokenProperty('');
  return property.replace(propertyPrefix, '');
}

/* -------------------------------------------------------------------------------------------------
 * getTokenPropertySplit
 * -----------------------------------------------------------------------------------------------*/

// Both the compiler and runtime use the same selector boundary. The prefix
// includes its trailing underscore so the runtime can reuse it as written.
const SELECTOR_PROPERTY = /^([^_{]+_)?\{([^}]*)\}_(.*)$/s;

// Only the CSS prefix and alias are needed to expand a property at runtime.
function splitPropertyAlias(key: string): [scope: string, alias: string] {
  const match = SELECTOR_PROPERTY.exec(key.slice(2));
  if (match) {
    const [, prefix = '', selector, alias] = match;
    return [`--${prefix}${encodeSelector(selector!)}_`, alias!];
  }
  const start = key.lastIndexOf('_') + 1;
  return start ? [escapeProperty(key.slice(0, start)), key.slice(start)] : ['--', key.slice(2)];
}

function splitPropertyName(name: string) {
  const match = SELECTOR_PROPERTY.exec(name);
  if (!match) return name.split('_');
  const [, prefix, selector, property] = match;
  const variant = `{${selector}}`;
  return prefix ? [prefix.slice(0, -1), variant, property!] : [variant, property!];
}

// Check the shape of a property without parsing or consulting the user's config.
const isTokenProperty = (property: string) => property.startsWith('--');
const hasTokenProperty = (text: string) => text.includes('--');
const isCustomVariable = (property: string) => property.startsWith('---');
const hasArbitrarySelector = (property: string) => property.includes('{');
const hasVariants = (property: string) => property.includes('_');

function getTokenPropertySplit(property: TokenProperty) {
  const name = getTokenPropertyName(property);
  const variants = splitPropertyName(name);
  const alias = variants.pop()!;
  return { alias, variants };
}

/* -------------------------------------------------------------------------------------------------
 * getTokenPropertyParts
 * -----------------------------------------------------------------------------------------------*/

type PropertyParts = {
  alias: string;
  query?: string;
  selector?: string;
  variant?: string;
};

function getTokenPropertyParts(tokenProperty: TokenProperty, config: Config): PropertyParts | null {
  const { alias, variants } = getTokenPropertySplit(tokenProperty);
  const [firstVariant, secondVariant] = variants;
  const query = getValidQuery(firstVariant, config);
  // A name in both maps is a query unless it follows another query.
  const selector = getValidSelector(query ? secondVariant : firstVariant, config);
  const validVariant = [query, selector].filter(Boolean).join('_');
  const variantProp = variantProperty(validVariant, alias);
  if (firstVariant && variantProp !== tokenProperty) return null;
  return { alias, query, selector, variant: validVariant };
}

/* -------------------------------------------------------------------------------------------------
 * getValidSelector
 * -----------------------------------------------------------------------------------------------*/

function getValidSelector(selector: string | undefined, config: Config) {
  if (!selector) return;
  const configSelector = config.system.selectors?.[selector!];
  return (getArbitrarySelector(selector) || configSelector) && selector;
}

/* -------------------------------------------------------------------------------------------------
 * getValidQuery
 * -----------------------------------------------------------------------------------------------*/

function getValidQuery(query: string | undefined, config: Config) {
  if (!query) return;
  return config.system.queries?.[query] && query;
}

/* -------------------------------------------------------------------------------------------------
 * getArbitrarySelector
 * -----------------------------------------------------------------------------------------------*/

function getArbitrarySelector(selector: string | undefined) {
  return selector?.match(/^{(.+)}$/)?.[1];
}

/* -------------------------------------------------------------------------------------------------
 * getTokenValueParts
 * -----------------------------------------------------------------------------------------------*/

function getTokenValueParts(tokenValue: TokenValue) {
  const property = tokenValue.slice('var('.length, -')'.length);
  const separatorIndex = property.indexOf('_');
  const themeKey = property.slice('--'.length, separatorIndex);
  const token = property.slice(separatorIndex + 1);

  return { property, themeKey, token };
}

/* -------------------------------------------------------------------------------------------------
 * getCSSPropertiesForAlias
 * -------------------------------------------------------------------------------------------------
 * an alias can be used for multiple CSS properties e.g. `px` can apply to `padding-left`
 * and `padding-right`, so this gets an array of CSS properties for a given alias.
 * -----------------------------------------------------------------------------------------------*/

function getCSSPropertiesForAlias(alias: string, aliases: Config['system']['aliases']): string[] {
  return (aliases as any)?.[alias] || [alias];
}

// The runtime cannot see the rest of the stylesheet, so an ID must depend
// only on the key. Length separates base, named and arbitrary conditions.
// createSheet handles collisions within each group without a client lookup.
function propertyClass(key: string) {
  return parsedPropertyClass(parseProperty(key as TokenProperty));
}

// Hash the CSS identifier directly so forwarded styles need no selector decoder.
function parsedPropertyClass(name: string) {
  if (hasVariants(name)) {
    // An empty variant before "a" marks an encoded selector.
    if (/^--(?:[^_]+_)?_a/.test(name)) return 't' + hash(name).padStart(5, '0');
    return 't' + hash(name).slice(-4).padStart(4, '0');
  }

  // The low 15 bits of the unprefixed property are unique for all supported properties.
  const id = hashNumber(name.slice(2)) & 0x7fff;
  return 't' + id.toString(32).padStart(3, '0');
}

// The utility ID enables a declaration. This marker forces it to roll back
// instead, so a collision with a short utility ID could hide a real value.
function resetClass(key: string) {
  return parsedResetClass(parseProperty(key as TokenProperty));
}

function needsLogicalReset(name: string) {
  return /-(block|inline)$/.test(name);
}

function parsedResetClass(name: string) {
  return 'tx-' + hash(name);
}

/* -------------------------------------------------------------------------------------------------
 * generateClassName
 * -----------------------------------------------------------------------------------------------*/

function generateClassName(properties: Record<string, any>) {
  // The default sort compares code units, which doesn't depend on the locale.
  const keys = Object.keys(properties).sort();
  return 't-' + hash(JSON.stringify(keys.map((key) => [key, properties[key]])));
}

/* -------------------------------------------------------------------------------------------------
 * createLonghandProperty
 * -----------------------------------------------------------------------------------------------*/

function createLonghandProperty(tokenProperty: TokenProperty, cssProperty: string) {
  const parts = getTokenPropertySplit(tokenProperty);
  const aliasRegex = new RegExp(`${parts.alias}$`);
  return tokenProperty.replace(aliasRegex, cssProperty) as TokenProperty;
}

/* -------------------------------------------------------------------------------------------------
 * parseProperty
 * -----------------------------------------------------------------------------------------------*/

// CSS text and CSSOM setProperty must use the same identifier. An empty variant
// before "a" distinguishes encoded selectors from named ones.
function encodeSelector(selector: string) {
  return (
    '_a' +
    selector.replace(
      /[^a-zA-Z0-9]/g,
      (char) => '-' + char.charCodeAt(0).toString(16).padStart(4, '0')
    )
  );
}

function decodeSelector(selector: string) {
  return selector.replace(/-([\da-f]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

// Forwarded property names may already be escaped.
const specialCharsRegex = /\\?[&#.:;>~*[\]=,"'()+{}]/g;

function parseProperty<T extends TokenProperty>(str: T) {
  if (!hasArbitrarySelector(str)) return escapeProperty(str) as T;
  const [prefix, name] = splitPropertyAlias(str);
  return (prefix + escapeProperty(name)) as T;
}

function escapeProperty(str: string) {
  return str.replace(specialCharsRegex, (match) => (match.length > 1 ? match : '\\' + match));
}

/* -------------------------------------------------------------------------------------------------
 * stringifyProperty
 * -----------------------------------------------------------------------------------------------*/

// Published variable names use --[variant_]_a<encoded selector>_<property>.
const ENCODED_SELECTOR =
  /^(--(?:[a-zA-Z0-9][a-zA-Z0-9-]*_)?)_a((?:[a-zA-Z0-9]|-[\da-f]{4})+)(?=_[\w-]+$)/;

function stringifyProperty<T extends string>(property: T) {
  if (hasArbitrarySelector(property)) return property;
  return property.replace(/\\/g, '').replace(ENCODED_SELECTOR, (match, prefix, encoded: string) => {
    const selector = decodeSelector(encoded);
    return selector.includes('&') || selector.startsWith('@') ? `${prefix}{${selector}}` : match;
  }) as T;
}

/* -------------------------------------------------------------------------------------------------
 * iterateAliasProperties
 * -----------------------------------------------------------------------------------------------*/

function* iterateAliasProperties(
  styleEntries: [key: string, value: any][],
  config: Pick<Config['system'], 'aliases'>
): Generator<[string, any, { cssProperties: string[] }]> {
  for (const [key, value] of styleEntries) {
    const tokenProperty = key as TokenProperty;
    const parts = getTokenPropertySplit(tokenProperty);
    const cssProperties = getCSSPropertiesForAlias(parts.alias, config.aliases);
    yield [key, value, { cssProperties }];
  }
}

/* -------------------------------------------------------------------------------------------------
 * calcProperty
 * -----------------------------------------------------------------------------------------------*/

const calcProperty = (property: string) => (property + '__calc') as TokenProperty;

/* -------------------------------------------------------------------------------------------------
 * parseValue
 * -----------------------------------------------------------------------------------------------*/

function parseValue<T>(value: T, baseProperty: TokenProperty): T | string {
  return typeof value === 'number'
    ? `calc(${value} * var(${calcProperty(baseProperty)}, 1))`
    : value;
}

/* -------------------------------------------------------------------------------------------------
 * createLRUCache
 * -----------------------------------------------------------------------------------------------*/

const createLRUCache = <T = any>(limit = 750) => {
  let cache = new Map<string, T>();
  let prevCache = new Map<string, T>();
  let size = 0;

  const set = (key: string, value: T) => {
    if (!cache.has(key) && ++size > limit) {
      prevCache = cache;
      cache = new Map();
      size = 1;
    }
    cache.set(key, value);
  };

  return {
    get(key: string): T | undefined {
      const curr = cache.get(key);
      if (curr !== undefined) return curr;
      const prev = prevCache.get(key);
      if (prev !== undefined) set(key, prev);
      return prev;
    },
    set,
  };
};

/* ---------------------------------------------------------------------------------------------- */

export {
  GridProperty,
  TokenProperty,
  VariantProperty,
  TokenValue,
  GridValue,
  //
  gridProperty,
  tokenProperty,
  variantProperty,
  tokenValue,
  parsedTokenProperty,
  parsedVariantProperty,
  createLonghandProperty,
  calcProperty,
  parseValue,
  parseProperty,
  stringifyProperty,
  escapeProperty,
  getTokenPropertyName,
  splitPropertyAlias,
  splitPropertyName,
  isTokenProperty,
  hasTokenProperty,
  isCustomVariable,
  hasArbitrarySelector,
  hasVariants,
  getTokenPropertySplit,
  getTokenPropertyParts,
  getTokenValueParts,
  getArbitrarySelector,
  getCSSPropertiesForAlias,
  generateClassName,
  propertyClass,
  parsedPropertyClass,
  resetClass,
  parsedResetClass,
  needsLogicalReset,
  iterateAliasProperties,
  hash,
  createLRUCache,
};
