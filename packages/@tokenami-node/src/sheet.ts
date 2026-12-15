import * as Tokenami from '@tokenami/config';
import { stringify } from '@stitches/stringify';
import { type TokenamiProperties } from './declarations';
import { type ComposeBlocks, type UsedTokens } from './core';
import * as utils from './utils';
import { propsSelector } from './props-selector';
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
  hybrid?: boolean;
};

function createSheet(params: CreateSheetParams): string {
  if (!params.tokens.properties.length) return '';

  const sheet = new Sheet(params.tokens.values, params.config);
  const propertyConfigsByCSSProperty = getPropertyConfigs(params.tokens.properties, params.config);

  for (const cssProperty of propertyConfigsByCSSProperty.keys()) {
    if (isGridProperty(cssProperty, params.config)) {
      const baseProperty = Tokenami.parsedTokenProperty(cssProperty);
      sheet.gridProperties.add(Tokenami.calcProperty(baseProperty));
    }
  }

  const composeBlocks = parseComposeBlocks(params.tokens.composeBlocks, params.config);
  if (params.tokens.propertySets) {
    return createPropsSheet(
      sheet,
      propertyConfigsByCSSProperty,
      params.tokens.propertySets,
      composeBlocks,
      params.hybrid
    );
  }

  for (const [cssProperty, propertyConfigs] of propertyConfigsByCSSProperty) {
    const isInheritable = Tokenami.inheritedProperties.has(cssProperty);
    const elementConfigs = propertyConfigs.filter((c) => {
      const selectorConfig = getSelectorFromConfig(c.selector, params.config);
      return !selectorConfig.some(isPseudoElementSelector);
    });

    for (const prop of propertyConfigs) {
      const baseProperty = prop.isCustom ? CUSTOM_PROP_PREFIX + cssProperty : cssProperty;
      const selectorConfig = getSelectorFromConfig(prop.selector, params.config);
      const parsedSelectors = getPropertySelectors(composeBlocks, prop, selectorConfig);
      const configs = selectorConfig.some(isPseudoElementSelector)
        ? propertyConfigs.filter((c) => c.selector === prop.selector)
        : elementConfigs;

      sheet.addThemeTokenSelectors(parsedSelectors.elements);

      if (!isInheritable && !selectorConfig.some(isChildSelector)) {
        sheet.addReset(prop.tokenProperty);
      }

      if (prop.variant) {
        const responsiveConfig = getResponsiveSelectorFromConfig(prop.responsive, params.config);
        const hashedProperty = hashVariantProperty(prop.variant, cssProperty);
        const toggleProperty = Tokenami.parsedTokenProperty(prop.variant);
        const variantValue = createVariantValue(cssProperty, prop, configs);
        const variantToggleValue = createVariantToggleValue(toggleProperty, prop.tokenProperty);

        sheet.addReset(toggleProperty);
        sheet.addReset(hashedProperty);

        for (const selector of parsedSelectors.all) {
          sheet.addToggleFlagDeclaration(responsiveConfig, selector, toggleProperty);
        }

        for (const selector of parsedSelectors.elements) {
          const pseudoOwnerSelector = removePseudoElementSelector(selector);
          const baseSelector = prop.isCustom ? pseudoOwnerSelector : selector;
          sheet.addDeclaration(prop.layer, baseSelector, baseProperty, variantValue);
          sheet.addDeclaration(prop.layer, pseudoOwnerSelector, hashedProperty, variantToggleValue);
        }
      } else {
        const propertyValue = createBasePropertyValue(prop.tokenProperty, 'revert-layer');

        for (const selector of parsedSelectors.elements) {
          sheet.addDeclaration(prop.layer, selector, baseProperty, propertyValue);
        }
      }
    }
  }

  const composeEntries = Object.entries(composeBlocks);
  for (const [selector, tokenamiProperties] of composeEntries) {
    const propertyEntries = Object.entries(tokenamiProperties);
    for (let [key, value] of propertyEntries) {
      sheet.addDeclaration(LAYERS.COMPONENTS, selector, key, value);
    }
  }

  return sheet.toString();
}

function createPropsSheet(
  sheet: Sheet,
  configs: Map<string, PropertyConfig[]>,
  propertySets: string[][],
  composeBlocks: ComposeBlocks,
  hybrid = false
) {
  const config = sheet.config;
  const rules: string[] = [];
  const properties = new Map<string, { name: string; prop: PropertyConfig; priority: number }>();
  const signatures = new Map<string, string>();
  const activations = new Map<string, string[]>();

  function addSelector(property: string, selector: string) {
    const targets = activations.get(property) ?? [];
    targets.push(selector);
    activations.set(property, targets);
  }

  function activate(names: string[]) {
    const signature = Tokenami.propertySetKey(names);
    const id = Tokenami.propertySetClass(signature);
    const previous = signatures.get(id);
    if (previous === signature) return;
    if (previous !== undefined) {
      throw new Error(`Conflicting class hash ${id} for "${previous}" and "${signature}"`);
    }
    signatures.set(id, signature);
    if (composeBlocks[`.${id}`]) throw new Error(`Conflicting component class ${id}`);
    for (const property of names) addSelector(property, `.${id}`);
  }

  for (const [name, group] of configs) {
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

  // Each argument has its own static keys, including standalone overrides.
  const inherited = new Set<string>();
  for (const keys of propertySets) {
    const expanded = new Set<string>();
    for (const key of keys) {
      const property = key as Tokenami.TokenProperty;
      const { alias } = Tokenami.getTokenPropertySplit(property);
      for (const name of Tokenami.getCSSPropertiesForAlias(alias, config.aliases)) {
        const key = Tokenami.parseProperty(Tokenami.createLonghandProperty(property, name));
        if (hybrid && Tokenami.inheritedProperties.has(name)) inherited.add(key);
        else expanded.add(key);
      }
    }
    if (expanded.size) activate([...expanded]);
  }

  for (const key of inherited) addSelector(key, DEFAULT_SELECTOR);
  // Extracted defaults must work on elements with no inline style attribute.
  for (const [selector, styles] of Object.entries(composeBlocks)) {
    for (const key of Object.keys(styles)) addSelector(key, selector);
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
    const targets = activations.get(key);
    if (!targets) continue;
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
      let rule = `${property}: var(${key}, revert-layer);`;
      for (const selector of group.reverse()) {
        rule = `${propsSelector(selector, targets)} { ${rule} }`;
      }
      declarations.push(rule);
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
  return sheet.propsSheet(rules, composeBlocks);
}

/* -------------------------------------------------------------------------------------------------
 * Sheet
 * -----------------------------------------------------------------------------------------------*/

const CUSTOM_PROP_REGEX = /\(--[^-][\w-]+/g;

class Sheet {
  config: Tokenami.Config;
  tokenValues: Tokenami.TokenValue[];
  themeTokenSelectors: string[] = [];
  reset = new Set<string>();
  gridProperties = new Set<Tokenami.TokenProperty>();
  toggles: Record<string, Set<string>> = {};
  layers: Record<string, Record<string, Set<string>>> = {};

  constructor(tokenValues: Tokenami.TokenValue[], config: Tokenami.Config) {
    this.tokenValues = tokenValues;
    this.config = config;
  }

  addReset(property: string) {
    this.reset.add(`${property}: initial;`);
  }

  addThemeTokenSelectors(baseSelectors: string[]) {
    this.themeTokenSelectors.push(...baseSelectors.map(removePseudoElementSelector));
  }

  addDeclaration(layer: string, selector: string, property: string, value: string | number) {
    const declaration = `${property}: ${value}`;
    this.layers[layer] ??= {};
    this.layers[layer]![declaration] ??= new Set<string>();
    this.layers[layer]![declaration]!.add(selector);
  }

  addToggleFlagDeclaration(
    responsiveConfig: string | undefined,
    selector: string[],
    toggleProperty: string
  ) {
    let toggle = `${toggleProperty}: ;`;
    const toggleKey = responsiveConfig || selector.join();
    const responsiveSelectors = [responsiveConfig, ...selector].reverse();

    for (const selector of responsiveSelectors) {
      if (!selector) continue;
      const elemSelector = removePseudoElementSelector(selector);
      toggle = `${elemSelector} { ${toggle} }`;
    }

    this.toggles[toggleKey] ??= new Set<string>();
    this.toggles[toggleKey]!.add(toggle);
  }

  #generateGlobalStyles() {
    if (!this.config.globalStyles) return '';
    return `@layer global { ${stringify(this.config.globalStyles)} }`;
  }

  #generateTokenamiResets() {
    const themeTokenSelectors = utils.unique(this.themeTokenSelectors);
    return `
      @layer tkb {
        ${this.#generateKeyframeRules()}
        ${this.#generateThemeTokens(themeTokenSelectors)}
        ${this.reset.size ? `* { ${Array.from(this.reset).join(' ')} }` : ''}
        ${Object.values(this.toggles)
          .flatMap((set) => Array.from(set))
          .join(' ')}
      }
    `;
  }

  #generatePlaceholderLayers(prefix: string) {
    const regex = new RegExp(`^(${prefix}\\d+)$`);
    const layers = Object.keys(this.layers).flatMap((layer) => {
      if (prefix === LAYERS.COMPONENTS && layer === LAYERS.COMPONENTS) return [layer];
      return layer.match(regex) ? [layer] : [];
    });

    if (layers.length === 0) return '';
    return `@layer ${layers.sort((a, b) => a.localeCompare(b)).join(', ')};`;
  }

  #generateLayerStyles() {
    const entries = Object.entries(this.layers);
    const groupedBySelectors = new Map<string, string>();

    for (const [layer, styles] of entries) {
      for (const [declaration, selectors] of Object.entries(styles)) {
        // separate pseudo elements from other selectors
        const { pseudoElements, otherSelectors } = this.#separateSelectors(selectors);

        // group other selectors (comma-separated) and add their styles
        if (otherSelectors.length > 0) {
          const groupedSelector = otherSelectors.sort().join(',');
          const existingStyles = groupedBySelectors.get(groupedSelector) || '';
          const newStyles = this.#createLayerStyles(layer, groupedSelector, declaration);
          groupedBySelectors.set(groupedSelector, existingStyles + ' ' + newStyles);
        }

        // add pseudo element styles individually (NOT grouped) to avoid breaking
        // ungroupable selectors like ::selection
        for (const pseudoElement of pseudoElements) {
          const existingStyles = groupedBySelectors.get(pseudoElement) || '';
          const newStyles = this.#createLayerStyles(layer, pseudoElement, declaration);
          groupedBySelectors.set(pseudoElement, existingStyles + ' ' + newStyles);
        }
      }
    }

    return Array.from(groupedBySelectors.values()).join(' ');
  }

  #createLayerStyles(layer: string, selector: string, declaration: string) {
    return `@layer ${layer} { ${selector} { ${declaration} } }`;
  }

  #separateSelectors(selectors: Set<string>) {
    const pseudoElements: string[] = [];
    const otherSelectors: string[] = [];

    for (const selector of selectors) {
      if (isPseudoElementSelector(selector)) {
        pseudoElements.push(selector);
      } else {
        otherSelectors.push(selector);
      }
    }

    return { pseudoElements, otherSelectors };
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

  propsSheet(rules: string[], composeBlocks: ComposeBlocks) {
    this.addThemeTokenSelectors([DEFAULT_SELECTOR, ...Object.keys(composeBlocks)]);
    const components = Object.entries(composeBlocks).map(([selector, styles]) => {
      const declarations = Object.entries(styles).map(([key, value]) => `${key}: ${value};`);
      return `${selector} { ${declarations.join(' ')} }`;
    });
    return `
      ${this.#generateGlobalStyles()}
      ${this.#generateTokenamiResets()}
      @layer tk { ${rules.join(' ')} }
      ${components.length ? `@layer ${LAYERS.COMPONENTS} { ${components.join(' ')} }` : ''}
    `;
  }

  toString() {
    return `
      ${this.#generateGlobalStyles()}
      ${this.#generateTokenamiResets()}
      ${this.#generatePlaceholderLayers(LAYERS.BASE)}
      ${this.#generatePlaceholderLayers(LAYERS.LOGICAL)}
      ${this.#generatePlaceholderLayers(LAYERS.SELECTORS)}
      ${this.#generatePlaceholderLayers(LAYERS.SELECTORS_LOGICAL)}
      ${this.#generatePlaceholderLayers(LAYERS.COMPONENTS)}
      ${this.#generateLayerStyles()}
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
      const shouldUseBaseProperty = parts.variants.length === 0 && isCSSWideKeyword(value);

      for (const cssProperty of propertyConfig.cssProperties) {
        const longProperty = Tokenami.createLonghandProperty(tokenProperty, cssProperty);
        const parsedProperty = Tokenami.parseProperty(longProperty);

        if (shouldUseBaseProperty) {
          styles[cssProperty] = createBasePropertyValue(parsedProperty, value);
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

const CSS_WIDE_KEYWORDS = new Set(['inherit', 'initial', 'unset', 'revert', 'revert-layer']);

function isCSSWideKeyword(value: unknown) {
  return typeof value === 'string' && CSS_WIDE_KEYWORDS.has(value);
}

function isGridProperty(cssProperty: string, config: Tokenami.Config) {
  const customConfig = config.customProperties?.[cssProperty];
  const propertyConfig = config.properties?.[cssProperty];
  return customConfig?.includes('grid') ?? propertyConfig?.includes('grid') ?? false;
}

/* -------------------------------------------------------------------------------------------------
 * getPropertySelectors
 * -----------------------------------------------------------------------------------------------*/

function getPropertySelectors(
  composeBlocks: ComposeBlocks,
  prop: PropertyConfig,
  selectorConfig: string[]
) {
  let selectors: string[] = [];
  const baseSelectors = getBaseSelectors(composeBlocks, prop.tokenProperty);
  const elemSelector = selectorConfig.find(isElementSelector);

  if (elemSelector) {
    const parsedSelectors = getParsedSelectors(prop.selector, [elemSelector], baseSelectors);
    selectors.push(...parsedSelectors.flat());
  } else {
    selectors.push(...baseSelectors);
  }

  const elementSelectors = utils.unique(selectors).map((selector) => {
    return isPseudoElementSelector(selector) ? selector : selector.replace(/:[^ ]+$/, '');
  });

  return {
    all: getParsedSelectors(prop.selector, selectorConfig, baseSelectors),
    elements: elementSelectors,
  };
}

/* -------------------------------------------------------------------------------------------------
 * getBaseSelectors
 * -----------------------------------------------------------------------------------------------*/

function getBaseSelectors(
  composeBlocks: ComposeBlocks,
  property: Tokenami.TokenProperty
): string[] {
  const composeSelectors = Object.entries(composeBlocks).flatMap(([selector, styles]) => {
    return styles[property as keyof TokenamiProperties] !== undefined ? [selector] : [];
  });
  return [DEFAULT_SELECTOR, ...composeSelectors];
}

/* -------------------------------------------------------------------------------------------------
 * createBasePropertyValue
 * -----------------------------------------------------------------------------------------------*/

function createBasePropertyValue(property: string, fallback?: string) {
  return `var(${property}${fallback ? ', ' + fallback : ''})`;
}

/* -------------------------------------------------------------------------------------------------
 * createVariantValue
 * -----------------------------------------------------------------------------------------------*/

function createVariantValue(
  cssProperty: string,
  prop: PropertyConfig,
  propertyConfigs: PropertyConfig[]
) {
  // revert-layer doesn't work for custom properties in Safari so we explicitly set the fallback
  // to the base custom property value for variants
  const customPropertyFallback = `var(${Tokenami.tokenProperty(cssProperty)})`;
  let variantValue = prop.isCustom ? customPropertyFallback : 'revert-layer';
  const seen = new Set<string>();

  for (const propertyConfig of propertyConfigs) {
    if (!propertyConfig.variant) continue;
    if (seen.has(propertyConfig.variant)) continue;

    const hashedProperty = hashVariantProperty(propertyConfig.variant, cssProperty);
    variantValue = `var(${hashedProperty}, ${variantValue})`;
    seen.add(propertyConfig.variant);
  }

  return variantValue;
}

/* -------------------------------------------------------------------------------------------------
 * createVariantToggleValue
 * -----------------------------------------------------------------------------------------------*/

function createVariantToggleValue(toggleProperty: string, tokenProperty: string) {
  const basePropertyValue = createBasePropertyValue(tokenProperty);
  return `var(${toggleProperty}) ${basePropertyValue};`;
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
 * hashVariantProperty
 * -----------------------------------------------------------------------------------------------*/

function hashVariantProperty(variant: string, property: string) {
  return `--_${Tokenami.hash(variant + property)}`;
}

/* -------------------------------------------------------------------------------------------------
 * isElementSelector
 * -----------------------------------------------------------------------------------------------*/

function isElementSelector(selector = '') {
  return isCombinatorSelector(selector) || isPseudoElementSelector(selector) || selector === '&';
}

/* -------------------------------------------------------------------------------------------------
 * isCombinatorSelector
 * -----------------------------------------------------------------------------------------------*/

function isCombinatorSelector(selector = '') {
  const ampersandIndex = selector.indexOf('&');
  return isChildSelector(selector) || (ampersandIndex > 1 && selector[ampersandIndex - 1] === ' ');
}

/* -------------------------------------------------------------------------------------------------
 * isPseudoElementSelector
 * -----------------------------------------------------------------------------------------------*/

function isPseudoElementSelector(selector = '') {
  return /::/.test(selector);
}

/* -------------------------------------------------------------------------------------------------
 * removePseudoElementSelector
 * -----------------------------------------------------------------------------------------------*/

function removePseudoElementSelector(selector = '') {
  return selector.replace(/::[a-z-]+$/, '');
}

/* -------------------------------------------------------------------------------------------------
 * isChildSelector
 * -----------------------------------------------------------------------------------------------*/

function isChildSelector(selector = '') {
  const ampersandIndex = selector.indexOf('&');
  return (
    ampersandIndex !== -1 &&
    selector.length > ampersandIndex + 2 &&
    selector[ampersandIndex + 1] === ' '
  );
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
 * getParsedSelectors
 * -----------------------------------------------------------------------------------------------*/

/**
 * revert-layer disabled for these pseudo-selectors because it doesn't work.
 * see `::selection` example: https://codepen.io/jjenzz/pen/LYvOydB
 *
 * we use a substring selector for now to ensure selection styles aren't inadvertently
 * removed. we can maybe use container style queries to improve this when support improves
 * https://codepen.io/jjenzz/pen/BaEmRpg
 */
const disableRevertSelectors = ['&::selection', '&::-webkit-scrollbar'];

function getParsedSelectors(
  propertySelector: PropertyConfig['selector'],
  selectorConfig: string[],
  elementSelectors: string[]
): string[][] {
  const selectors = [];
  const selectorString = selectorConfig.toString();

  if (selectorString.indexOf('&') === -1) {
    throw new Error(`Selector '${propertySelector}' must include '&'`);
  }

  const isRevertDisabled = disableRevertSelectors.some((s) => selectorString.includes(s));

  for (const elementSelector of elementSelectors) {
    // revert-layer for ::selection doesn't work: https://codepen.io/jjenzz/pen/LYvOydB
    // we use a substring selector for now to ensure selection styles aren't inadvertently
    // removed. we can use container style queries to improve this when support improves
    // https://codepen.io/jjenzz/pen/BaEmRpg
    const isRevertDisabledSelector = isRevertDisabled && elementSelector === DEFAULT_SELECTOR;
    const tkSelector = isRevertDisabledSelector
      ? `[style*="${propertySelector}_"]`
      : elementSelector;
    const selectorConfigs = expandSelectorConfigs(selectorConfig);

    for (const selectorConfig of selectorConfigs) {
      const selector = selectorConfig.map((selector) => selector.replace(/&/g, tkSelector));
      selectors.push(selector);
    }
  }

  return selectors;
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
