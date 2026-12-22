import * as Tokenami from '@tokenami/config';
import { stringify } from '@stitches/stringify';
import { parse, walk } from 'css-tree';
import { type ComposeBlocks, type UsedTokens } from './core';
import * as utils from './utils';
import { propsSelector, targetsAnotherElement } from './props-selector';
import { compareSpecificity, getSpecificity, type Specificity } from './specificity';
import * as Supports from './supports';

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

type Rule = { wrappers: string[]; selectors: string[]; declaration: string };

type Layer = {
  prop: PropertyConfig;
  priority: number;
  condition: string;
  selectorIndex: number;
  specificity: Specificity;
  queries: Map<string, Rule[]>;
};

type CreateSheetParams = {
  config: Tokenami.Config;
  tokens: UsedTokens;
};

function createSheet(params: CreateSheetParams): string {
  const { config } = params;
  const sheet = new Sheet(params.tokens.values, config);
  if (!params.tokens.properties.length && !sheet.globalStyles) return '';

  const published = new Set(params.tokens.publishedUtilities);
  const propertyConfigsByCSSProperty = getPropertyConfigs(
    params.tokens.properties,
    config,
    published
  );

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
  const activations = sheet.activations;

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
    const priorities = new Map<string | undefined, number>();
    for (const prop of group) {
      if (properties.has(prop.tokenProperty)) continue;
      const priority = prop.responsive ? priorities.get(prop.selector) ?? 0 : 0;
      if (prop.responsive) priorities.set(prop.selector, priority + 1);
      properties.set(prop.tokenProperty, { name, prop, priority });
    }
  }

  function activate(key: string) {
    const id = Tokenami.parsedPropertyClass(key);
    const keys = utilityKeys.get(id);
    if (keys) keys.add(key);
    else utilityKeys.set(id, new Set([key]));
  }

  for (const key of published) activate(Tokenami.parseProperty(key));
  for (const property of params.tokens.utilities) {
    const { alias } = Tokenami.getTokenPropertySplit(property);
    for (const name of Tokenami.getCSSPropertiesForAlias(alias, config.aliases)) {
      const key = Tokenami.parseProperty(Tokenami.createLonghandProperty(property, name));
      if (!properties.has(key)) continue;
      // Only activate a declaration when this element supplies its value.
      // Inherited custom properties would reapply an ancestor's responsive rules.
      activate(key);
    }
  }

  const componentKeys = new Set<string>();
  for (const [selector, styles] of Object.entries(composeBlocks)) {
    for (const key of Object.keys(styles)) {
      componentKeys.add(key);
      selectorsFor(key).push(selector);
    }
  }

  // A short ID can activate more than one rule. Reset just the colliding
  // variables on this class so an absent inline value cannot come from a parent.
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
          // For "& > span", the span can carry the same ID for another key.
          // Resetting there cuts off the parent's value. Omitting the reset
          // also styles the next span down. Check the key on the source only,
          // inside :where() so collisions never change selector priority.
          // WebKit can serialize CSSOM names without the escapes used in
          // server markup. Stop at the colon so value whitespace is irrelevant.
          const literal = key.replaceAll('\\', '');
          const names = literal === key ? [key] : [key, literal];
          const guards = names.map((name) => `[style*=${JSON.stringify(name + ':')}]`);
          target += `:where(${guards.join(',')})`;
        } else {
          resets.push(`${key}: initial;`);
        }
      }
      selectorsFor(key).unshift(target);
    }
    if (resets.length) sheet.resets.push(`.${id} { ${resets.join(' ')} }`);
  }

  // A missing variable rolls back just this condition and shorthand depth.
  const layers = new Map<string, Layer>();
  const named = Object.keys(config.selectors ?? {});
  const specificities = new Map<string, Specificity>([['', [0, 0, 0]]]);
  for (const { name, prop, priority } of properties.values()) {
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
      reset = Tokenami.parsedResetClass(key);
    }
    const property = prop.isCustom ? CUSTOM_PROP_PREFIX + name : name;
    const media = getResponsiveSelectorFromConfig(prop.responsive, config);
    const selectors = getSelectorFromConfig(prop.selector, config);
    const arbitrary = prop.selector && Tokenami.hasArbitrarySelector(prop.selector);
    for (const group of expandSelectorConfigs(selectors)) {
      // Each branch of an arbitrary selector list competes on its own specificity.
      const condition = arbitrary ? group[0]! : '';
      const scope = JSON.stringify([prop.order, prop.layer, priority, prop.selector, condition]);
      let layer = layers.get(scope);
      if (!layer) {
        let specificity = specificities.get(condition);
        if (!specificity) {
          specificity = getSpecificity(condition);
          specificities.set(condition, specificity);
        }
        // All arbitrary conditions follow the configured selectors and tie on this
        // index so specificity and selector text determine their relative order.
        const selectorIndex = arbitrary
          ? named.length
          : prop.selector
          ? named.indexOf(prop.selector)
          : -1;
        layer = { prop, priority, condition, selectorIndex, specificity, queries: new Map() };
        layers.set(scope, layer);
      }
      // Share the outer query within this layer without moving any rule
      // across a cascade boundary.
      const query = media || (group[0]?.startsWith('@') && group.shift()) || '';
      const queryRules = layer.queries.get(query) ?? [];
      group.reverse();
      const emit = (targets: string[], value: string) => {
        const [selector = '', ...wrappers] = group.map((condition) => {
          // Theme values resolve on the originating element before inheritance.
          let target = propsSelector(condition, targets);
          if (prop.isCustom && !target.startsWith('@')) {
            target = removePseudoElementSelector(target);
            sheet.addThemeInput(property, target);
          }
          return target;
        });
        const declaration = `${property}: ${value};`;
        const previous = queryRules.at(-1);
        // Lightning CSS 1.29.1 can drop declarations when merging repeated A, B
        // pairs. Only join adjacent rules within this layer and query. A reset
        // between branches must still precede the next branch's declaration.
        if (
          previous?.declaration === declaration &&
          previous.wrappers.length === wrappers.length &&
          wrappers.every((wrapper, i) => wrapper === previous.wrappers[i]) &&
          canShareRule(selector) &&
          canShareRule(previous.selectors[0])
        ) {
          previous.selectors.push(selector);
        } else {
          queryRules.push({ wrappers, selectors: selector ? [selector] : [], declaration });
        }
      };
      emit(active, `var(${key}, revert-layer)`);
      if (reset) emit(['.' + reset], 'revert-layer');
      layer.queries.set(query, queryRules);
    }
  }
  for (const layer of [...layers.values()].sort(compareLayers)) {
    const blocks = Array.from(layer.queries, ([query, queryRules]) => {
      const body = queryRules.map(renderRule).join(' ');
      return query ? `${query} { ${body} }` : body;
    });
    // Minifiers can merge adjacent anonymous layers. A unique name keeps
    // revert-layer on a missing longhand from skipping its shorthand.
    rules.push(`@layer l${rules.length} { ${blocks.join(' ')} }`);
  }
  return sheet.render(rules, composeBlocks);
}

function canShareRule(selector = '') {
  // An unsupported pseudo-element could invalidate the entire selector list.
  return (
    !!selector &&
    !selector.startsWith('@') &&
    !/::(?!(before|after|first-line|first-letter|placeholder|marker)$)/.test(selector)
  );
}

function renderRule({ wrappers, selectors, declaration }: Rule) {
  let rule = selectors.length ? `${selectors.join(',')} { ${declaration} }` : declaration;
  for (const wrapper of wrappers) rule = `${wrapper} { ${rule} }`;
  return rule;
}

/* -------------------------------------------------------------------------------------------------
 * Sheet
 * -----------------------------------------------------------------------------------------------*/

class Sheet {
  config: Tokenami.Config;
  globalStyles: string;
  tokenValues: Tokenami.TokenValue[];
  resets: string[] = [];
  activations = new Map<string, string[]>();
  #themeInputs = new Map<string, Set<string>>();
  gridProperties = new Set<Tokenami.TokenProperty>();

  constructor(tokenValues: Tokenami.TokenValue[], config: Tokenami.Config) {
    this.config = config;
    this.globalStyles = config.globalStyles ? stringify(config.globalStyles) : '';
    this.tokenValues = tokenValues;
    if (!this.globalStyles.includes('var(')) return;

    const values = new Set(tokenValues);
    const styles = parse(this.globalStyles, { parseCustomProperty: true });
    walk(styles, {
      visit: 'Function',
      enter(fn) {
        if (!this.declaration || fn.name !== 'var') return;
        const name = fn.children.first;
        if (name?.type !== 'Identifier') return;
        const reference = Tokenami.TokenValue.safeParse(`var(${name.name})`);
        if (reference.success) values.add(reference.output);
      },
    });
    this.tokenValues = [...values];
  }

  addThemeInput(property: string, selector: string) {
    const targets = this.#themeInputs.get(property) ?? new Set<string>();
    for (const target of parseSelectorList(selector)) targets.add(target);
    this.#themeInputs.set(property, targets);
  }

  #generateTokenamiResets() {
    return `
      @layer tkb {
        ${this.resets.join('')}
        ${this.#generateKeyframeRules()}
        ${this.#generateThemeTokens()}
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

  #generateThemeTokens() {
    const { root, modes } = utils.getThemeFromConfig(this.config.theme);
    // Group identical modes before emitting CSS (lightningcss issue 841).
    const groups = new Map<string, { theme: Tokenami.Theme; selectors: Tokenami.Selector[] }>();
    for (const [mode, theme] of Object.entries(modes)) {
      const key = JSON.stringify(theme);
      const group = groups.get(key) ?? { theme, selectors: [] };
      group.selectors.push(this.config.themeSelector(mode));
      groups.set(key, group);
    }

    const themes = [
      { theme: root, selectors: [this.config.themeSelector('root')] },
      ...groups.values(),
    ];
    const values = utils.getUsedThemeValues(
      this.tokenValues,
      themes.map(({ theme }) => theme)
    );
    const scopes = this.#getThemeScopes(values);
    const styles = [this.#getGridStyles()];
    themes.forEach(({ selectors }, index) => {
      const tokens = values[index]!;
      if (selectors.every((selector) => typeof selector === 'string')) {
        styles.push(this.#getThemeStyles(selectors.join(', '), tokens, scopes));
      } else {
        for (const selector of selectors) {
          styles.push(this.#getThemeStyles(selector, tokens, scopes));
        }
      }
    });
    return styles.join(' ');
  }

  #getThemeScopes(values: Record<string, string>[]) {
    const { customProperties = {}, properties = {} } = this.config;
    const dependents = new Map<string, Set<string>>();
    for (const tokens of values) {
      for (const [key, value] of Object.entries(tokens)) {
        tokens[key] = utils.replaceThemeReferences(value, (variable) => {
          const name = variable.slice(2);
          let input = variable;
          if (Object.hasOwn(customProperties, name)) {
            input = CUSTOM_PROP_PREFIX + name;
          } else if (
            Supports.supportedProperties.has(name as Tokenami.CSSProperty) ||
            Object.hasOwn(properties, name)
          ) {
            // Font tokens can read --font-weight directly from a utility or component.
            // Raw variables like ---focus-ring resolve at the theme boundary.
            for (const selector of this.activations.get(variable) ?? []) {
              this.addThemeInput(input, selector);
            }
          }
          const keys = dependents.get(input) ?? new Set<string>();
          keys.add(key);
          dependents.set(input, keys);
          return input;
        });
      }
    }

    // CSS resolves var() before inheritance. Follow dependencies transitively
    // and use the same targets across modes so a static mode override can
    // replace a dynamic root token there too. The Set also bounds cycles.
    function affected(properties: Iterable<string>) {
      const keys = new Set(properties);
      for (const key of keys) {
        for (const dependent of dependents.get(key) ?? []) keys.add(dependent);
      }
      return keys;
    }

    const scopes = new Map<string, Set<string>>();
    for (const [input, targets] of this.#themeInputs) {
      for (const key of affected([input])) {
        if (key === input) continue;
        const scope = scopes.get(key) ?? new Set<string>();
        for (const target of targets) scope.add(target);
        scopes.set(key, scope);
      }
    }

    // Redeclare inherited expressions when a mode changes their inputs.
    const [root, ...modes] = values;
    for (const tokens of modes) {
      for (const key of affected(Object.keys(tokens))) {
        const inherited = root![key];
        if (inherited !== undefined) tokens[key] ??= inherited;
      }
    }
    return scopes;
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
    selector: Tokenami.Selector,
    values: Record<string, string>,
    scopes: Map<string, Set<string>>
  ) {
    const selectors = [selector].flat();
    const element = selectors.pop()!;
    const groups = new Map<string, Record<string, string>>();
    for (const [key, value] of Object.entries(values)) {
      const targets = scopes.get(key);
      const scope = targets ? [...targets].sort().join(',') : '';
      const group = groups.get(scope) ?? {};
      group[key] = value;
      groups.set(scope, group);
    }
    const rules = Array.from(groups, ([scope, tokens]) => {
      const targets = [element];
      if (scope) {
        for (const part of parseSelectorList(element)) targets.push(`${part} :where(${scope})`);
      }
      return `${targets.join(', ')} { ${stringify(tokens)} }`;
    });
    return selectors.reduceRight((body, parent) => `${parent} { ${body} }`, rules.join(' '));
  }

  render(rules: string[], composeBlocks: ComposeBlocks) {
    const selectors = new Map<string, string[]>();
    for (const [selector, styles] of Object.entries(composeBlocks)) {
      for (const [key, value] of Object.entries(styles)) {
        const declaration = `${key}: ${value};`;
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
    // tkc supplies only custom properties. Keeping it above tk surfaces the
    // defaults in DevTools without reordering the native declarations in tk.
    // Inline variables still override the defaults, including CSS-wide keywords.
    const variables = Array.from(
      components,
      ([selector, declarations]) => `${selector} { ${declarations.join(' ')} }`
    );
    return `
      ${this.globalStyles ? `@layer global { ${this.globalStyles} }` : ''}
      ${this.#generateTokenamiResets()}
      @layer tk { ${rules.join(' ')} }
      ${variables.length ? `@layer ${LAYERS.COMPONENTS} { ${variables.join(' ')} }` : ''}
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
      // Custom variables are literal CSS, including numbers and names ending in aliases.
      if (Tokenami.isCustomVariable(key)) {
        styles[key] = String(value);
        continue;
      }
      const tokenProperty = key as Tokenami.TokenProperty;
      for (const cssProperty of propertyConfig.cssProperties) {
        const longProperty = Tokenami.createLonghandProperty(tokenProperty, cssProperty);
        const baseProperty = Tokenami.parsedTokenProperty(cssProperty);
        styles[Tokenami.parseProperty(longProperty)] = Tokenami.parseValue(value, baseProperty);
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
  config: Tokenami.Config,
  published: Set<Tokenami.TokenProperty>
): Map<string, PropertyConfig[]> {
  const propertyConfigs = new Map<string, PropertyConfig[]>();

  for (const property of tokenProperties) {
    const parts = Tokenami.getTokenPropertyParts(property, config);
    if (!parts) continue;

    const names = Tokenami.getCSSPropertiesForAlias(parts.alias, config.aliases);
    // A local alias can have the same name as a published CSS property.
    const properties =
      published.has(property) && !names.includes(parts.alias) ? [...names, parts.alias] : names;
    const responsiveOrder = parts.responsive ? 1 : 0;
    const selectorOrder = parts.selector ? 2 : 0;
    const order = responsiveOrder + selectorOrder;

    for (const cssProperty of properties) {
      const layerIndex = getPropertyLayerIndex(cssProperty, config);
      if (layerIndex === -1) continue;

      const longhandProperty = Tokenami.createLonghandProperty(property, cssProperty);
      const tokenProperty = Tokenami.parseProperty(longhandProperty);
      const currentConfigs = propertyConfigs.get(cssProperty) || [];
      const customConfig = config.customProperties?.[cssProperty];
      const isLogical = Supports.supportedLogicalProperties.has(cssProperty as any);
      const isCustom = Boolean(customConfig);
      const layer = parts.variant
        ? `${isLogical ? LAYERS.SELECTORS_LOGICAL : LAYERS.SELECTORS}${layerIndex}`
        : `${isLogical ? LAYERS.LOGICAL : LAYERS.BASE}${layerIndex}`;

      currentConfigs.push({ ...parts, tokenProperty, order, layer, isCustom });
      propertyConfigs.set(cssProperty, currentConfigs);
    }
  }

  return propertyConfigs;
}

/* -------------------------------------------------------------------------------------------------
 * compareLayers
 * -----------------------------------------------------------------------------------------------*/

function compareLayers(a: Layer, b: Layer) {
  return (
    a.prop.order - b.prop.order ||
    a.selectorIndex - b.selectorIndex ||
    compareSpecificity(a.specificity, b.specificity) ||
    compareText(a.condition, b.condition) ||
    compareText(a.prop.selector ?? '', b.prop.selector ?? '') ||
    a.prop.layer.localeCompare(b.prop.layer, 'en', { numeric: true }) ||
    a.priority - b.priority
  );
}

function compareText(a: string, b: string) {
  return a < b ? -1 : a > b ? 1 : 0;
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
