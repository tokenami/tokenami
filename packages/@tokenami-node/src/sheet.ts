import * as Tokenami from '@tokenami/config';
import { stringify } from '@stitches/stringify';
import { parse, walk } from 'css-tree';
import { type ComposeBlocks, type UsedTokens } from './core';
import * as utils from './utils';
import { propsSelector, targetsAnotherElement } from './props-selector';
import { compareSpecificity, getSpecificity, type Specificity } from './specificity';
import * as Supports from './supports';

const CUSTOM_PROP_PREFIX = '--_';
const ANIMATION_DECLARATION = /[{};]\s*animation(?:-name)?:([^;{}]+)/g;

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
  queryIndex: number;
  condition: string;
  selectorIndex: number;
  specificity: Specificity;
  entries: { name: string; prop: PropertyConfig; query: string; group: string[] }[];
};

type CreateSheetParams = {
  config: Tokenami.Config;
  tokens: UsedTokens;
};

function createSheet(params: CreateSheetParams): string {
  const sheet = new Sheet(params.tokens.values, params.config);
  if (!params.tokens.properties.length && !sheet.globalStyles) return '';
  const project = getProjectProperties(params);
  prepareSheet(sheet, params.tokens, project);
  return sheet.render([sheet]);
}

function createSplitSheets(params: CreateSheetParams, shared: UsedTokens, groups: UsedTokens[]) {
  const { config } = params;
  const project = getProjectProperties(params);
  const layers = getLayers(config, project.properties);
  const base = new Sheet(shared.values, config);
  prepareSheet(base, shared, project, layers);
  const css = base.render([base]);

  // A nested route can read a theme input supplied by a parent route.
  // Collect every input selector before resolving any split's theme scopes.
  const splits = groups.map((tokens) => {
    const sheet = new Sheet(tokens.values, config, base);
    prepareSheet(sheet, tokens, project, layers);
    return sheet;
  });
  const sources = [base, ...splits];
  return [css, ...splits.map((sheet) => sheet.render(sources))];
}

function getProjectProperties({ config, tokens: all }: CreateSheetParams) {
  const propertyConfigsByCSSProperty = getPropertyConfigs(
    all.properties,
    config,
    new Set(all.publishedUtilities)
  );
  const properties = new Map<string, { name: string; prop: PropertyConfig }>();
  const utilityKeys = new Map<string, Set<string>>();
  for (const [name, group] of propertyConfigsByCSSProperty) {
    for (const prop of group) {
      if (properties.has(prop.tokenProperty)) continue;
      properties.set(prop.tokenProperty, { name, prop });
    }
  }

  function utilityNames(source: UsedTokens) {
    const names = new Set<string>();
    for (const key of source.publishedUtilities ?? []) names.add(Tokenami.parseProperty(key));
    for (const property of source.utilities) {
      const { alias } = Tokenami.getTokenPropertySplit(property);
      for (const name of Tokenami.getCSSPropertiesForAlias(alias, config.system.aliases)) {
        const key = Tokenami.parseProperty(Tokenami.createLonghandProperty(property, name));
        if (properties.has(key)) names.add(key);
      }
    }
    return names;
  }

  const projectUtilities = utilityNames(all);
  for (const key of projectUtilities) {
    const id = Tokenami.parsedPropertyClass(key);
    const keys = utilityKeys.get(id);
    if (keys) keys.add(key);
    else utilityKeys.set(id, new Set([key]));
  }

  return { properties, utilityKeys, utilityNames, projectUtilities, propertyConfigsByCSSProperty };
}

function prepareSheet(
  sheet: Sheet,
  tokens: UsedTokens,
  project: ReturnType<typeof getProjectProperties>,
  projectLayers?: Layer[]
) {
  const { properties, utilityKeys, utilityNames, projectUtilities, propertyConfigsByCSSProperty } =
    project;
  const { config, baseSheet, activations, rules } = sheet;
  sheet.utilities = projectLayers ? utilityNames(tokens) : projectUtilities;
  const localProperties = projectLayers
    ? getPropertyConfigs(tokens.properties, config, new Set(tokens.publishedUtilities))
    : propertyConfigsByCSSProperty;
  for (const cssProperty of localProperties.keys()) {
    if (isGridProperty(cssProperty, config)) {
      const baseProperty = Tokenami.parsedTokenProperty(cssProperty);
      const grid = Tokenami.calcProperty(baseProperty);
      if (!baseSheet?.gridProperties.has(grid)) sheet.gridProperties.add(grid);
    }
  }

  const composeBlocks = parseComposeBlocks(tokens.composeBlocks, config);
  if (baseSheet) {
    for (const selector of Object.keys(baseSheet.components))
      delete composeBlocks[selector as keyof ComposeBlocks];
  }
  sheet.components = composeBlocks;
  function selectorsFor(key: string) {
    let targets = activations.get(key);
    if (!targets) {
      targets = [];
      activations.set(key, targets);
    }
    return targets;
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
      if (!sheet.utilities.has(key) || baseSheet?.utilities.has(key)) continue;
      let target = '.' + id;
      if (keys.size > 1) {
        const selector = properties.get(key)?.prop.selector;
        const conditions = utils.getSelectorFromConfig(selector, config);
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

  // Reserve the same sublayer indices even when a route is the only owner.
  const ordered = projectLayers ?? getLayers(config, properties, activations);
  if (projectLayers && !baseSheet && ordered.length) {
    const order = ordered.map((_, index) => 'l' + index);
    rules.push('@layer ' + order.join(',') + ';');
  }
  for (const [index, layer] of ordered.entries()) {
    const queries = new Map<string, Rule[]>();
    for (const { name, prop, query, group } of layer.entries) {
      const key = prop.tokenProperty;
      const active = activations.get(key);
      if (!active) continue;
      // WebKit can lose physical padding when two nested logical properties
      // both roll back through var(). An explicit rollback in the same layer
      // bypasses that path only when a composed shorthand has been masked.
      let reset: string | undefined;
      if (
        Tokenami.needsLogicalReset(name) &&
        Tokenami.mapShorthandToLonghands.has(name as any) &&
        componentKeys.has(key)
      ) {
        reset = Tokenami.parsedResetClass(key);
      }
      const property = prop.isCustom ? CUSTOM_PROP_PREFIX + name : name;
      const queryRules = queries.get(query) ?? [];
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
      queries.set(query, queryRules);
    }
    if (!queries.size) continue;
    const blocks = Array.from(queries, ([query, queryRules]) => {
      const body = queryRules.map(renderRule).join(' ');
      return query ? `${query} { ${body} }` : body;
    });
    // Minifiers can merge adjacent anonymous layers. A unique name keeps
    // revert-layer on a missing longhand from skipping its shorthand.
    rules.push(`@layer l${index} { ${blocks.join(' ')} }`);
  }
}

function getLayers(
  config: Tokenami.Config,
  properties: ReturnType<typeof getProjectProperties>['properties'],
  activations?: Map<string, string[]>
) {
  // A missing variable rolls back just this condition and shorthand depth.
  const layers = new Map<string, Layer>();
  const selectorOrder = getConfigOrder(config.system.selectors);
  const queryOrder = getConfigOrder(config.system.queries);
  const specificities = new Map<string, Specificity>([['', [0, 0, 0]]]);
  for (const { name, prop } of properties.values()) {
    const key = prop.tokenProperty;
    if (activations && !activations.has(key)) continue;
    const atRule = prop.query && config.system.queries?.[prop.query];
    const selectors = utils.getSelectorFromConfig(prop.selector, config);
    const arbitrary = prop.selector && Tokenami.hasArbitrarySelector(prop.selector);
    for (const group of expandSelectorConfigs(selectors)) {
      // Each branch of an arbitrary selector list competes on its own specificity.
      const condition = arbitrary ? group[0]! : '';
      const scope = JSON.stringify([prop.order, prop.layer, prop.query, prop.selector, condition]);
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
          ? selectorOrder.size
          : (selectorOrder.get(prop.selector ?? '') ?? -1);
        const queryIndex = queryOrder.get(prop.query ?? '') ?? -1;
        layer = { prop, queryIndex, condition, selectorIndex, specificity, entries: [] };
        layers.set(scope, layer);
      }
      const query = atRule || (group[0]?.startsWith('@') && group.shift()) || '';
      layer.entries.push({ name, prop, query, group: group.reverse() });
    }
  }
  return [...layers.values()].sort(compareLayers);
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

  utilities = new Set<string>();
  components: ComposeBlocks = {};
  rules: string[] = [];
  keyframes = new Set<string>();
  themeKeys = new Set<string>();

  constructor(
    tokenValues: Tokenami.TokenValue[],
    config: Tokenami.Config,
    readonly baseSheet?: Sheet
  ) {
    this.config = config;
    this.globalStyles =
      !baseSheet && config.system.globalStyles ? stringify(config.system.globalStyles) : '';
    this.tokenValues = baseSheet ? [...baseSheet.tokenValues, ...tokenValues] : tokenValues;
    this.#includeReferences(this.globalStyles);
  }

  #includeReferences(css: string) {
    if (!css.includes('var(')) return;
    const values = new Set(this.tokenValues);
    const styles = parse(css, { parseCustomProperty: true });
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

  #generateTokenamiResets(sources: Sheet[]) {
    const keyframes = this.#generateKeyframeRules();
    this.#includeReferences(keyframes);
    return `
      @layer tkb {
        ${this.resets.join('')}
        ${keyframes}
        ${this.#generateThemeTokens(sources)}
      }
    `;
  }

  #generateKeyframeRules() {
    if (!this.config.system.keyframes) return '';
    const { root, modes } = utils.getThemeFromConfig(this.config.system.theme);
    const themes = [root, ...Object.values(modes)];
    const animationValues = utils
      .getUsedThemeValues(this.tokenValues, themes)
      .flatMap((tokens) => Object.values(tokens));
    const globalAnimations = this.globalStyles.matchAll(ANIMATION_DECLARATION);
    for (const [, value] of globalAnimations) {
      if (value) animationValues.push(value);
    }
    const rules = Object.entries(this.config.system.keyframes).flatMap(([name, styles]) => {
      const nameRegex = new RegExp(`\\b${name}\\b`);
      const isUsingKeyframeName = animationValues.some((value) => nameRegex.test(value));
      if (!isUsingKeyframeName || this.baseSheet?.keyframes.has(name)) return [];
      this.keyframes.add(name);
      return [[`@keyframes ${name} { ${stringify(styles)} }`]];
    });

    return rules.join(' ');
  }

  #generateThemeTokens(sources: Sheet[]) {
    const { root, modes } = utils.getThemeFromConfig(this.config.system.theme);
    // Group identical modes before emitting CSS (lightningcss issue 841).
    const groups = new Map<string, { theme: Tokenami.Theme; selectors: Tokenami.Selector[] }>();
    for (const [mode, theme] of Object.entries(modes)) {
      const key = JSON.stringify(theme);
      const group = groups.get(key) ?? { theme, selectors: [] };
      group.selectors.push(this.config.system.themeSelector(mode));
      groups.set(key, group);
    }

    const themes = [
      { theme: root, selectors: [this.config.system.themeSelector('root')] },
      ...groups.values(),
    ];
    const values = utils.getUsedThemeValues(
      this.tokenValues,
      themes.map(({ theme }) => theme)
    );
    const scopes = this.#getThemeScopes(values, sources);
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

  #getThemeScopes(values: Record<string, string>[], sources: Sheet[]) {
    const { customProperties = {}, properties = {} } = this.config.system;
    const dependents = new Map<string, Set<string>>();
    const directInputs = new Set<string>();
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
            directInputs.add(input);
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
    // A route token may read a shared input. A shared token only needs
    // redeclaration on the new route targets where its inputs can change.
    const collect = (source: Sheet, input: string, targets: Iterable<string>) => {
      for (const key of affected([input])) {
        if (key === input || (source !== this && this.baseSheet?.themeKeys.has(key))) continue;
        const scope = scopes.get(key) ?? new Set<string>();
        for (const target of targets) scope.add(target);
        scopes.set(key, scope);
      }
    };
    for (const source of sources) {
      for (const [input, targets] of source.#themeInputs) collect(source, input, targets);
      for (const input of directInputs) {
        const targets = source.activations.get(input);
        if (targets) collect(source, input, targets);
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
    const rootSelector = this.config.system.themeSelector('root');
    const gridProperty = Tokenami.gridProperty();
    const declarations = Array.from(
      this.gridProperties,
      (property) => `${property}: var(${gridProperty});`
    );
    if (!this.baseSheet && this.config.system.grid)
      declarations.unshift(`${gridProperty}: ${this.config.system.grid};`);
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
    const elements = scopes.size ? parseSelectorList(element) : [];
    for (const [key, value] of Object.entries(values)) {
      this.themeKeys.add(key);
      const targets = scopes.get(key);
      const shared = this.baseSheet?.themeKeys.has(key);
      if (shared && !targets) continue;
      const selectors = shared ? [] : [element];
      if (targets) {
        const scope = [...targets].sort().join(',');
        for (const part of elements) selectors.push(`${part} :where(${scope})`);
      }
      const selector = selectors.join(', ');
      const group = groups.get(selector) ?? {};
      group[key] = value;
      groups.set(selector, group);
    }
    const rules = Array.from(
      groups,
      ([selector, tokens]) => `${selector} { ${stringify(tokens)} }`
    );
    return selectors.reduceRight((body, parent) => `${parent} { ${body} }`, rules.join(' '));
  }

  render(sources: Sheet[]) {
    const { rules, components: composeBlocks } = this;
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
      ${this.#generateTokenamiResets(sources)}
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
    const aliasProperties = Tokenami.iterateAliasProperties(entries, config.system);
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
  const customConfig = config.system.customProperties?.[cssProperty];
  const propertyConfig = config.system.properties?.[cssProperty];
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

    const names = Tokenami.getCSSPropertiesForAlias(parts.alias, config.system.aliases);
    // A local alias can have the same name as a published CSS property.
    const properties =
      published.has(property) && !names.includes(parts.alias) ? [...names, parts.alias] : names;
    const queryOrder = parts.query ? 1 : 0;
    const selectorOrder = parts.selector ? 2 : 0;
    const order = queryOrder + selectorOrder;

    for (const cssProperty of properties) {
      const layerIndex = getPropertyLayerIndex(cssProperty, config);
      if (layerIndex === -1) continue;

      const longhandProperty = Tokenami.createLonghandProperty(property, cssProperty);
      const tokenProperty = Tokenami.parseProperty(longhandProperty);
      const currentConfigs = propertyConfigs.get(cssProperty) || [];
      const customConfig = config.system.customProperties?.[cssProperty];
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

function getConfigOrder(entries: Record<string, unknown> = {}) {
  return new Map(Object.keys(entries).map((name, index) => [name, index]));
}

function compareLayers(a: Layer, b: Layer) {
  return (
    a.prop.order - b.prop.order ||
    a.selectorIndex - b.selectorIndex ||
    compareSpecificity(a.specificity, b.specificity) ||
    compareText(a.condition, b.condition) ||
    compareText(a.prop.selector ?? '', b.prop.selector ?? '') ||
    a.prop.layer.localeCompare(b.prop.layer, 'en', { numeric: true }) ||
    a.queryIndex - b.queryIndex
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

export { createSheet, createSplitSheets, LAYERS };
export type { CreateSheetParams };
