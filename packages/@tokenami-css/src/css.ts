import type { TokenamiProperties } from 'tokenami';
import * as Tokenami from '@tokenami/config';

declare const __DEV__: boolean;

// Apps and design systems can load separate builds. Keep the shared Runtime
// and Entry field names unmangled and bump this key if their shapes diverge.
const runtimeKey = Symbol.for('@tokenami/css.v7');
const cacheLimit = 1500;
// Selections often include fresh props, which the cache would otherwise retain.
const selectionLimit = 750;

// return type purposfully isn't `TokenamiProperties` bcos frameworks limit the `style`
// types to `CSS.PropertiesHyphen` or `CSS.Properties` which doesn't include `--custom-properties`
type TokenamiCSS = { [_: symbol]: TokenamiProperties };
type TokenamiCSSResult = Record<string, unknown>;
type TokenamiOverride = TokenamiProperties | TokenamiCSS | false | undefined;
type VariantsConfig<T> = { [K in keyof T]: { [V in keyof T[K]]: TokenamiProperties } };
type VariantNumber<T> = T extends `${infer N extends number}` ? N : T;
type VariantBoolean<T> = T extends 'true' | 'false' ? boolean : T;
type VariantValue<T> = VariantNumber<VariantBoolean<T>>;
type Selection<C> = undefined extends C ? {} : { [V in keyof C]?: VariantValue<keyof C[V]> };
type ParsedProperty = [
  property: Tokenami.TokenProperty,
  baseProperty: Tokenami.TokenProperty | undefined,
  longhands: Tokenami.TokenProperty[]
];

/* -------------------------------------------------------------------------------------------------
 * getProperties
 * -----------------------------------------------------------------------------------------------*/

const isProperty = (key: string) => /^--[^-]/.test(key);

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

/* -------------------------------------------------------------------------------------------------
 * memoize
 * -----------------------------------------------------------------------------------------------*/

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

function memoize<A extends unknown[], T extends object>(
  create: (...styles: A) => T,
  selectionOnly = false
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
      const style = arguments[i] as TokenamiCSSResult;
      if (!style) continue;
      // Equal styles can carry different extracted defaults. This step also
      // separates a variant selection from the override that follows it.
      if (!selectionOnly) {
        const forwarded = cache.get(style);
        node = node.step(runtimeKey, forwarded);
      }
      for (const key in style) node = node.step(key, style[key]);
    }
    if (!node.result) {
      // Only going over the limit clears the tree, so styles that fit are always reused.
      if (++size > (selectionOnly ? selectionLimit : cacheLimit)) properties = undefined;
      node.result = create(...styles);
    }
    return node.result;
  };
}

/* ---------------------------------------------------------------------------------------------- */

type ClassProp = 'className' | 'class';
type Props = { className?: string; class?: string; style: TokenamiCSS };
type Options<K extends ClassProp> = {
  /** The framework's element attribute, defaulting to className. */
  classProp?: K;
};
// Framework style objects have optional properties. Inferred literals have required
// keys, so they still go through the regular Tokenami override checks.
type ForwardedStyle<S> = [S] extends [object | undefined] ? ({} extends S ? unknown : never) : never;
type ForwardedProps<P, K extends ClassProp> = P &
  Partial<Record<K, string | null | false>> &
  (P extends { style?: infer S } ? ForwardedStyle<S> : never);
type Css<K extends ClassProp> = {
  <S extends object | undefined>(
    ...styles: [TokenamiOverride, ...TokenamiOverride[], S] & ForwardedStyle<S>
  ): Pick<Props, K | 'style'>;
  (...styles: TokenamiOverride[]): Pick<Props, K | 'style'>;
};
type ComponentProps<K extends ClassProp> = {
  style?: TokenamiOverride;
} & Partial<Record<K, string | null | false>>;
type ComponentResult = readonly [className: string | undefined, style: TokenamiCSS];
type ComponentArgs<T, P> = keyof T extends never
  ? [props?: P]
  : [variants?: Selection<T>, props?: P];
type Composition<T, K extends ClassProp> = {
  <P extends object>(...args: ComponentArgs<T, ForwardedProps<P, K>>): ComponentResult;
  <P extends object = {}>(...args: ComponentArgs<T, P & ComponentProps<K>>): ComponentResult;
};
type ComposeInput = ComposeInputWithVariants<unknown>;
type ComposeInputWithVariants<T> = TokenamiProperties & {
  includes?: (Composition<any, ClassProp> | Composition<unknown, ClassProp> | Props)[];
  variants?: VariantsConfig<T>;
};

export type Variants<T> = T extends Composition<infer V, ClassProp> ? Selection<V> : {};
export type { TokenamiCSS };

type Entry = {
  props: Props;
  classes: string[];
  composed: TokenamiCSSResult;
  result?: ComponentResult;
  external?: string;
  joined?: ComponentResult;
};
type Runtime = Pick<Tokenami.Config, 'aliases'> & {
  properties: Map<string, ParsedProperty[]>;
  cache: WeakMap<object, Entry>;
  components: WeakMap<object, (selected?: object) => Entry>;
};

// One config and forwarding protocol across copies in the app and design system.
const runtime: Runtime = ((globalThis as { [runtimeKey]?: Runtime })[runtimeKey] ??= {
  properties: new Map(),
  cache: new WeakMap(),
  components: new WeakMap(),
});
const { cache, components } = runtime;

// Class IDs depend only on the resolved property, regardless of aliases.
const utilityIds: Record<string, string> = Object.create(null);
const joinClasses = (classes: string[]) => [...new Set(classes)].join(' ');

// A lazy library can supply a subset of the aliases the app already composed.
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

export function createCss<K extends ClassProp = 'className'>(
  config: Pick<Tokenami.Config, 'aliases'> | null,
  options?: Options<K>
) {
  const classProp = options?.classProp ?? 'className';
  const aliases = config && 'aliases' in config ? resolveAliases(config.aliases) : runtime.aliases;
  if (aliases !== runtime.aliases) {
    runtime.aliases = aliases;
    // Replacing the map invalidates cached styles and selections in every copy.
    runtime.properties = new Map();
  }

  function resolve(
    styles: TokenamiOverride[],
    seed?: Partial<Entry>,
    defaults?: TokenamiCSSResult
  ): Entry {
    const classes = [...(seed?.classes ?? [])];
    const composed: TokenamiCSSResult = { ...seed?.composed };
    const result: TokenamiCSSResult = { ...seed?.props?.style };

    function apply(style: TokenamiCSSResult, extract?: boolean) {
      for (const key in style) {
        const value = style[key];
        const properties = getProperties(key);
        for (const [property, baseProperty, longhands] of properties) {
          if (value !== undefined) {
            for (const longhand of longhands) {
              // Deleting a missing key is slow, and most longhands are never set.
              if (longhand in result) delete result[longhand];
              // Deleting an inline longhand would expose a component default again.
              // Mask it with initial so var() falls back to the new shorthand's layer.
              if (composed[longhand] !== undefined) result[longhand] = 'initial';
            }
          }
          // An earlier inline include must not beat this extracted default, and a
          // masked longhand must follow its shorthand when the style is forwarded.
          const isSuperseded = property in result && (extract || result[property] === 'initial');
          if (isSuperseded) delete result[property];
          // The stylesheet supplies the first default. Keep conflicts inline
          // because include order can differ from stylesheet order.
          const isFirstDefault = extract && property[0] === '-' && composed[property] === undefined;
          if (isFirstDefault) {
            composed[property] = value;
          } else {
            result[property] = baseProperty ? Tokenami.parseValue(value, baseProperty) : value;
          }
        }
      }
    }

    for (const style of styles) {
      if (!style) continue;
      const forwarded = cache.get(style);
      if (forwarded) {
        classes.push(...forwarded.classes);
        apply(forwarded.composed, true);
      }
      apply(style as TokenamiCSSResult, style === defaults);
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
    cache.set(props.style, entry);
    return entry;
  }

  const css: Css<K> = memoize((...styles: TokenamiOverride[]) => resolve(styles).props);

  // Check both to exclude `any` (accepts unknown) and disjoint unions (no shared keys).
  function compose<T>(
    input: [unknown, keyof T] extends [T, never] ? ComposeInput : ComposeInputWithVariants<T>
  ): Composition<T, K>;
  function compose<T>(input: ComposeInputWithVariants<T>): Composition<T, K> {
    const { variants, includes = [], ...defaults } = input;
    // Wrappers omit the extracted defaults needed for overrides.
    if (__DEV__ && includes.some((item) => typeof item === 'function' && !components.has(item))) {
      throw new TypeError(
        'Pass composed styles directly to includes without wrapping them in a function.'
      );
    }
    const hasVariants = Object.keys(variants ?? {}).length;
    // Match the CLI once per definition. The resolver uses the defaults to
    // mask overridden longhands without putting the values back inline.
    const classes = Object.keys(defaults).length ? [Tokenami.generateClassName(defaults)] : [];

    // Includes can read selection keys that the outer component doesn't declare.
    const select = memoize((selected?: object) => {
      // Prototype getters are not part of the cache key.
      const choices: Record<string, any> = { ...selected };
      const inputs: TokenamiOverride[] = includes.map((item) =>
        typeof item === 'function' ? components.get(item)!(choices).props.style : item.style
      );
      inputs.push(defaults);
      for (const key in variants) {
        inputs.push((variants[key] as Record<string, TokenamiProperties>)[choices[key]]);
      }
      return resolve(inputs, { classes }, defaults);
    }, true);
    const override = memoize((selected: object | undefined, style: TokenamiOverride) => {
      const selection = select(selected);
      return resolve([style], selection);
    });

    function render(selected?: object, props?: ComponentProps<ClassProp>): ComponentResult {
      const style = props?.style;
      const external: string | null | false | undefined = props?.[classProp];
      const entry = style ? override(selected, style) : select(selected);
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
    const component: typeof render = hasVariants ? render : (props) => render(undefined, props);
    components.set(component, select);
    return component;
  }

  return Object.assign(css, { compose });
}

export const css = /* @__PURE__ */ createCss({});
