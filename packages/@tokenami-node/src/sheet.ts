import * as Tokenami from '@tokenami/config';
import { stringify } from '@stitches/stringify';
import { parse, walk, type FunctionNode } from 'css-tree';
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

type CreateSheetParams = {
  config: Tokenami.Config;
  tokens: UsedTokens;
};

function createSheet({ config, tokens }: CreateSheetParams): string {
  const globalStyles = stringify(config.system.globalStyles ?? {});
  if (!tokens.properties.length && !globalStyles) return '';
  const project = getProject(config, tokens);
  const { cssProperties, utilities } = project;
  const sheet = buildSheet({ config, project, tokens, cssProperties, utilities, globalStyles });
  return renderSheet(sheet, project, config, [sheet]);
}

function createSplitSheets(params: CreateSheetParams, shared: UsedTokens, groups: UsedTokens[]) {
  const { config } = params;
  const project = getProject(config, params.tokens);
  // Every sheet uses the project's layers so sublayer indices match between files.
  const projectProperties = project.properties.values();
  const layers = getLayers(config, projectProperties);

  function buildSplit(tokens: UsedTokens, globalStyles: string, baseSheet?: Sheet) {
    const published = new Set(tokens.publishedUtilities);
    const cssProperties = getPropertyConfigs(tokens.properties, config, published).keys();
    const utilities = getUtilityKeys(tokens, project.properties, config);
    return buildSheet({
      config,
      project,
      tokens,
      cssProperties,
      utilities,
      globalStyles,
      layers,
      baseSheet,
    });
  }

  const globalStyles = stringify(config.system.globalStyles ?? {});
  const base = buildSplit(shared, globalStyles);
  const splits = groups.map((tokens) => buildSplit(tokens, '', base));
  // A nested route can read a theme input supplied by a parent route, so
  // every sheet's inputs are needed to resolve any split's theme scopes.
  const sources = [base, ...splits];
  const css = splits.map((sheet) => renderSheet(sheet, project, config, sources));
  return [renderSheet(base, project, config, [base]), ...css];
}

/* -------------------------------------------------------------------------------------------------
 * buildSheet
 * -----------------------------------------------------------------------------------------------*/

type Sheet = {
  baseSheet?: Sheet;
  globalStyles: string;
  tokenValues: readonly Tokenami.TokenValue[];
  keyframes: ReadonlyMap<string, string>;
  // Used theme values, in the same order as the project's themes.
  themeValues: readonly Record<string, string>[];
  themeKeys: ReadonlySet<string>;
  gridProperties: ReadonlySet<Tokenami.TokenProperty>;
  utilities: ReadonlySet<string>;
  components: ComposeBlocks;
  // The selectors that supply each variable.
  activations: ReadonlyMap<string, string[]>;
  resets: readonly string[];
  rules: readonly string[];
  // The selectors that set each custom property a theme value can read.
  themeInputs: ReadonlyMap<string, ReadonlySet<string>>;
};

type BuildSheetParams = {
  config: Tokenami.Config;
  project: Project;
  tokens: UsedTokens;
  cssProperties: Iterable<string>;
  utilities: ReadonlySet<string>;
  globalStyles: string;
  layers?: readonly Layer[];
  baseSheet?: Sheet;
};

function buildSheet(params: BuildSheetParams): Sheet {
  const { config, project, tokens, utilities, globalStyles, baseSheet } = params;

  const ownBlocks = Object.entries(tokens.composeBlocks).filter(
    ([selector]) => !baseSheet || !Object.hasOwn(baseSheet.components, selector)
  );
  const components = parseComposeBlocks(ownBlocks, config);
  const { activations, resets } = getActivations(params, components);

  const activeProperties = [...project.properties.values()].filter(({ prop }) =>
    activations.has(prop.tokenProperty)
  );
  const layers = params.layers ?? getLayers(config, activeProperties);
  const { rules, themeInputs } = renderLayers(layers, activations, components);
  if (params.layers?.length && !baseSheet) {
    // Reserve the same sublayer indices even when a route is the only owner.
    const names = layers.map((_, index) => 'l' + index).join(',');
    rules.unshift(`@layer ${names};`);
  }

  const themes = project.themes.map(({ theme }) => theme);
  const inheritedValues = baseSheet?.tokenValues ?? [];
  const globalReferences = getTokenReferences(globalStyles);
  const authoredValues = [...inheritedValues, ...tokens.values, ...globalReferences];
  const keyframes = getUsedKeyframes(params, authoredValues, themes);
  const keyframeStyles = [...keyframes.values()].join(' ');
  const keyframeReferences = getTokenReferences(keyframeStyles);
  const tokenValues = [...authoredValues, ...keyframeReferences];
  const themeValues = utils.getUsedThemeValues(tokenValues, themes);
  const themeKeys = new Set<string>();
  for (const values of themeValues) {
    for (const key of Object.keys(values)) themeKeys.add(key);
  }

  const gridProperties = getGridProperties(params);

  return {
    baseSheet,
    globalStyles,
    tokenValues,
    keyframes,
    themeValues,
    themeKeys,
    gridProperties,
    utilities,
    components,
    activations,
    resets,
    rules,
    themeInputs,
  };
}

function getGridProperties({
  config,
  cssProperties,
  baseSheet,
}: Pick<BuildSheetParams, 'config' | 'cssProperties' | 'baseSheet'>) {
  const { customProperties, properties } = config.system;
  const gridProperties = new Set<Tokenami.TokenProperty>();
  for (const cssProperty of cssProperties) {
    const themeKeys = customProperties?.[cssProperty] ?? properties?.[cssProperty];
    if (!themeKeys?.includes('grid')) continue;
    const baseProperty = Tokenami.parsedTokenProperty(cssProperty);
    const grid = Tokenami.calcProperty(baseProperty);
    if (!baseSheet?.gridProperties.has(grid)) gridProperties.add(grid);
  }
  return gridProperties;
}

function getTokenReferences(css: string) {
  const references: Tokenami.TokenValue[] = [];
  if (!css.includes('var(')) return references;
  const styles = parse(css, { parseCustomProperty: true });
  walk(styles, {
    visit: 'Function',
    enter(fn: FunctionNode) {
      if (!this.declaration || fn.name !== 'var') return;
      const name = fn.children.first;
      if (name?.type !== 'Identifier') return;
      const reference = Tokenami.TokenValue.safeParse(`var(${name.name})`);
      if (reference.success) references.push(reference.output);
    },
  });
  return references;
}

function getUsedKeyframes(
  {
    config,
    globalStyles,
    baseSheet,
  }: Pick<BuildSheetParams, 'config' | 'globalStyles' | 'baseSheet'>,
  tokenValues: Tokenami.TokenValue[],
  themes: Tokenami.Theme[]
) {
  const keyframes = new Map<string, string>();
  if (!config.system.keyframes) return keyframes;
  const animationValues = utils
    .getUsedThemeValues(tokenValues, themes)
    .flatMap((values) => Object.values(values));
  const globalAnimations = globalStyles.matchAll(ANIMATION_DECLARATION);
  for (const [, value] of globalAnimations) {
    if (value) animationValues.push(value);
  }
  for (const [name, styles] of Object.entries(config.system.keyframes)) {
    if (baseSheet?.keyframes.has(name)) continue;
    const nameRegex = new RegExp(`\\b${name}\\b`);
    const isUsed = animationValues.some((value) => nameRegex.test(value));
    if (!isUsed) continue;
    const steps = stringify(styles);
    keyframes.set(name, `@keyframes ${name} { ${steps} }`);
  }
  return keyframes;
}

/* -------------------------------------------------------------------------------------------------
 * getProject
 * -----------------------------------------------------------------------------------------------*/

type ProjectProperty = { name: string; prop: PropertyConfig };
type Project = ReturnType<typeof getProject>;

function getProject(config: Tokenami.Config, tokens: UsedTokens) {
  const published = new Set(tokens.publishedUtilities);
  const propertyConfigs = getPropertyConfigs(tokens.properties, config, published);
  const properties = new Map<string, ProjectProperty>();
  for (const [name, group] of propertyConfigs) {
    for (const prop of group) {
      if (properties.has(prop.tokenProperty)) continue;
      properties.set(prop.tokenProperty, { name, prop });
    }
  }

  const utilities = getUtilityKeys(tokens, properties, config);
  const utilityKeysById = new Map<string, string[]>();
  for (const key of utilities) {
    const id = Tokenami.parsedPropertyClass(key);
    const keys = utilityKeysById.get(id);
    if (keys) keys.push(key);
    else utilityKeysById.set(id, [key]);
  }

  const cssProperties = [...propertyConfigs.keys()];
  return { cssProperties, properties, utilities, utilityKeysById, themes: getThemes(config) };
}

function getUtilityKeys(
  tokens: UsedTokens,
  properties: ReadonlyMap<string, ProjectProperty>,
  config: Tokenami.Config
) {
  const published = tokens.publishedUtilities ?? [];
  const utilityKeys = new Set<string>(published.map((key) => Tokenami.parseProperty(key)));
  for (const property of tokens.utilities) {
    const { alias } = Tokenami.getTokenPropertySplit(property);
    const names = Tokenami.getCSSPropertiesForAlias(alias, config.system.aliases);
    for (const name of names) {
      const longhand = Tokenami.createLonghandProperty(property, name);
      const key = Tokenami.parseProperty(longhand);
      if (properties.has(key)) utilityKeys.add(key);
    }
  }
  return utilityKeys;
}

function getThemes({ system }: Tokenami.Config) {
  const { root, modes } = utils.getThemeFromConfig(system.theme);
  // Group identical modes before emitting CSS (lightningcss issue 841).
  const groups = new Map<string, { theme: Tokenami.Theme; selectors: Tokenami.Selector[] }>();
  for (const [mode, theme] of Object.entries(modes)) {
    const key = JSON.stringify(theme);
    const group = groups.get(key) ?? { theme, selectors: [] };
    const selector = system.themeSelector(mode);
    group.selectors.push(selector);
    groups.set(key, group);
  }
  return [{ theme: root, selectors: [system.themeSelector('root')] }, ...groups.values()];
}

/* -------------------------------------------------------------------------------------------------
 * getActivations
 * -----------------------------------------------------------------------------------------------*/

function getActivations(
  {
    config,
    project,
    utilities,
    baseSheet,
  }: Pick<BuildSheetParams, 'config' | 'project' | 'utilities' | 'baseSheet'>,
  components: ComposeBlocks
) {
  const activations = new Map<string, string[]>();
  const resets: string[] = [];

  // A short ID can activate more than one rule. Reset just the colliding
  // variables on this class so an absent inline value cannot come from a parent.
  for (const [id, keys] of project.utilityKeysById) {
    const declarations: string[] = [];
    for (const key of keys) {
      if (!utilities.has(key) || baseSheet?.utilities.has(key)) continue;
      let target = '.' + id;
      if (keys.length > 1) {
        const selector = project.properties.get(key)?.prop.selector;
        const conditions = utils.getSelectorFromConfig(selector, config).flatMap(parseSelectorList);
        if (conditions.some(targetsAnotherElement)) {
          // For "& > span", the span can carry the same ID for another key.
          // Resetting there cuts off the parent's value. Omitting the reset
          // also styles the next span down. Check the key on the source only,
          // inside :where() so collisions never change selector priority.
          // WebKit can serialize CSSOM names without the escapes used in
          // server markup. Stop at the colon so value whitespace is irrelevant.
          const names = new Set([key, key.replaceAll('\\', '')]);
          const guards = Array.from(names, (name) => `[style*=${JSON.stringify(name + ':')}]`);
          target += `:where(${guards.join(',')})`;
        } else {
          declarations.push(`${key}: initial;`);
        }
      }
      activations.set(key, [target]);
    }
    if (!declarations.length) continue;
    const body = declarations.join(' ');
    resets.push(`.${id} { ${body} }`);
  }

  for (const [selector, styles] of Object.entries(components)) {
    for (const key of Object.keys(styles)) {
      const targets = activations.get(key);
      if (targets) targets.push(selector);
      else activations.set(key, [selector]);
    }
  }

  return { activations, resets };
}

/* -------------------------------------------------------------------------------------------------
 * getLayers
 * -----------------------------------------------------------------------------------------------*/

type Layer = {
  prop: PropertyConfig;
  queryIndex: number;
  condition: string;
  selectorIndex: number;
  specificity: Specificity;
  // Conditions run from the innermost selector out to its wrappers.
  entries: { name: string; prop: PropertyConfig; query: string; conditions: readonly string[] }[];
};

function getLayers(config: Tokenami.Config, properties: Iterable<ProjectProperty>) {
  // A missing variable rolls back just this condition and shorthand depth.
  const layers = new Map<string, Layer>();
  const selectorOrder = getConfigOrder(config.system.selectors);
  const queryOrder = getConfigOrder(config.system.queries);
  const specificities = new Map<string, Specificity>([['', [0, 0, 0]]]);
  for (const { name, prop } of properties) {
    const atRule = prop.query && config.system.queries?.[prop.query];
    const selectors = utils.getSelectorFromConfig(prop.selector, config);
    const arbitrary = prop.selector && Tokenami.hasArbitrarySelector(prop.selector);
    const branches = expandSelectorConfigs(selectors);
    for (const branch of branches) {
      const outermost = branch.at(-1) ?? '';
      // Each branch of an arbitrary selector list competes on its own specificity.
      const condition = arbitrary ? outermost : '';
      const scope = JSON.stringify([prop.order, prop.layer, prop.query, prop.selector, condition]);
      let layer = layers.get(scope);
      if (!layer) {
        const specificity = specificities.get(condition) ?? getSpecificity(condition);
        specificities.set(condition, specificity);
        // All arbitrary conditions follow the configured selectors and tie on this
        // index so specificity and selector text determine their relative order.
        const selectorIndex = arbitrary
          ? selectorOrder.size
          : (selectorOrder.get(prop.selector ?? '') ?? -1);
        const queryIndex = queryOrder.get(prop.query ?? '') ?? -1;
        layer = { prop, queryIndex, condition, selectorIndex, specificity, entries: [] };
        layers.set(scope, layer);
      }
      const hasOwnQuery = !atRule && outermost.startsWith('@');
      const query = hasOwnQuery ? outermost : atRule || '';
      const conditions = hasOwnQuery ? branch.slice(0, -1) : branch;
      layer.entries.push({ name, prop, query, conditions });
    }
  }
  return [...layers.values()].sort(compareLayers);
}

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

// Each branch lists its conditions from the innermost out.
function expandSelectorConfigs(selectorConfig: string[]) {
  let branches: string[][] = [[]];
  for (const config of selectorConfig) {
    const conditions: readonly string[] = parseSelectorList(config);
    branches = branches.flatMap((branch) => conditions.map((value) => [value, ...branch]));
  }
  return branches;
}

/* -------------------------------------------------------------------------------------------------
 * renderLayers
 * -----------------------------------------------------------------------------------------------*/

type Rule = { wrappers: string[]; selectors: string[]; declaration: string };

function renderLayers(
  layers: readonly Layer[],
  activations: ReadonlyMap<string, string[]>,
  components: ComposeBlocks
) {
  const rules: string[] = [];
  const themeInputs = new Map<string, Set<string>>();
  const componentKeys = new Set(Object.values(components).flatMap((styles) => Object.keys(styles)));

  for (const [index, { entries }] of layers.entries()) {
    const queries = new Map<string, Rule[]>();
    for (const { name, prop, query, conditions } of entries) {
      const key = prop.tokenProperty;
      const active = activations.get(key);
      if (!active) continue;
      const property = prop.isCustom ? CUSTOM_PROP_PREFIX + name : name;
      const variants = [{ targets: active, value: `var(${key}, revert-layer)` }];
      // WebKit can lose physical padding when two nested logical properties
      // both roll back through var(). An explicit rollback in the same layer
      // bypasses that path only when a composed shorthand has been masked.
      const isComposedLogicalShorthand =
        Tokenami.needsLogicalReset(name) &&
        SHORTHAND_TO_LONGHANDS.has(name) &&
        componentKeys.has(key);
      if (isComposedLogicalShorthand) {
        const resetClass = Tokenami.parsedResetClass(key);
        variants.push({ targets: ['.' + resetClass], value: 'revert-layer' });
      }

      const queryRules = queries.get(query) ?? [];
      queries.set(query, queryRules);
      for (const { targets, value } of variants) {
        const selectors = conditions.map((condition) => {
          const selector = propsSelector(condition, targets);
          if (!prop.isCustom || selector.startsWith('@')) return selector;
          // Theme values resolve on the originating element before inheritance.
          const element = selector.replace(/::[a-z-]+$/, '');
          const inputs = themeInputs.get(property) ?? new Set<string>();
          const elements = parseSelectorList(element);
          for (const input of elements) inputs.add(input);
          themeInputs.set(property, inputs);
          return element;
        });
        const [selector = '', ...wrappers] = selectors;
        const rule: Rule = {
          wrappers,
          selectors: selector ? [selector] : [],
          declaration: `${property}: ${value};`,
        };
        const previous = queryRules.at(-1);
        if (previous && canJoinRules(previous, rule)) previous.selectors.push(selector);
        else queryRules.push(rule);
      }
    }
    if (!queries.size) continue;
    const blocks = Array.from(queries, ([query, queryRules]) => {
      const body = queryRules.map(renderRule).join(' ');
      return query ? `${query} { ${body} }` : body;
    });
    // Minifiers can merge adjacent anonymous layers. A unique name keeps
    // revert-layer on a missing longhand from skipping its shorthand.
    const layerBody = blocks.join(' ');
    rules.push(`@layer l${index} { ${layerBody} }`);
  }

  return { rules, themeInputs };
}

// Lightning CSS 1.29.1 can drop declarations when merging repeated A, B
// pairs. Only join adjacent rules within this layer and query. A reset
// between branches must still precede the next branch's declaration.
function canJoinRules(previous: Rule, next: Rule) {
  return (
    previous.declaration === next.declaration &&
    previous.wrappers.length === next.wrappers.length &&
    next.wrappers.every((wrapper, index) => wrapper === previous.wrappers[index]) &&
    canShareRule(next.selectors[0]) &&
    canShareRule(previous.selectors[0])
  );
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
 * renderSheet
 * -----------------------------------------------------------------------------------------------*/

function renderSheet(sheet: Sheet, project: Project, config: Tokenami.Config, sources: Sheet[]) {
  const { globalStyles, resets, keyframes, rules } = sheet;
  const gridStyles = renderGridStyles(sheet, config);
  const themeStyles = renderThemeStyles(sheet, project, config, sources);
  // tkc supplies only custom properties. Keeping it above tk surfaces the
  // defaults in DevTools without reordering the native declarations in tk.
  // Inline variables still override the defaults, including CSS-wide keywords.
  const variables = renderComponents(sheet.components);
  return `
    ${globalStyles ? `@layer global { ${globalStyles} }` : ''}
    @layer tkb {
      ${resets.join('')}
      ${[...keyframes.values()].join(' ')}
      ${gridStyles} ${themeStyles}
    }
    @layer tk { ${rules.join(' ')} }
    ${variables ? `@layer ${LAYERS.COMPONENTS} { ${variables} }` : ''}
  `;
}

function renderGridStyles({ baseSheet, gridProperties }: Sheet, { system }: Tokenami.Config) {
  const rootSelector = system.themeSelector('root');
  const gridProperty = Tokenami.gridProperty();
  const declarations = Array.from(
    gridProperties,
    (property) => `${property}: var(${gridProperty});`
  );
  if (!baseSheet && system.grid) declarations.unshift(`${gridProperty}: ${system.grid};`);
  if (!declarations.length) return '';
  const body = declarations.join(' ');
  return renderNested(rootSelector, (element) => `${element} { ${body} }`);
}

// An array selector lists its wrappers from the outermost in, ending with the element.
function renderNested(selector: Tokenami.Selector, renderRules: (element: string) => string) {
  const path = [selector].flat();
  const element = path.at(-1) ?? '';
  const parents = path.slice(0, -1);
  const rules = renderRules(element);
  return parents.reduceRight((body, parent) => `${parent} { ${body} }`, rules);
}

function renderComponents(components: ComposeBlocks) {
  const selectorsByDeclaration = new Map<string, string[]>();
  for (const [selector, styles] of Object.entries(components)) {
    for (const [key, value] of Object.entries(styles)) {
      const declaration = `${key}: ${value};`;
      const selectors = selectorsByDeclaration.get(declaration);
      if (selectors) selectors.push(selector);
      else selectorsByDeclaration.set(declaration, [selector]);
    }
  }
  const declarationsBySelector = new Map<string, string[]>();
  for (const [declaration, selectors] of selectorsByDeclaration) {
    const selector = selectors.join(',');
    const declarations = declarationsBySelector.get(selector);
    if (declarations) declarations.push(declaration);
    else declarationsBySelector.set(selector, [declaration]);
  }
  return Array.from(
    declarationsBySelector,
    ([selector, declarations]) => `${selector} { ${declarations.join(' ')} }`
  ).join(' ');
}

/* -------------------------------------------------------------------------------------------------
 * renderThemeStyles
 * -----------------------------------------------------------------------------------------------*/

function renderThemeStyles(
  sheet: Sheet,
  project: Project,
  config: Tokenami.Config,
  sources: Sheet[]
) {
  const { themeTokens, dependents, directInputs } = resolveThemeTokens(sheet.themeValues, config);
  const scopes = getThemeScopes(sheet, sources, dependents, directInputs);
  const styles = themeTokens.flatMap((tokens, index) => {
    const selectors = project.themes[index]?.selectors ?? [];
    const canJoin = selectors.every((selector) => typeof selector === 'string');
    const targets = canJoin ? [selectors.join(', ')] : selectors;
    return targets.map((selector) =>
      renderNested(selector, (element) =>
        renderThemeTokens(element, tokens, scopes, sheet.baseSheet)
      )
    );
  });
  return styles.join(' ');
}

function resolveThemeTokens(
  themeValues: readonly Record<string, string>[],
  { system }: Tokenami.Config
) {
  const { customProperties = {}, properties = {} } = system;
  const supportedProperties: ReadonlySet<string> = Supports.supportedProperties;
  const dependents = new Map<string, Set<string>>();
  const directInputs = new Set<string>();
  const themeTokens = themeValues.map((values) => {
    const tokens: Record<string, string> = {};
    for (const [key, value] of Object.entries(values)) {
      tokens[key] = utils.replaceThemeReferences(value, (variable) => {
        const name = variable.slice(2);
        let input = variable;
        if (Object.hasOwn(customProperties, name)) {
          input = CUSTOM_PROP_PREFIX + name;
        } else if (supportedProperties.has(name) || Object.hasOwn(properties, name)) {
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
    return tokens;
  });

  // Redeclare inherited expressions when a mode changes their inputs.
  const [root = {}, ...modes] = themeTokens;
  for (const tokens of modes) {
    const changedKeys = Object.keys(tokens);
    const affectedKeys = getAffectedKeys(changedKeys, dependents);
    for (const key of affectedKeys) {
      const inherited = root[key];
      if (inherited !== undefined) tokens[key] ??= inherited;
    }
  }
  return { themeTokens, dependents, directInputs };
}

function getThemeScopes(
  sheet: Sheet,
  sources: Sheet[],
  dependents: ReadonlyMap<string, ReadonlySet<string>>,
  directInputs: ReadonlySet<string>
) {
  const scopes = new Map<string, Set<string>>();
  // A route token may read a shared input. A shared token only needs
  // redeclaration on the new route targets where its inputs can change.
  function addScopes(source: Sheet, input: string, targets: Iterable<string>) {
    const affectedKeys = getAffectedKeys([input], dependents);
    for (const key of affectedKeys) {
      const isDeclaredInBase = source !== sheet && sheet.baseSheet?.themeKeys.has(key);
      if (key === input || isDeclaredInBase) continue;
      const scope = scopes.get(key) ?? new Set<string>();
      for (const target of targets) scope.add(target);
      scopes.set(key, scope);
    }
  }
  for (const source of sources) {
    for (const [input, targets] of source.themeInputs) addScopes(source, input, targets);
    for (const input of directInputs) {
      const targets = source.activations.get(input);
      if (targets) addScopes(source, input, targets);
    }
  }
  return scopes;
}

// CSS resolves var() before inheritance. Follow dependencies transitively
// and use the same targets across modes so a static mode override can
// replace a dynamic root token there too. The Set also bounds cycles.
function getAffectedKeys(
  changedKeys: string[],
  dependents: ReadonlyMap<string, ReadonlySet<string>>
) {
  const keys = new Set(changedKeys);
  for (const key of keys) {
    const dependentKeys = dependents.get(key) ?? [];
    for (const dependent of dependentKeys) keys.add(dependent);
  }
  return keys;
}

function renderThemeTokens(
  element: string,
  tokens: Record<string, string>,
  scopes: ReadonlyMap<string, ReadonlySet<string>>,
  baseSheet?: Sheet
) {
  const elements = scopes.size ? parseSelectorList(element) : [];
  const groups = new Map<string, Record<string, string>>();
  for (const [key, value] of Object.entries(tokens)) {
    const targets = scopes.get(key);
    const isShared = baseSheet?.themeKeys.has(key);
    if (isShared && !targets) continue;
    const selectors = isShared ? [] : [element];
    if (targets) {
      const scope = [...targets].sort().join(',');
      for (const part of elements) selectors.push(`${part} :where(${scope})`);
    }
    const groupSelector = selectors.join(', ');
    const group = groups.get(groupSelector) ?? {};
    group[key] = value;
    groups.set(groupSelector, group);
  }
  return Array.from(
    groups,
    ([groupSelector, group]) => `${groupSelector} { ${stringify(group)} }`
  ).join(' ');
}

/* -------------------------------------------------------------------------------------------------
 * parseComposeBlocks
 * -----------------------------------------------------------------------------------------------*/

function parseComposeBlocks(
  composeBlocks: readonly [selector: string, block: ComposeBlocks[keyof ComposeBlocks]][],
  config: Tokenami.Config
): ComposeBlocks {
  const parsedBlocks = composeBlocks.map(([selector, block]) => {
    const entries = Object.entries(block);
    const aliasProperties = Tokenami.iterateAliasProperties(entries, config.system);
    const styles: Record<string, string> = {};
    for (const [key, value, propertyConfig] of aliasProperties) {
      // Custom variables are literal CSS, including numbers and names ending in aliases.
      if (Tokenami.isCustomVariable(key)) {
        styles[key] = String(value);
        continue;
      }
      const tokenProperty = key as Tokenami.TokenProperty;
      for (const cssProperty of propertyConfig.cssProperties) {
        const longProperty = Tokenami.createLonghandProperty(tokenProperty, cssProperty);
        const baseProperty = Tokenami.parsedTokenProperty(cssProperty);
        styles[Tokenami.parseProperty(longProperty)] = String(
          Tokenami.parseValue(value, baseProperty)
        );
      }
    }
    return [selector, styles] as const;
  });
  return Object.fromEntries(parsedBlocks);
}

/* -------------------------------------------------------------------------------------------------
 * getPropertyConfigs
 * -----------------------------------------------------------------------------------------------*/

type PropertyConfig = NonNullable<ReturnType<typeof Tokenami.getTokenPropertyParts>> & {
  order: number;
  tokenProperty: Tokenami.TokenProperty;
  layer: string;
  isCustom: boolean;
};

const SHORTHAND_TO_LONGHANDS: ReadonlyMap<string, readonly string[]> =
  Tokenami.mapShorthandToLonghands;

function getPropertyConfigs(
  tokenProperties: Tokenami.TokenProperty[],
  config: Tokenami.Config,
  published: ReadonlySet<Tokenami.TokenProperty>
): Map<string, PropertyConfig[]> {
  const propertyConfigs = new Map<string, PropertyConfig[]>();
  const validProperties = utils.getValidProperties(config);
  const logicalProperties: ReadonlySet<string> = Supports.supportedLogicalProperties;

  for (const property of tokenProperties) {
    const parts = Tokenami.getTokenPropertyParts(property, config);
    if (!parts) continue;

    const names = Tokenami.getCSSPropertiesForAlias(parts.alias, config.system.aliases);
    // A local alias can have the same name as a published CSS property.
    const isPublishedAlias = published.has(property) && !names.includes(parts.alias);
    const properties = isPublishedAlias ? [...names, parts.alias] : names;
    const queryOrder = parts.query ? 1 : 0;
    const selectorOrder = parts.selector ? 2 : 0;
    const order = queryOrder + selectorOrder;
    const [physicalLayer, logicalLayer] = parts.variant
      ? [LAYERS.SELECTORS, LAYERS.SELECTORS_LOGICAL]
      : [LAYERS.BASE, LAYERS.LOGICAL];

    for (const cssProperty of properties) {
      const layerIndex = getPropertyLayerIndex(cssProperty, validProperties);
      if (layerIndex === -1) continue;

      const longhandProperty = Tokenami.createLonghandProperty(property, cssProperty);
      const tokenProperty = Tokenami.parseProperty(longhandProperty);
      const isCustom = Boolean(config.system.customProperties?.[cssProperty]);
      const layerName = logicalProperties.has(cssProperty) ? logicalLayer : physicalLayer;
      const layer = `${layerName}${layerIndex}`;
      const currentConfigs = propertyConfigs.get(cssProperty) ?? [];
      currentConfigs.push({ ...parts, tokenProperty, order, layer, isCustom });
      propertyConfigs.set(cssProperty, currentConfigs);
    }
  }

  return propertyConfigs;
}

function getPropertyLayerIndex(cssProperty: string, validProperties: ReadonlySet<string>): number {
  if (cssProperty === 'all') return 0;
  let depth = validProperties.has(cssProperty) ? 1 : -1;
  for (const [shorthand, longhands] of SHORTHAND_TO_LONGHANDS) {
    if (longhands.includes(cssProperty)) depth += getPropertyLayerIndex(shorthand, validProperties);
  }
  return depth;
}

/* -------------------------------------------------------------------------------------------------
 * parseSelectorList
 * -----------------------------------------------------------------------------------------------*/

function parseSelectorList(selector: string) {
  const selectors: string[] = [];
  if (!selector) return selectors;
  const lastIndex = selector.length - 1;
  let start = 0;
  let depth = 0;
  for (let index = 0; index < lastIndex; index++) {
    const char = selector[index];
    if (char === '(' || char === '[') depth++;
    else if (char === ')' || char === ']') depth--;
    else if (char === ',' && depth === 0) {
      const part = selector.slice(start, index).trim();
      selectors.push(part);
      start = index + 1;
    }
  }
  const lastPart = selector.slice(start).trim();
  selectors.push(lastPart);
  return selectors;
}

/* ---------------------------------------------------------------------------------------------- */

export { createSheet, createSplitSheets, LAYERS };
export type { CreateSheetParams };
