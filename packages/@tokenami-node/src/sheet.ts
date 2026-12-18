import * as Tokenami from '@tokenami/config';
import { stringify } from '@stitches/stringify';
import { type TokenamiProperties } from './declarations';
import { type ComposeBlocks, type UsedTokens } from './core';
import * as utils from './utils';
import { propsSelector, targetsAnotherElement } from './props-selector';
import * as Supports from './supports';

const DEFAULT_SELECTOR = '[style]';
const CUSTOM_PROP_PREFIX = '--_';

const LAYERS = {
  BASE: 'tk',
  LOGICAL: 'tkl',
  SELECTORS: 'tks',
  SELECTORS_LOGICAL: 'tksl',
  COMPONENTS: 'tkc',
};

type PropertyConfig = ReturnType<typeof Tokenami.getTokenPropertyParts> & {
  order: number;
  tokenProperty: Tokenami.TokenProperty;
  layer: string;
  isCustom: boolean;
};

type CreateSheetParams = {
  config: Tokenami.Config;
  tokens: UsedTokens;
};

function createSheet(params: CreateSheetParams): string {
  if (!params.tokens.properties.length) return '';

  const { config } = params;
  const sheet = new Sheet(params.tokens.values, params.config);
  const propertyConfigsByCSSProperty = getPropertyConfigs(params.tokens.properties, params.config);

  for (const cssProperty of propertyConfigsByCSSProperty.keys()) {
    if (isGridProperty(cssProperty, params.config)) {
      const baseProperty = Tokenami.parsedTokenProperty(cssProperty);
      sheet.gridProperties.add(Tokenami.calcProperty(baseProperty));
    }
  }

  const composeBlocks = parseComposeBlocks(params.tokens.composeBlocks, params.config);
  const rules: string[] = [];
  const properties = new Map<string, { name: string; prop: PropertyConfig; priority: number }>();
  const utilityKeys = new Map<string, Set<string>>();
  const activations = new Map<string, string[]>();

  function selectorsFor(key: string) {
    let targets = activations.get(key);
    if (!targets) {
      targets = [];
      activations.set(key, targets);
    }
    return targets;
  }

  for (const [name, group] of propertyConfigsByCSSProperty) {
    // The existing cascade uses the first occurrence of each distinct
    // responsive variant to break ties between rules of equal rank.
    let priority = 0;
    let order: number | undefined;
    for (const prop of group) {
      if (properties.has(prop.tokenProperty)) continue;
      if (order !== prop.order) priority = 0;
      order = prop.order;
      properties.set(prop.tokenProperty, { name, prop, priority: priority++ });
    }
  }

  function activate(key: string, id: string) {
    const keys = utilityKeys.get(id);
    if (keys) keys.add(key);
    else utilityKeys.set(id, new Set([key]));
  }

  for (const property of params.tokens.utilities) {
    if (typeof property !== 'string') {
      activate(Tokenami.parseProperty(property.key), property.id);
      continue;
    }
    const { alias } = Tokenami.getTokenPropertySplit(property);
    for (const name of Tokenami.getCSSPropertiesForAlias(alias, config.aliases)) {
      const key = Tokenami.parseProperty(Tokenami.createLonghandProperty(property, name));
      if (!properties.has(key)) continue;
      // Only activate a declaration when this element supplies its value.
      // Inherited custom properties would reapply an ancestor's responsive rules.
      activate(key, Tokenami.propertyClass(key));
    }
  }

  const componentKeys = new Set<string>();
  const nativeDefaults = new Map<string, string[]>();
  // Extracted defaults must work on elements with no inline style attribute.
  for (const [selector, styles] of Object.entries(composeBlocks)) {
    for (const key of Object.keys(styles)) {
      if (key.startsWith('--') && !(key.slice(2) in styles)) {
        componentKeys.add(key);
        selectorsFor(key).push(selector);
      } else if (!key.startsWith('--')) {
        // Native keywords must also beat any less specific shorthand.
        // Keep the original pair in tkc for consumers of published sheets.
        const property = '--' + key;
        const rules = nativeDefaults.get(property) ?? [];
        rules.push(`${selector} { ${key}: ${styles[key]}; }`);
        nativeDefaults.set(property, rules);
        activate(property, Tokenami.propertyClass(property));
      }
    }
  }

  // Reset only the colliding inputs on this class. A descendant needs its
  // source variable to inherit through elements that may share the same ID.
  const shared = new Set<string>();
  for (const [id, keys] of utilityKeys) {
    const resets: string[] = [];
    for (const key of keys) {
      let target = '.' + id;
      if (keys.size > 1) {
        const selector = properties.get(key)?.prop.selector;
        const conditions = getSelectorFromConfig(selector, config);
        if (
          conditions.some((condition) => parseSelectorList(condition).some(targetsAnotherElement))
        ) {
          target += `:where([style*=${JSON.stringify(key + ':')}])`;
        } else {
          shared.add(key);
          resets.push(`${key}: initial;`);
        }
      }
      selectorsFor(key).unshift(target);
    }
    if (resets.length) sheet.resets.push(`.${id} { ${resets.join(' ')} }`);
  }

  const entries = [...properties.values()].sort(
    (a, b) =>
      a.prop.order - b.prop.order ||
      a.prop.layer.localeCompare(b.prop.layer, 'en', { numeric: true }) ||
      a.priority - b.priority
  );
  // A missing variable rolls back just this condition and shorthand depth.
  const layers = new Map<string, Map<string, string[]>>();
  for (const { name, prop, priority } of entries) {
    const key = prop.tokenProperty;
    const active = activations.get(key);
    if (!active) continue;
    // WebKit can lose physical padding when two nested logical properties
    // both roll back through var(). An explicit rollback in the same layer
    // bypasses that path only when a composed shorthand has been masked.
    let reset: string | undefined;
    if (
      /-(block|inline)$/.test(name) &&
      Tokenami.mapShorthandToLonghands.has(name as any) &&
      componentKeys.has(key)
    ) {
      reset = Tokenami.resetClass(key);
    }
    const scope = [prop.order, prop.layer, priority].join('/');
    const layer = layers.get(scope) ?? new Map<string, string[]>();
    layers.set(scope, layer);
    const property = prop.isCustom ? CUSTOM_PROP_PREFIX + name : name;
    const media = getResponsiveSelectorFromConfig(prop.responsive, config);
    const selectors = getSelectorFromConfig(prop.selector, config);
    for (const group of expandSelectorConfigs(selectors)) {
      // Share the outer query within this layer without moving any rule
      // across a cascade boundary.
      const query = media || (group[0]?.startsWith('@') && group.shift()) || '';
      const declarations = layer.get(query) ?? [];
      const defaults = nativeDefaults.get(key);
      if (defaults) {
        // A missing colliding value rolls back to the native keyword.
        if (shared.has(key)) declarations.push(`@layer keywords { ${defaults.join(' ')} }`);
        else declarations.push(...defaults);
      }
      group.reverse();
      const emit = (targets: string[], value: string) => {
        let rule = `${property}: ${value};`;
        for (const selector of group) {
          // Theme values resolve on the originating element before inheritance.
          const target = propsSelector(selector, targets);
          rule = `${prop.isCustom ? removePseudoElementSelector(target) : target} { ${rule} }`;
        }
        declarations.push(rule);
      };
      emit(active, `var(${key}, revert-layer)`);
      if (reset) emit(['.' + reset], 'revert-layer');
      layer.set(query, declarations);
    }
  }
  for (const layer of layers.values()) {
    const blocks = Array.from(layer, ([query, declarations]) => {
      const body = declarations.join(' ');
      return query ? `${query} { ${body} }` : body;
    });
    // Minifiers can merge adjacent anonymous layers. A unique name keeps
    // revert-layer on a missing longhand from skipping its shorthand.
    rules.push(`@layer l${rules.length} { ${blocks.join(' ')} }`);
  }
  return sheet.render(rules, composeBlocks);
}

/* -------------------------------------------------------------------------------------------------
 * Sheet
 * -----------------------------------------------------------------------------------------------*/

const CUSTOM_PROP_REGEX = /\(--[^-][\w-]+/g;

class Sheet {
  config: Tokenami.Config;
  tokenValues: Tokenami.TokenValue[];
  themeTokenSelectors: string[] = [];
  resets: string[] = [];
  gridProperties = new Set<Tokenami.TokenProperty>();

  constructor(tokenValues: Tokenami.TokenValue[], config: Tokenami.Config) {
    this.tokenValues = tokenValues;
    this.config = config;
  }

  addThemeTokenSelectors(baseSelectors: string[]) {
    this.themeTokenSelectors.push(...baseSelectors.map(removePseudoElementSelector));
  }

  #generateGlobalStyles() {
    if (!this.config.globalStyles) return '';
    return `@layer global { ${stringify(this.config.globalStyles)} }`;
  }

  #generateTokenamiResets() {
    const themeTokenSelectors = utils.unique(this.themeTokenSelectors);
    return `
      @layer tkb {
        ${this.resets.join('')}
        ${this.#generateKeyframeRules()}
        ${this.#generateThemeTokens(themeTokenSelectors)}
      }
    `;
  }

  #generateKeyframeRules() {
    const themeValues = this.tokenValues.flatMap((tokenValue) => {
      return Object.values(utils.getThemeValuesByThemeMode(tokenValue, this.config.theme));
    });

    const rules = Object.entries(this.config.keyframes || {}).flatMap(([name, styles]) => {
      const nameRegex = new RegExp(`\\b${name}\\b`);
      const isUsingKeyframeName = themeValues.some((value) => nameRegex.test(value));
      if (!isUsingKeyframeName) return [];
      return [[`@keyframes ${name} { ${stringify(styles)} }`]];
    });

    return rules.join(' ');
  }

  #generateThemeTokens(styleSelector: string | string[]) {
    if (styleSelector.length === 0) return '';
    const theme = utils.getThemeFromConfig(this.config.theme);
    const rootSelector = this.config.themeSelector('root');
    const gridStyles = this.#getGridStyles();
    const rootStyles = this.#getThemeStyles(styleSelector, rootSelector, theme.root);
    const themeToModes: Record<string, string[]> = {};
    const modeEntries = Object.entries(theme.modes || {});

    // working around this for now https://github.com/parcel-bundler/lightningcss/issues/841
    for (const [mode, theme] of modeEntries) {
      const themeKey = JSON.stringify(theme);
      if (themeKey in themeToModes) themeToModes[themeKey]!.push(mode);
      else themeToModes[themeKey] = [mode];
    }

    const modeStyles = Object.entries(themeToModes).map(([theme, modes]) => {
      const selector = modes.map(this.config.themeSelector).join(', ');
      return this.#getThemeStyles(styleSelector, selector, JSON.parse(theme));
    });

    const themeTokens = [gridStyles, rootStyles, modeStyles.join(' ')];
    return themeTokens.join(' ');
  }

  #getGridStyles() {
    const rootSelector = this.config.themeSelector('root');
    const gridProperty = Tokenami.gridProperty();
    const declarations = Array.from(
      this.gridProperties,
      (property) => `${property}: var(${gridProperty});`
    );
    if (this.config.grid) declarations.unshift(`${gridProperty}: ${this.config.grid};`);
    return declarations.length ? `${rootSelector} { ${declarations.join(' ')} }` : '';
  }

  #getThemeStyles(
    styleSelector: string | string[],
    selector: string | string[],
    theme: Tokenami.Theme
  ) {
    const themeValues = utils.getThemeValuesByTokenValues(this.tokenValues, theme);
    const customPropertyThemeValues = this.#getCustomPropertyThemeValues(themeValues);
    const customPropertyThemeKeys = Object.keys(customPropertyThemeValues);
    const selectors = [selector].flat();
    const elementSelector = selectors.at(-1)!;
    const parentSelectors = selectors.slice(0, -1);
    const elementThemeStyles = customPropertyThemeKeys.length
      ? this.#getScopedThemeStyles(styleSelector, elementSelector, customPropertyThemeValues)
      : '';

    for (const customKey of customPropertyThemeKeys) {
      delete themeValues[customKey];
    }

    const themeStyles = selectors.reduceRight(
      (declaration, selector) => `${selector} { ${declaration} }`,
      stringify(themeValues)
    );

    const customPropertyThemeStyles = parentSelectors.reduceRight(
      (declaration, selector) => `${selector} { ${declaration} }`,
      elementThemeStyles
    );

    return themeStyles + ' ' + customPropertyThemeStyles;
  }

  #getCustomPropertyThemeValues(themeValues: { [key: string]: string }) {
    const entries = Object.entries(themeValues).flatMap(([key, value]) => {
      const valueWithCustomPrefixes = this.#getPrefixedCustomPropertyValues(value);
      return valueWithCustomPrefixes ? [[key, valueWithCustomPrefixes] as const] : [];
    });
    return Object.fromEntries(entries);
  }

  #getPrefixedCustomPropertyValues(themeValue: string) {
    const variables = themeValue.match(CUSTOM_PROP_REGEX);
    if (!variables) return null;

    return themeValue.replace(CUSTOM_PROP_REGEX, (m) => {
      const match = m.replace('(', '');
      const tokenProperty = Tokenami.TokenProperty.safeParse(match);
      if (!tokenProperty.success) return m;

      const parts = Tokenami.getTokenPropertySplit(tokenProperty.output);
      const isCustom = Boolean(this.config.customProperties?.[parts.alias]);
      if (!isCustom) return m;

      const tokenPrefix = Tokenami.tokenProperty('');
      const customPrefixTokenValue = tokenProperty.output.replace(tokenPrefix, CUSTOM_PROP_PREFIX);
      return '(' + customPrefixTokenValue;
    });
  }

  #getScopedThemeStyles(
    styleSelector: string | string[],
    selector: string,
    themeValues: Record<string, string>
  ) {
    const styleSelectors = [styleSelector].flat().join(', ');
    const themeStyles = selector.split(',').map((selector) => {
      selector = selector.trim();
      return `${selector}, ${selector} :where(${styleSelectors}) { ${stringify(themeValues)} }`;
    });
    return themeStyles.join(' ');
  }

  render(rules: string[], composeBlocks: ComposeBlocks) {
    this.addThemeTokenSelectors([DEFAULT_SELECTOR, ...Object.keys(composeBlocks)]);
    const selectors = new Map<string, string[]>();
    for (const [selector, styles] of Object.entries(composeBlocks)) {
      for (const [key, value] of Object.entries(styles)) {
        // Keep native keywords paired with their local reset when importing a sheet.
        if (key.startsWith('--') && key.slice(2) in styles) continue;
        const reset = key.startsWith('--') ? '' : ` --${key}: initial;`;
        const declaration = `${key}: ${value};${reset}`;
        const targets = selectors.get(declaration);
        if (targets) targets.push(selector);
        else selectors.set(declaration, [selector]);
      }
    }
    const components = new Map<string, string[]>();
    for (const [declaration, targets] of selectors) {
      const selector = targets.join(',');
      const declarations = components.get(selector);
      if (declarations) declarations.push(declaration);
      else components.set(selector, [declaration]);
    }
    const blocks = Array.from(
      components,
      ([selector, declarations]) => `${selector} { ${declarations.join(' ')} }`
    );
    return `
      ${this.#generateGlobalStyles()}
      ${this.#generateTokenamiResets()}
      ${blocks.length ? `@layer ${LAYERS.COMPONENTS} { ${blocks.join(' ')} }` : ''}
      @layer tk { ${rules.join(' ')} }
    `;
  }
}

/* -------------------------------------------------------------------------------------------------
 * parseComposeBlocks
 * -----------------------------------------------------------------------------------------------*/

function parseComposeBlocks(composeBlocks: ComposeBlocks, config: Tokenami.Config) {
  let parsedComposeBlocks: ComposeBlocks = {};
  const entries = Object.entries(composeBlocks);

  for (const [selector, tokenamiProperties] of entries) {
    const entries = Object.entries(tokenamiProperties);
    const aliasProperties = Tokenami.iterateAliasProperties(entries, config);
    let styles: Record<string, string> = {};

    for (let [key, value, propertyConfig] of aliasProperties) {
      const tokenProperty = key as Tokenami.TokenProperty;
      const parts = Tokenami.getTokenPropertySplit(tokenProperty);
      const shouldUseBaseProperty = parts.variants.length === 0 && Tokenami.isCSSWideKeyword(value);

      for (const cssProperty of propertyConfig.cssProperties) {
        const longProperty = Tokenami.createLonghandProperty(tokenProperty, cssProperty);
        const parsedProperty = Tokenami.parseProperty(longProperty);

        if (shouldUseBaseProperty) {
          // WebKit fails to update inherited values on hover when the keyword
          // is hidden inside a var() fallback. The utility layer overrides this default.
          styles[cssProperty] = String(value);
          // A parent's inline variable must not shadow the native keyword.
          styles[parsedProperty] = 'initial';
        } else {
          const baseProperty = Tokenami.parsedTokenProperty(cssProperty);
          styles[parsedProperty as keyof TokenamiProperties] = Tokenami.parseValue(
            value,
            baseProperty
          );
        }
      }
    }

    parsedComposeBlocks[selector as any] = styles;
  }

  return parsedComposeBlocks;
}

function isGridProperty(cssProperty: string, config: Tokenami.Config) {
  const customConfig = config.customProperties?.[cssProperty];
  const propertyConfig = config.properties?.[cssProperty];
  return customConfig?.includes('grid') ?? propertyConfig?.includes('grid') ?? false;
}

/* -------------------------------------------------------------------------------------------------
 * getPropertyConfigs
 * -----------------------------------------------------------------------------------------------*/

function getPropertyConfigs(
  tokenProperties: Tokenami.TokenProperty[],
  config: Tokenami.Config
): Map<string, PropertyConfig[]> {
  let propertyConfigs: Map<string, PropertyConfig[]> = new Map();

  for (const property of tokenProperties) {
    const parts = Tokenami.getTokenPropertyParts(property, config);
    if (!parts) continue;

    const properties = Tokenami.getCSSPropertiesForAlias(parts.alias, config.aliases);
    const responsiveOrder = parts.responsive ? 1 : 0;
    const selectorOrder = parts.selector ? 2 : 0;
    const selectorRank = getSelectorRank(parts.selector, config);
    const order = responsiveOrder + selectorOrder + selectorRank;

    for (const cssProperty of properties) {
      const layerIndex = getPropertyLayerIndex(cssProperty, config);
      if (layerIndex === -1) continue;

      const longhandProperty = Tokenami.createLonghandProperty(property, cssProperty);
      const tokenProperty = Tokenami.parseProperty(longhandProperty);
      const currentConfigs = propertyConfigs.get(cssProperty as any) || [];
      const customConfig = config.customProperties?.[cssProperty];
      const isLogical = Supports.supportedLogicalProperties.has(cssProperty as any);
      const isCustom = Boolean(customConfig);
      const layer = parts.variant
        ? `${isLogical ? LAYERS.SELECTORS_LOGICAL : LAYERS.SELECTORS}${layerIndex}`
        : `${isLogical ? LAYERS.LOGICAL : LAYERS.BASE}${layerIndex}`;

      const nextConfig = { ...parts, tokenProperty, order, layer, isCustom };
      const sortedConfigs = [...currentConfigs, nextConfig].sort((a, b) => a.order - b.order);

      propertyConfigs.set(cssProperty, sortedConfigs);
    }
  }

  return propertyConfigs;
}

/* -------------------------------------------------------------------------------------------------
 * getSelectorRank
 * -----------------------------------------------------------------------------------------------*/

function getSelectorRank(selector: string | undefined, config: Tokenami.Config): number {
  const arbitrarySelector = Tokenami.getArbitrarySelector(selector);
  if (arbitrarySelector) return getArbitrarySelectorRank(arbitrarySelector);
  if (!selector) return 0;

  const selectorIndex = Object.keys(config.selectors || {}).indexOf(selector);
  return selectorIndex === -1 ? 0 : (selectorIndex + 1) / 1000;
}

/* -------------------------------------------------------------------------------------------------
 * getArbitrarySelectorRank
 * -----------------------------------------------------------------------------------------------*/

function getArbitrarySelectorRank(selector: string): number {
  const hash = Tokenami.hash(selector);
  const value = parseInt(hash, 36);
  return value / 36 ** hash.length / 1000;
}

/* -------------------------------------------------------------------------------------------------
 * getPropertyLayerIndex
 * -----------------------------------------------------------------------------------------------*/

const SHORTHAND_TO_LONGHAND_ENTRIES = Array.from(Tokenami.mapShorthandToLonghands.entries());

function getPropertyLayerIndex(cssProperty: string, config: Tokenami.Config): number {
  const validProperties = utils.getValidProperties(config);
  const isSupported = validProperties.has(cssProperty as any);
  const initialDepth = isSupported ? 1 : -1;

  if (cssProperty === 'all') return 0;

  return SHORTHAND_TO_LONGHAND_ENTRIES.reduce((depth, [shorthand, longhands]) => {
    const isLonghand = (longhands as string[]).includes(cssProperty);
    return isLonghand ? depth + getPropertyLayerIndex(shorthand, config) : depth;
  }, initialDepth);
}

/* -------------------------------------------------------------------------------------------------
 * removePseudoElementSelector
 * -----------------------------------------------------------------------------------------------*/

function removePseudoElementSelector(selector = '') {
  return selector.replace(/::[a-z-]+$/, '');
}

/* -------------------------------------------------------------------------------------------------
 * getResponsiveSelectorFromConfig
 * -----------------------------------------------------------------------------------------------*/

function getResponsiveSelectorFromConfig(
  responsiveSelector: PropertyConfig['responsive'],
  tokenamiConfig: Tokenami.Config
) {
  return responsiveSelector && tokenamiConfig.responsive?.[responsiveSelector];
}

/* -------------------------------------------------------------------------------------------------
 * getSelectorFromConfig
 * -----------------------------------------------------------------------------------------------*/

function getSelectorFromConfig(
  propertySelector: PropertyConfig['selector'],
  tokenamiConfig: Tokenami.Config
): string[] {
  const arbitrarySelector = Tokenami.getArbitrarySelector(propertySelector);
  const configSelector = propertySelector && tokenamiConfig.selectors?.[propertySelector];
  const selector = arbitrarySelector?.replace(/_/g, ' ') || configSelector;
  return selector ? (Array.isArray(selector) ? selector : [selector]) : ['&'];
}

/* -------------------------------------------------------------------------------------------------
 * expandSelectorConfigs
 * -----------------------------------------------------------------------------------------------*/

function expandSelectorConfigs(selectorConfig: string[]) {
  const parts = selectorConfig.map(parseSelectorList);
  let results: string[][] = [[]];

  for (const group of parts) {
    const res = [];
    for (const existing of results) {
      for (const value of group) {
        res.push([...existing, value]);
      }
    }
    results = res;
  }

  return results;
}

function parseSelectorList(selector: string) {
  const selectors: string[] = [];
  let currentSelector = '';
  let depth = 0;

  for (const [index, char] of selector.split('').entries()) {
    if (char === '(') depth++;
    if (char === '[') depth++;
    if (char === ')') depth--;
    if (char === ']') depth--;

    const nextChar = selector[index + 1];

    if (!nextChar) {
      currentSelector += char;
      selectors.push(currentSelector.trim());
      currentSelector = '';
    } else if (char === ',' && depth === 0) {
      selectors.push(currentSelector.trim());
      currentSelector = '';
    } else {
      currentSelector += char;
    }
  }

  return selectors;
}

/* ---------------------------------------------------------------------------------------------- */

export { createSheet, LAYERS };
export type { CreateSheetParams };
