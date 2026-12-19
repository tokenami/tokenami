import type { Logger } from './logger';
import ts from 'typescript/lib/tsserverlibrary.js';
import * as TokenamiConfig from '@tokenami/config';
import * as tokenami from '../utils';
import { getPropertyName, getReferenceTheme, isColorValue } from './common';

interface CompletionEntry extends ts.CompletionEntry {
  insertText: string;
}

interface SelectorCompletionEntry extends CompletionEntry {
  details: { selector: string | string[] };
}

interface ValueCompletionEntry extends CompletionEntry {
  details: { themeKey: string; token: string };
}

type CompletionEntries = { [entryName: string]: CompletionEntry };
type SelectorCompletionEntries = { [entryName: string]: SelectorCompletionEntry };
type ValueCompletionEntries = {
  [originalEntryName: string]: {
    [entryName: string]: ValueCompletionEntry;
  };
};

type ThemeMeta = {
  colorThemeKeys: Set<string>;
  tokenValueOrders: Map<TokenamiConfig.TokenValue, number>;
};

function getThemeValueInput(node: ts.Node, position: number) {
  if (!ts.isStringLiteral(node) && !ts.isTemplateLiteralToken(node)) return;
  const path: string[] = [];
  let current: ts.Node = node;
  if (ts.isTemplateHead(node)) current = node.parent;
  if (ts.isTemplateMiddleOrTemplateTail(node)) current = node.parent.parent;
  while (ts.isPropertyAssignment(current.parent) && current.parent.initializer === current) {
    const name = getPropertyName(current.parent.name);
    if (!name) return;
    path.unshift(name);
    current = current.parent.parent;
  }

  const token = path.pop();
  const themeKey = path.pop();
  if (!themeKey || !token || path[0] !== 'theme') return;
  const isRoot = path.length === 2 && path[1] === 'root';
  const isMode = path.length === 3 && path[1] === 'modes';
  if (path.length !== 1 && !isRoot && !isMode) return;

  const start = node.getStart() + 1;
  if (position < start) return;
  const text = node.getSourceFile().text;
  const before = text.slice(start, position);
  const after = text.slice(position, node.end);
  const fragment = before.match(/(?:\bvar\(\s*)?[\w-]*$/)![0];
  const suffix = after.match(/^[\w-]*/)![0];

  // Keep an existing var() wrapper, including any fallback after the comma.
  const insideVar = fragment.startsWith('var(') && /^\s*[,)]/.test(after.slice(suffix.length));
  const prefix = insideVar ? fragment.slice(4).trimStart() : fragment;
  return {
    themeKey,
    token,
    insideVar,
    replacementSpan: { start: position - prefix.length, length: prefix.length + suffix.length },
  };
}

/* -------------------------------------------------------------------------------------------------
 * TokenamiCompletions
 * -----------------------------------------------------------------------------------------------*/

type TokenamiCompletionsContext = {
  insertFormatter?: (name: string, options?: { type: 'value' | 'property' }) => string;
  logger: Logger;
};

class TokenamiCompletions {
  #ctx: Required<TokenamiCompletionsContext>;
  #config: TokenamiConfig.Config;
  #selectorEntries: [string, TokenamiConfig.Selector][];
  #responsiveEntries: [string, string][];
  #base: CompletionEntries;
  #selectorSnippets: SelectorCompletionEntries;

  // lazily instantiate and cache these
  #_responsiveSelectorSnippets?: SelectorCompletionEntries;
  #_validProperties: string[];
  #_themeMeta: ThemeMeta;

  constructor(config: TokenamiConfig.Config, context: TokenamiCompletionsContext) {
    this.#config = config;
    this.#ctx = { ...context, insertFormatter: context.insertFormatter ?? ((name) => name) };
    this.#_validProperties = Array.from(tokenami.getValidProperties(this.#config));
    this.#_themeMeta = this.#computeThemeMeta();
    this.#selectorEntries = Object.entries(this.#config.selectors || {});
    this.#responsiveEntries = Object.entries(this.#config.responsive || {});
    this.#base = this.#getBaseCompletions();
    this.#selectorSnippets = this.#getSelectorSnippetCompletions();
  }

  get #responsiveSelectorSnippets() {
    if (this.#_responsiveSelectorSnippets) return this.#_responsiveSelectorSnippets;
    const selectorConfig = this.#getSelectorConfigEntries();
    const completions = this.#getResponsiveSelectorSnippetCompletions(selectorConfig);
    this.#_responsiveSelectorSnippets = completions;
    return completions;
  }

  propertySearch(input: string): CompletionEntries {
    const variantResults = this.variantSearch(input);
    if (TokenamiConfig.hasVariants(input)) return variantResults;
    return { ...this.#base, ...variantResults };
  }

  valueSearch(original: ts.CompletionEntry[]): ValueCompletionEntries[string] {
    const result: ValueCompletionEntries[string] = {};

    for (const [index, entry] of original.entries()) {
      const entryName = entry.name.replace(/['"]/g, '');
      const tokenValue = TokenamiConfig.TokenValue.safeParse(entryName);
      if (!tokenValue.success) continue;

      const { themeKey, token } = TokenamiConfig.getTokenValueParts(tokenValue.output);
      const name = `$${token}`;
      const isColor = this.#_themeMeta.colorThemeKeys.has(themeKey);
      const order = this.#_themeMeta.tokenValueOrders.get(tokenValue.output);

      result[name] = {
        name,
        kind: ts.ScriptElementKind.string,
        kindModifiers: isColor ? 'color' : themeKey,
        sortText: this.#createSortText(`${themeKey + (order ?? index)}`),
        insertText: this.#ctx.insertFormatter(entryName, { type: 'value' }),
        labelDetails: { detail: '', description: entryName },
        details: { themeKey, token },
      };
    }

    return result;
  }

  themeValueSearch(node: ts.Node, position: number) {
    const input = getThemeValueInput(node, position);
    if (!input) return;

    const { themeKey, token, replacementSpan } = input;
    const { tokenValueOrders, colorThemeKeys } = this.#_themeMeta;
    const results: ValueCompletionEntries[string] = {};
    for (const [value, order] of tokenValueOrders) {
      const parts = TokenamiConfig.getTokenValueParts(value);
      const sameCategory = parts.themeKey === themeKey;
      if (sameCategory && parts.token === token) continue;

      results[value] = {
        name: value,
        kind: ts.ScriptElementKind.string,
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

    if (variants.length === 1) {
      const search = this.#getSelectorCompletions(alias, variants);
      return Object.assign(search, this.#responsiveSelectorSnippets);
    }

    const selectorConfig = this.#getSelectorConfigEntries(variants);
    return this.#getResponsiveSelectorCompletions(alias, variants, selectorConfig);
  }

  #matchSearch(input: string, entryName: string): boolean {
    const searchEntryName = entryName.replaceAll('-', '');
    const searchInput = input.replaceAll('-', '');
    if (searchEntryName.startsWith(searchInput)) return true;
    const index = searchEntryName.indexOf(searchInput);
    return index > 0 && entryName[index] === '-';
  }

  #createSortText(name: string | number) {
    const text = String(name);
    const sortText = text.replace(/[0-9]+/g, (m) => m.padStart(6, '0')).replaceAll('-', '');
    return `$${sortText}`;
  }

  #getBaseCompletions(): CompletionEntries {
    const result: CompletionEntries = {};
    for (const property of this.#_validProperties) {
      const name = TokenamiConfig.tokenProperty(property);
      const entry = this.#createPropertyEntry(name, this.#createSortText(`$${name}`));
      result[entry.name] = entry;
    }
    return result;
  }

  #getSelectorCompletions(alias: string, variants: string[]): SelectorCompletionEntries {
    const responsiveConfig = this.#getResponsiveConfigEntries(variants);
    const selectorConfig = this.#getSelectorConfigEntries(variants);
    const result: SelectorCompletionEntries = {};

    for (const property of this.#_validProperties) {
      if (!this.#matchSearch(alias, property)) continue;
      const create = this.#createVariantPropertyEntry(property);

      for (const [selector, value] of selectorConfig) {
        const entry = create([selector, value]);
        result[entry.name] = entry;
      }

      for (const [selector, value] of responsiveConfig) {
        const entry = create([selector, value]);
        result[entry.name] = entry;
      }
    }

    return result;
  }

  #getResponsiveSelectorCompletions(
    alias: string,
    variants: string[],
    selectorConfig: [string, string | string[]][]
  ): SelectorCompletionEntries {
    const responsiveSelectors = this.#getResponsiveSelectorConfigEntries(selectorConfig, variants);
    const result: SelectorCompletionEntries = {};

    for (const property of this.#_validProperties) {
      if (!this.#matchSearch(alias, property)) continue;
      const create = this.#createVariantPropertyEntry(property);

      for (const [selector, value] of responsiveSelectors) {
        const entry = create([selector, value]);
        result[entry.name] = entry;
      }
    }

    return result;
  }

  #getSelectorSnippetCompletions(): SelectorCompletionEntries {
    const responsiveConfig = this.#getResponsiveConfigEntries();
    const selectorConfig = this.#getSelectorConfigEntries();
    const create = this.#createVariantPropertyEntry(null);
    const result: SelectorCompletionEntries = {};

    for (const [selector, value] of selectorConfig) {
      const entry = create([selector, value]);
      result[entry.name] = entry;
    }

    for (const [selector, value] of responsiveConfig) {
      const entry = create([selector, value]);
      result[entry.name] = entry;
    }

    return result;
  }

  #getResponsiveSelectorSnippetCompletions(
    selectorConfig: [string, string | string[]][]
  ): SelectorCompletionEntries {
    const entries = this.#getResponsiveSelectorConfigEntries(selectorConfig);
    const create = this.#createVariantPropertyEntry(null);
    const result: SelectorCompletionEntries = {};

    for (const [selector, value] of entries) {
      const entry = create([selector, value]);
      result[entry.name] = entry;
    }

    return result;
  }

  #computeThemeMeta(): ThemeMeta {
    const colorKeys = new Set<string>();
    const flatTheme = getReferenceTheme(this.#config.theme);
    const tokenValueOrders = new Map<TokenamiConfig.TokenValue, number>();

    for (const [themeKey, tokens] of Object.entries(flatTheme)) {
      const tokenKeys = Object.keys(tokens);
      const tokenValues = Object.values(tokens);
      const firstValue = tokenValues[0];

      if (typeof firstValue === 'string' && isColorValue(firstValue)) {
        colorKeys.add(themeKey);
      }

      for (const [index, token] of tokenKeys.entries()) {
        tokenValueOrders.set(TokenamiConfig.tokenValue(themeKey, token), index);
      }
    }

    return { colorThemeKeys: colorKeys, tokenValueOrders };
  }

  #getSelectorConfigEntries(variants?: string[]) {
    const arbitrary = variants?.find(TokenamiConfig.hasArbitrarySelector) ?? '{}';
    const selectorConfig = this.#selectorEntries.concat([[arbitrary, '']]);
    if (!variants) return selectorConfig;
    const variantSet = new Set(variants);
    return selectorConfig.filter(([k]) => variantSet.has(k));
  }

  #getResponsiveConfigEntries(variants?: string[]) {
    if (!variants) return this.#responsiveEntries;
    const variantSet = new Set(variants);
    return this.#responsiveEntries.filter(([k]) => variantSet.has(k));
  }

  #getResponsiveSelectorConfigEntries(
    selectorConfig: [string, TokenamiConfig.Selector][],
    variants?: string[]
  ) {
    const responsiveConfig = this.#getResponsiveConfigEntries(variants);
    const result: [string, TokenamiConfig.Selector][] = [];

    for (const [responsiveSelector, responsiveValue] of responsiveConfig) {
      for (const [selector, value] of selectorConfig) {
        result.push([`${responsiveSelector}_${selector}`, [responsiveValue].concat(value)]);
      }
    }

    return result;
  }

  #createVariantPropertyEntry(property: string | null) {
    return ([selectorName, selector]: [
      string,
      TokenamiConfig.Selector
    ]): SelectorCompletionEntry => {
      const name = TokenamiConfig.variantProperty(selectorName, property ?? '');
      const isArbitrary = name.includes('{}');
      const propertyEntry = isArbitrary
        ? this.#createAribitraryPropertyEntry(name)
        : this.#createPropertyEntry(name);
      return { ...propertyEntry, details: { selector } };
    };
  }

  #createAribitraryPropertyEntry(
    name: string,
    sortText = this.#createSortText(name)
  ): CompletionEntry {
    const entry = this.#createPropertyEntry(name, sortText);
    const insertText = entry.name.replace('{}', '{${1}}');
    return { ...entry, insertText, isSnippet: true };
  }

  #createPropertyEntry(name: string, sortText = this.#createSortText(name)): CompletionEntry {
    const kind = ts.ScriptElementKind.memberVariableElement;
    const kindModifiers = ts.ScriptElementKindModifier.optionalModifier;
    const isSelector = name.slice(-1) === '_';
    const filterText = isSelector ? name.slice(0, -1) : name;
    const insertText = this.#ctx.insertFormatter(name, { type: 'property' });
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

/* ---------------------------------------------------------------------------------------------- */

export { TokenamiCompletions };
