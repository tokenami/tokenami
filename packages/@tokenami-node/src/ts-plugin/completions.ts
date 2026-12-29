import ts from 'typescript/lib/tsserverlibrary.js';
import * as TokenamiConfig from '@tokenami/config';
import * as tokenami from '../utils';
import { getPropertyName, getReferenceTheme, isColorValue } from './common';

type PropertyKeyKind = 'quoted' | 'unquoted' | 'shorthand';

interface CompletionEntry extends ts.CompletionEntry {
  insertText: string;
}

interface SelectorCompletionEntry extends CompletionEntry {
  details: { selector: TokenamiConfig.Selector };
}

interface ValueCompletionEntry extends CompletionEntry {
  details: { themeKey: string; token: string };
}

type CompletionEntries = Record<
  string,
  CompletionEntry | SelectorCompletionEntry | ValueCompletionEntry
>;
type SelectorCompletionEntries = Record<string, SelectorCompletionEntry>;
type ValueCompletionEntries = Record<string, ValueCompletionEntry>;

type ThemeMeta = {
  colorThemeKeys: Set<string>;
  tokenValueOrders: Map<TokenamiConfig.TokenValue, number>;
};

/* -------------------------------------------------------------------------------------------------
 * TokenamiCompletions
 * -----------------------------------------------------------------------------------------------*/

class TokenamiCompletions {
  #config: TokenamiConfig.Config;
  #selectorEntries: [string, TokenamiConfig.Selector][];
  #base: CompletionEntries;
  #selectorSnippets: SelectorCompletionEntries;

  #validProperties: string[];
  #themeMeta: ThemeMeta;

  constructor(
    config: TokenamiConfig.Config,
    theme = getReferenceTheme(config.system.theme),
    private typescript = ts
  ) {
    this.#config = config;
    this.#validProperties = [...tokenami.getValidProperties(this.#config)];
    this.#themeMeta = this.#computeThemeMeta(theme);
    this.#selectorEntries = Object.entries(this.#config.system.selectors || {});
    this.#base = this.#getBaseCompletions();
    const selectors = this.#getSelectorConfigEntries();
    const queries = Object.entries(config.system.queries ?? {});
    this.#selectorSnippets = this.#getVariantCompletions([...selectors, ...queries]);
  }

  propertySearch(input: string, kind: PropertyKeyKind = 'quoted'): CompletionEntries {
    const variants = this.variantSearch(input);
    const results = TokenamiConfig.hasVariants(input) ? variants : { ...this.#base, ...variants };
    if (kind === 'quoted') return results;

    const quoted: CompletionEntries = {};
    for (const [name, entry] of Object.entries(results)) {
      const insertText = quoteProperty(entry, kind === 'shorthand');
      quoted[name] = {
        ...entry,
        insertText,
        ...(insertText.includes('${') && { isSnippet: true }),
      };
    }
    return quoted;
  }

  valueSearch(original: readonly ts.CompletionEntry[], quote = false): ValueCompletionEntries {
    const result: ValueCompletionEntries = {};
    for (const [index, entry] of original.entries()) {
      const value = entry.name.replace(/^(['"])(.*)\1$/, '$2');
      const parsed = TokenamiConfig.TokenValue.safeParse(value);
      if (!parsed.success || result[parsed.output]) continue;
      const entryName = parsed.output;
      const { themeKey, token } = TokenamiConfig.getTokenValueParts(entryName);
      const isColor = this.#themeMeta.colorThemeKeys.has(themeKey);
      const order = this.#themeMeta.tokenValueOrders.get(entryName);

      // TypeScript returns source with the label when requesting completion details.
      result[entryName] = {
        name: `$${token}`,
        source: entryName,
        kind: this.typescript.ScriptElementKind.string,
        kindModifiers: isColor ? 'color' : themeKey,
        sortText: this.#createSortText(`${themeKey}${order ?? index}`),
        insertText: quote ? `"${entryName}"` : entryName,
        labelDetails: { detail: '', description: entryName },
        details: { themeKey, token },
      };
    }

    return result;
  }

  themeValueSearch(node: ts.Node, position: number) {
    const input = getThemeValueInput(this.typescript, node, position);
    if (!input) return;

    const { themeKey, token, replacementSpan } = input;
    const { tokenValueOrders, colorThemeKeys } = this.#themeMeta;
    const results: ValueCompletionEntries = {};
    for (const [value, order] of tokenValueOrders) {
      const parts = TokenamiConfig.getTokenValueParts(value);
      const sameCategory = parts.themeKey === themeKey;
      if (sameCategory && parts.token === token) continue;

      results[value] = {
        name: value,
        kind: this.typescript.ScriptElementKind.string,
        kindModifiers: colorThemeKeys.has(parts.themeKey) ? 'color' : parts.themeKey,
        sortText: this.#createSortText(`${sameCategory ? 0 : 1}:${parts.themeKey}:${order}`),
        filterText: `${parts.token} ${value}`,
        insertText: input.insideVar ? parts.property : value,
        replacementSpan,
        details: parts,
      };
    }
    return results;
  }

  variantSearch(input: string): SelectorCompletionEntries {
    const { alias, variants } = TokenamiConfig.getTokenPropertySplit(
      input as TokenamiConfig.TokenProperty
    );
    if (!variants.length) return this.#selectorSnippets;

    if (variants.length > 2) return {};
    const [first, second] = variants;
    if (!first) return {};
    const query = this.#config.system.queries?.[first];
    if (second !== undefined) {
      if (!query) return {};
      const selectors = this.#getSelectorConfigEntries(second);
      const entries = this.#getQuerySelectorConfigEntries(first, query, selectors);
      return this.#getVariantCompletions(entries, alias);
    }

    if (!query) {
      const selectors = this.#getSelectorConfigEntries(first);
      return this.#getVariantCompletions(selectors, alias);
    }
    const result = this.#getVariantCompletions([[first, query]], alias);
    const selectors = this.#getSelectorConfigEntries();
    const entries = this.#getQuerySelectorConfigEntries(first, query, selectors);
    const snippets = this.#getVariantCompletions(entries);
    return Object.assign(result, snippets);
  }

  #createSortText(name: string) {
    const sortText = name.replace(/[0-9]+/g, (m) => m.padStart(6, '0')).replaceAll('-', '');
    return `$${sortText}`;
  }

  #getBaseCompletions(): CompletionEntries {
    const result: CompletionEntries = {};
    for (const property of this.#validProperties) {
      const name = TokenamiConfig.tokenProperty(property);
      const sortText = this.#createSortText(`$${name}`);
      const entry = this.#createPropertyEntry(name, sortText);
      result[entry.name] = entry;
    }
    return result;
  }

  #getVariantCompletions(
    entries: [string, TokenamiConfig.Selector][],
    alias?: string
  ): SelectorCompletionEntries {
    const result: SelectorCompletionEntries = {};
    const search = alias?.replaceAll('-', '');
    // Selector snippets end in an underscore, ready for a property name.
    const properties = alias === undefined ? [''] : this.#validProperties;

    for (const property of properties) {
      if (search && !matchesProperty(property, search)) continue;
      for (const [variant, selector] of entries) {
        const name = TokenamiConfig.variantProperty(variant, property);
        const entry = this.#createPropertyEntry(name);
        result[name] = { ...entry, details: { selector } };
      }
    }

    return result;
  }

  #computeThemeMeta(flatTheme: TokenamiConfig.Theme): ThemeMeta {
    const colorThemeKeys = new Set<string>();
    const tokenValueOrders = new Map<TokenamiConfig.TokenValue, number>();

    for (const [themeKey, tokens] of Object.entries(flatTheme)) {
      const tokenKeys = Object.keys(tokens);
      const [firstValue] = Object.values(tokens);

      if (typeof firstValue === 'string' && isColorValue(firstValue)) {
        colorThemeKeys.add(themeKey);
      }

      for (const [index, token] of tokenKeys.entries()) {
        const tokenValue = TokenamiConfig.tokenValue(themeKey, token);
        tokenValueOrders.set(tokenValue, index);
      }
    }

    return { colorThemeKeys, tokenValueOrders };
  }

  #getSelectorConfigEntries(variant?: string): [string, TokenamiConfig.Selector][] {
    if (variant === undefined) return [...this.#selectorEntries, ['{}', '']];
    if (TokenamiConfig.hasArbitrarySelector(variant)) return [[variant, '']];
    return this.#selectorEntries.filter(([name]) => name === variant);
  }

  #getQuerySelectorConfigEntries(
    query: string,
    atRule: string,
    selectors: readonly [string, TokenamiConfig.Selector][]
  ): [string, TokenamiConfig.Selector][] {
    return selectors.map(([name, value]) => [`${query}_${name}`, [atRule].concat(value)]);
  }

  #createPropertyEntry(name: string, sortText = this.#createSortText(name)): CompletionEntry {
    const kind = this.typescript.ScriptElementKind.memberVariableElement;
    const kindModifiers = this.typescript.ScriptElementKindModifier.optionalModifier;
    const isSelector = name.endsWith('_');
    const filterText = isSelector ? name.slice(0, -1) : name;
    const insertText = name.replace('{}', '{${1}}');
    const isSnippet = insertText.includes('${');

    return {
      name,
      filterText,
      kind,
      kindModifiers,
      sortText,
      insertText,
      ...(isSnippet && { isSnippet }),
    };
  }
}

/* -------------------------------------------------------------------------------------------------
 * getThemeValueInput
 * -----------------------------------------------------------------------------------------------*/

function getThemeValueInput(typescript: typeof ts, node: ts.Node, position: number) {
  if (!typescript.isStringLiteral(node) && !typescript.isTemplateLiteralToken(node)) return;
  const path: string[] = [];
  let current: ts.Node = node;
  if (typescript.isTemplateHead(node)) current = node.parent;
  if (typescript.isTemplateMiddleOrTemplateTail(node)) current = node.parent.parent;
  while (
    typescript.isPropertyAssignment(current.parent) &&
    current.parent.initializer === current
  ) {
    const name = getPropertyName(typescript, current.parent.name);
    if (!name) return;
    path.unshift(name);
    current = current.parent.parent;
  }

  const [configKey, systemKey, ...themePath] = path;
  if (configKey !== 'system' || systemKey !== 'theme') return;
  const isBase = themePath.length === 2;
  const isRoot = themePath.length === 3 && themePath[0] === 'root';
  const isMode = themePath.length === 4 && themePath[0] === 'modes';
  if (!isBase && !isRoot && !isMode) return;
  const [themeKey, token] = themePath.slice(-2);
  if (!themeKey || !token) return;

  const start = node.getStart() + 1;
  if (position < start) return;
  const text = node.getSourceFile().text;
  const before = text.slice(start, position);
  const after = text.slice(position, node.end);
  const fragment = before.match(/(?:\bvar\(\s*)?[\w-]*$/)?.[0] ?? '';
  const suffix = after.match(/^[\w-]*/)?.[0] ?? '';
  const afterSuffix = after.slice(suffix.length);

  // Keep an existing var() wrapper, including any fallback after the comma.
  const insideVar = fragment.startsWith('var(') && /^\s*[,)]/.test(afterSuffix);
  const prefix = insideVar ? fragment.slice(4).trimStart() : fragment;
  return {
    themeKey,
    token,
    insideVar,
    replacementSpan: { start: position - prefix.length, length: prefix.length + suffix.length },
  };
}

/* -------------------------------------------------------------------------------------------------
 * matchesProperty
 * -----------------------------------------------------------------------------------------------*/

function matchesProperty(property: string, search: string) {
  const words = property.split('-');
  const compact = words.join('');
  let offset = 0;
  for (const word of words) {
    if (compact.startsWith(search, offset)) return true;
    offset += word.length;
  }
  return false;
}

/* -------------------------------------------------------------------------------------------------
 * quoteProperty
 * -----------------------------------------------------------------------------------------------*/

function quoteProperty(entry: CompletionEntry, addValue: boolean) {
  if (!entry.name.endsWith('_')) {
    const key = `"${entry.insertText}"`;
    return addValue ? `${key}: \${1}` : key;
  }
  // Arbitrary selectors already use the first tab stop inside the braces.
  const property = entry.isSnippet ? '${2}' : '${1}';
  const value = entry.isSnippet ? '${3}' : '${2}';
  const key = `"${entry.insertText}${property}"`;
  return addValue ? `${key}: ${value}` : key;
}

/* ---------------------------------------------------------------------------------------------- */

export { TokenamiCompletions };
export type { PropertyKeyKind, CompletionEntries };
