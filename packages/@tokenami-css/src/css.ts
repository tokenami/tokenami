import type { TokenamiProperties } from 'tokenami';
import * as Tokenami from '@tokenami/config';

declare const __DEV__: boolean;

/* -------------------------------------------------------------------------------------------------
 * createCss
 * -----------------------------------------------------------------------------------------------*/

function createCss<K extends ClassProp = 'className'>(
  config: Pick<Tokenami.Config['system'], 'aliases'> | null,
  options?: Options<K>
) {
  const classProp = options?.classProp ?? 'className';
  const aliases = config && 'aliases' in config ? resolveAliases(config.aliases) : runtime.aliases;
  const css: Css<K> = memoize(stepStyle, (...styles: TokenamiOverride[]) => resolve(styles).props);

  // memoize drops its results when this map is a new object, so don't use clear().
  // Existing styles and components don't depend on aliases, so they stay registered.
  if (aliases !== runtime.aliases) {
    runtime.aliases = aliases;
    runtime.properties = new Map();
  }

  // Check both to exclude `any` (accepts unknown) and disjoint unions (no shared keys).
  function compose<T>(
    input: [unknown, keyof T] extends [T, never] ? ComposeInput : ComposeInputWithVariants<T>
  ): Composition<T, K>;
  function compose<T>(input: ComposeInputWithVariants<T>): Composition<T, K> {
    const { variants, includes = [], ...defaults } = input;

    // Wrappers omit the extracted defaults needed for overrides.
    if (
      __DEV__ &&
      includes.some((item) => typeof item === 'function' && !runtime.components.has(item))
    ) {
      throw new TypeError('Composed styles in includes must not be wrapped in a function.');
    }

    const variantStyles: VariantStyles = variants ?? {};
    const names = Object.keys(variantStyles);
    const keys = getSelectionKeys([...names, classProp], includes);

    // Only variants and the class identify a selection. Callers forward all their props, and
    // fresh callbacks or children must not look like a new selection on every render.
    function stepSelection(node: CacheNode<Entry>, selected: TokenamiCSSResult) {
      let next = node;
      for (const key in selected) if (!keys || keys.has(key)) next = next.step(key, selected[key]);
      return next;
    }

    // Match the CLI once per definition. The resolver uses the defaults to
    // mask overridden longhands without putting the values back inline.
    const classes = Object.keys(defaults).length ? [Tokenami.generateClassName(defaults)] : [];

    // An override continues from the cached path of its selection.
    const select = memoize(
      stepSelection,
      (selected?: TokenamiCSSResult, style?: TokenamiOverride): Entry => {
        if (style) {
          const selection = select(selected);
          return resolve([style], selection);
        }
        // Prototype getters are not part of the cache key.
        const choices: TokenamiCSSResult = { ...selected };
        const inputs: TokenamiOverride[] = includes.map((item) =>
          typeof item === 'function'
            ? runtime.components.get(item)!(choices).props.style
            : item.style
        );
        inputs.push(defaults);
        for (const name of names) {
          inputs.push(variantStyles[name]?.[choices[name] as string]);
        }
        return resolve(inputs, { classes }, defaults);
      }
    );

    function render(selected?: object, props?: ComponentProps<ClassProp>): ComponentResult {
      const style = props?.style;
      const external: string | null | false | undefined = props?.[classProp];
      const entry = select(selected as TokenamiCSSResult, style);
      const result = (entry.result ??= [entry.props[classProp], entry.props.style]);
      if (!external) return result;
      // Rerenders usually pass the same class, so keep the last joined result.
      if (entry.joined && entry.external === external) return entry.joined;
      const className = result[0] ? result[0] + ' ' + external : external;
      entry.external = external;
      // A caller passing css() already supplied the classes for its style.
      return (entry.joined = [style ? joinClasses(className.split(' ')) : className, result[1]]);
    }
    // Without variants, the props are the first argument.
    const component: typeof render = names.length ? render : (props) => render(undefined, props);
    runtime.components.set(component, select);
    if (keys) runtime.variantNames.set(component, keys);
    return component;
  }

  function resolve(
    styles: TokenamiOverride[],
    seed?: Partial<Entry>,
    defaults?: TokenamiCSSResult
  ): Entry {
    const classes = [...(seed?.classes ?? [])];
    const composed: TokenamiCSSResult = { ...seed?.composed };
    const result: TokenamiCSSResult = { ...seed?.props?.style };

    function applyDefaults(style: TokenamiCSSResult) {
      for (const key in style) {
        const value = style[key];
        const properties = getProperties(key);
        for (const [property, baseProperty, longhands] of properties) {
          if (value !== undefined) resetLonghands(longhands);
          // An earlier inline include must not beat this extracted default.
          if (property in result) delete result[property];
          // The stylesheet supplies the first default. Keep conflicts inline
          // because include order can differ from stylesheet order.
          const isFirstDefault = property[0] === '-' && composed[property] === undefined;
          if (isFirstDefault) composed[property] = value;
          else result[property] = parseValue(value, baseProperty);
        }
      }
    }

    function applyInline(style: TokenamiCSSResult) {
      for (const key in style) {
        const value = style[key];
        const properties = getProperties(key);
        for (const [property, baseProperty, longhands] of properties) {
          if (value !== undefined) resetLonghands(longhands);
          // A masked longhand must follow its shorthand when the style is forwarded.
          if (result[property] === 'initial') delete result[property];
          result[property] = parseValue(value, baseProperty);
        }
      }
    }

    function resetLonghands(longhands: Tokenami.TokenProperty[]) {
      for (const longhand of longhands) {
        // Deleting a missing key is slow, and most longhands are never set.
        if (longhand in result) delete result[longhand];
        // Deleting an inline longhand would expose a component default again.
        // Mask it with initial so var() falls back to the new shorthand's layer.
        if (composed[longhand] !== undefined) result[longhand] = 'initial';
      }
    }

    for (const style of styles) {
      if (!style) continue;
      const forwarded = runtime.cache.get(style);
      if (forwarded) {
        classes.push(...forwarded.classes);
        applyDefaults(forwarded.composed);
      }
      const apply = style === defaults ? applyDefaults : applyInline;
      apply(style as TokenamiCSSResult);
    }

    // Only extracted component classes need forwarding. Utility classes follow
    // the surviving longhands after all aliases and overrides have resolved.
    const ids = [...classes];
    for (const key in result) {
      const value = result[key];
      if (!value || !isProperty(key)) continue;
      if (composed[key] === undefined) {
        const utilityId = (utilityIds[key] ??= Tokenami.parsedPropertyClass(key));
        ids.push(utilityId);
      }
      // Pair with the explicit WebKit rollback in createSheet. Only the CLI
      // knows which logical shorthands have an extracted declaration.
      else if (value === 'initial' && Tokenami.needsLogicalReset(key)) {
        const resetId = Tokenami.parsedResetClass(key);
        ids.push(resetId);
      }
    }
    // Copy after deletes so repeated reads of the cached style stay fast.
    const props: Props = { style: { ...result } };
    if (ids.length) props[classProp] = joinClasses(ids);
    const entry: Entry = { props, classes, composed };
    runtime.cache.set(props.style, entry);
    return entry;
  }

  return Object.assign(css, { compose });
}

/* -------------------------------------------------------------------------------------------------
 * getSelectionKeys
 * -----------------------------------------------------------------------------------------------*/

// Includes can read selection keys that the outer component doesn't declare. Older
// versions don't record theirs, so this returns nothing and every prop has to count.
function getSelectionKeys(
  names: string[],
  includes: NonNullable<ComposeInput['includes']>
): ReadonlySet<string> | undefined {
  const keys = new Set(names);
  for (const item of includes) {
    if (typeof item !== 'function') continue;
    const included = runtime.variantNames.get(item);
    if (!included) return undefined;
    included.forEach((key) => keys.add(key));
  }
  return keys;
}

/* -------------------------------------------------------------------------------------------------
 * resolveAliases
 * -----------------------------------------------------------------------------------------------*/

// Design system components call createCss with only their own aliases. If they're
// imported after the app's css, keep the app's map, which already includes them.
function resolveAliases(incoming: Tokenami.Aliases | undefined) {
  const current = runtime.aliases;
  if (!current || !incoming) return incoming;
  const keys = Object.keys(incoming);
  const names = Object.keys(current);
  const isSubset = keys.length < names.length && keys.every((key) => key in current);
  if (isSubset) return current;

  if (__DEV__) {
    const missing = names.find((key) => !(key in incoming));
    if (missing !== undefined) {
      const added = keys.find((key) => !(key in current));
      throw new Error(`Include both "${missing}" and "${added}" in your aliases.`);
    }
  }
  return incoming;
}

/* -------------------------------------------------------------------------------------------------
 * getProperties
 * -----------------------------------------------------------------------------------------------*/

type ParsedProperty = [
  property: Tokenami.TokenProperty,
  baseProperty: Tokenami.TokenProperty | undefined,
  longhands: Tokenami.TokenProperty[],
];

function getProperties(key: string): ParsedProperty[] {
  let properties = runtime.properties.get(key);
  if (!properties) {
    // Custom variables and native styles pass through as they are.
    properties = [[key as Tokenami.TokenProperty, undefined, []]];
    if (isProperty(key)) {
      const [scope, alias] = Tokenami.splitPropertyAlias(key);
      const scoped = (name: string) => (scope + name) as Tokenami.TokenProperty;
      properties = Tokenami.getCSSPropertiesForAlias(alias, runtime.aliases).map((name) => [
        scoped(name),
        `--${name}`,
        // Shorthands like border reach the same longhand by several routes.
        [...new Set(Tokenami.getLonghands(name))].map(scoped),
      ]);
    }
    runtime.properties.set(key, properties);
  }
  return properties;
}

const isProperty = (key: string) => /^--[^-]/.test(key);
const parseValue = (value: unknown, baseProperty: ParsedProperty[1]) =>
  baseProperty ? Tokenami.parseValue(value, baseProperty) : value;

/* -------------------------------------------------------------------------------------------------
 * utility classes
 * -----------------------------------------------------------------------------------------------*/

// Class IDs depend only on the resolved property, regardless of aliases.
const utilityIds: Record<string, string> = Object.create(null);
const joinClasses = (classes: string[]) => [...new Set(classes)].join(' ');

/* -------------------------------------------------------------------------------------------------
 * memoize
 * -----------------------------------------------------------------------------------------------*/

const CACHE_LIMIT = 1500;

function memoize<A extends unknown[], T extends object>(
  stepFirst: (node: CacheNode<T>, argument: TokenamiCSSResult) => CacheNode<T>,
  create: (...styles: A) => T
) {
  let properties: Runtime['properties'] | undefined;
  let root: CacheNode<T>;
  let size = 0;

  return function (...styles: A): T {
    if (properties !== runtime.properties) {
      properties = runtime.properties;
      root = new CacheNode();
      size = 0;
    }
    let node = root;
    // Read arguments directly so V8 can defer the rest array until a miss.
    for (let i = 0; i < arguments.length; i++) {
      const argument = arguments[i] as TokenamiCSSResult;
      if (argument) node = i ? stepStyle(node, argument) : stepFirst(node, argument);
    }
    if (!node.result) {
      // Only going over the limit clears the tree, so styles that fit are always reused.
      if (++size > CACHE_LIMIT) properties = undefined;
      node.result = create(...styles);
    }
    return node.result;
  };
}

// Equal styles can carry different extracted defaults. This step also
// separates a variant selection from the override that follows it.
function stepStyle<T>(node: CacheNode<T>, style: TokenamiCSSResult): CacheNode<T> {
  const forwarded = runtime.cache.get(style);
  const next = node.step(RUNTIME_KEY, forwarded);
  return stepValues(next, style);
}

function stepValues<T>(node: CacheNode<T>, values: TokenamiCSSResult): CacheNode<T> {
  let next = node;
  for (const key in values) next = next.step(key, values[key]);
  return next;
}

// Store the first key/value pair directly. Only prefixes shared by
// different pairs need maps for the remaining branches.
class CacheNode<T> {
  key?: string | symbol;
  value?: unknown;
  child?: CacheNode<T>;
  // Only allocate these fields on forks and completed paths.
  declare branches?: Record<string | symbol, Map<unknown, CacheNode<T>>>;
  declare result?: T;

  step(key: string | symbol, value: unknown): CacheNode<T> {
    if (this.key === key && this.value === value) return this.child!;
    // Leave NaN to the map, where repeated NaN values compare equal.
    if (!this.child && value === value) {
      this.key = key;
      this.value = value;
      return (this.child = new CacheNode());
    }
    const branches: NonNullable<typeof this.branches> = (this.branches ??= Object.create(null));
    const values = (branches[key] ??= new Map<unknown, CacheNode<T>>());
    let next = values.get(value);
    if (!next) values.set(value, (next = new CacheNode()));
    return next;
  }
}

/* -------------------------------------------------------------------------------------------------
 * runtime
 * -----------------------------------------------------------------------------------------------*/

// Apps and design systems can load separate builds. Keep the shared Runtime
// and Entry field names unmangled and bump this key if their shapes diverge.
const RUNTIME_KEY = Symbol.for('@tokenami/css.v7');

// One config and forwarding protocol across copies in the app and design system.
const runtime: Runtime = ((globalThis as { [RUNTIME_KEY]?: Runtime })[RUNTIME_KEY] ??= {
  properties: new Map(),
  cache: new WeakMap(),
  components: new WeakMap(),
  variantNames: new WeakMap(),
});

// An older copy may have created the runtime without this map.
runtime.variantNames ??= new WeakMap();

type Runtime = Pick<Tokenami.Config['system'], 'aliases'> & {
  properties: Map<string, ParsedProperty[]>;
  cache: WeakMap<object, Entry>;
  components: WeakMap<object, (selected?: TokenamiCSSResult) => Entry>;
  variantNames: WeakMap<object, ReadonlySet<string>>;
};

type Entry = {
  props: Props;
  classes: string[];
  composed: TokenamiCSSResult;
  result?: ComponentResult;
  external?: string;
  joined?: ComponentResult;
};

/* -------------------------------------------------------------------------------------------------
 * Css
 * -----------------------------------------------------------------------------------------------*/

type Css<K extends ClassProp> = {
  <S extends object | undefined>(
    ...styles: [TokenamiOverride, ...TokenamiOverride[], S] & ForwardedStyle<S>
  ): Pick<Props, K | 'style'>;
  (...styles: TokenamiOverride[]): Pick<Props, K | 'style'>;
};

type Props = { className?: string; class?: string; style: TokenamiCSS };
type ClassProp = 'className' | 'class';
type Options<K extends ClassProp> = {
  /** The framework's element attribute, defaulting to className. */
  classProp?: K;
};

// return type purposfully isn't `TokenamiProperties` bcos frameworks limit the `style`
// types to `CSS.PropertiesHyphen` or `CSS.Properties` which doesn't include `--custom-properties`
type TokenamiCSS = { [_: symbol]: TokenamiProperties };
type TokenamiCSSResult = Record<string, unknown>;
type TokenamiOverride = TokenamiProperties | TokenamiCSS | false | undefined;

// Framework style objects have optional properties. Inferred literals have required
// keys, so they still go through the regular Tokenami override checks.
type ForwardedStyle<S> = [S] extends [object | undefined]
  ? {} extends S
    ? unknown
    : never
  : never;

/* -------------------------------------------------------------------------------------------------
 * Composition
 * -----------------------------------------------------------------------------------------------*/

type Composition<T, K extends ClassProp> = {
  <P extends object>(...args: ComponentArgs<T, ForwardedProps<P, K>>): ComponentResult;
  <P extends object = {}>(...args: ComponentArgs<T, P & ComponentProps<K>>): ComponentResult;
};

type ComponentArgs<T, P> = keyof T extends never
  ? [props?: P]
  : [variants?: Selection<T>, props?: P];
type ComponentProps<K extends ClassProp> = {
  style?: TokenamiOverride;
} & Partial<Record<K, string | null | false>>;
type ComponentResult = readonly [className: string | undefined, style: TokenamiCSS];
type ForwardedProps<P, K extends ClassProp> = P &
  Partial<Record<K, string | null | false>> &
  (P extends { style?: infer S } ? ForwardedStyle<S> : never);

type ComposeInput = ComposeInputWithVariants<unknown>;
type ComposeInputWithVariants<T> = TokenamiProperties & {
  includes?: (Composition<any, ClassProp> | Composition<unknown, ClassProp> | Props)[];
  variants?: VariantsConfig<T>;
};

type Variants<T> = T extends Composition<infer V, ClassProp> ? Selection<V> : {};
type VariantStyles = Record<string, Record<string, TokenamiProperties>>;
type VariantsConfig<T> = { [K in keyof T]: { [V in keyof T[K]]: TokenamiProperties } };
type Selection<C> = undefined extends C ? {} : { [V in keyof C]?: VariantValue<keyof C[V]> };
type VariantValue<T> = VariantNumber<VariantBoolean<T>>;
type VariantNumber<T> = T extends `${infer N extends number}` ? N : T;
type VariantBoolean<T> = T extends 'true' | 'false' ? boolean : T;

/* ---------------------------------------------------------------------------------------------- */

const css = /* @__PURE__ */ createCss({});

export { createCss, css };
export type { TokenamiCSS, Variants };
