import type { TokenamiProperties } from 'tokenami';
import * as Tokenami from '@tokenami/config';

declare const __DEV__: boolean;

// Apps and design systems can load separate builds. Keep the shared Runtime
// and Entry field names unmangled and bump this key if their shapes diverge.
const runtimeKey = Symbol.for('@tokenami/css.v7');
const cacheLimit = 750;

// return type purposfully isn't `TokenamiProperties` bcos frameworks limit the `style`
// types to `CSS.PropertiesHyphen` or `CSS.Properties` which doesn't include `--custom-properties`
type TokenamiCSS = { [_: symbol]: TokenamiProperties };
type TokenamiCSSResult = Record<string, any>;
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
        Tokenami.getLonghands(name).map(scoped),
      ]);
    }
    runtime.properties.set(key, properties);
  }
  return properties;
}

/* -------------------------------------------------------------------------------------------------
 * memoize
 * -----------------------------------------------------------------------------------------------*/

// Alternate levels of the tree hold keys and values, in the order they were
// written. Reading them on every call lets callers pass fresh or mutated objects.
type CacheNode = Map<unknown, any>;

function step(node: CacheNode, key: unknown): CacheNode {
  let next = node.get(key);
  if (!next) node.set(key, (next = new Map()));
  return next;
}

function memoize<A extends unknown[], T>(resolve: (...styles: A) => T) {
  let properties: Runtime['properties'];
  let root: CacheNode;
  let size = 0;

  return (...styles: A): T => {
    // Start again when the aliases change or the tree is full.
    if (properties !== runtime.properties || size === cacheLimit) {
      properties = runtime.properties;
      root = new Map();
      size = 0;
    }
    let node = root;
    for (const style of styles as TokenamiCSSResult[]) {
      if (!style) continue;
      // Equal styles can carry different extracted defaults. This step also
      // separates a variant selection from the override that follows it.
      node = step(node, cache.get(style));
      for (const key in style) node = step(step(node, key), style[key]);
    }
    if (!node.has(cache)) {
      size++;
      node.set(cache, resolve(...styles));
    }
    return node.get(cache);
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
};
type Runtime = Pick<Tokenami.Config, 'aliases'> & {
  properties: Map<string, ParsedProperty[]>;
  cache: WeakMap<object, Entry>;
  components: WeakMap<object, (selected?: {}) => Props>;
};

// One config and forwarding protocol across copies in the app and design system.
const runtime: Runtime = ((globalThis as any)[runtimeKey] ??= {
  properties: new Map(),
  cache: new WeakMap(),
  components: new WeakMap(),
});
const { cache, components } = runtime;

const joinClasses = (classes: string[]) => [...new Set(classes)].join(' ');

// A lazy library can supply a subset of the aliases the app already composed.
function resolveAliases(incoming: Tokenami.Aliases | undefined) {
  const current = runtime.aliases;
  if (!current || !incoming) return incoming;
  const keys = Object.keys(incoming);
  const names = Object.keys(current);
  if (keys.length < names.length && keys.every((key) => key in current)) return current;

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
        for (const [property, baseProperty, longhands] of getProperties(key)) {
          if (value !== undefined) {
            for (const longhand of longhands) {
              delete result[longhand];
              // Deleting an inline longhand would expose a component default again.
              // Mask it with initial so var() falls back to the new shorthand's layer.
              if (composed[longhand] !== undefined) result[longhand] = 'initial';
            }
          }
          // Reinsert a masked longhand after its shorthand for forwarded styles.
          if (extract || result[property] === 'initial') delete result[property];
          // The stylesheet supplies the first default. Keep conflicts inline
          // because include order can differ from stylesheet order.
          if (extract && property[0] === '-' && composed[property] === undefined) {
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
      apply(style, style === defaults);
    }

    // Only extracted component classes need forwarding. Utility classes follow
    // the surviving longhands after all aliases and overrides have resolved.
    const ids = [...classes];
    for (const key in result) {
      const value = result[key];
      if (!value || !isProperty(key)) continue;
      if (composed[key] === undefined) ids.push(Tokenami.parsedPropertyClass(key));
      // Pair with the explicit WebKit rollback in createSheet. Only the CLI
      // knows which logical shorthands have an extracted declaration.
      else if (value === 'initial' && Tokenami.needsLogicalReset(key)) {
        ids.push(Tokenami.parsedResetClass(key));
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
    const select = memoize((selected?: {}) => {
      // Prototype getters are not part of the cache key.
      const choices: Record<string, any> = { ...selected };
      const inputs: TokenamiOverride[] = includes.map((item) =>
        typeof item === 'function' ? components.get(item)!(choices).style : item.style
      );
      inputs.push(defaults);
      for (const key in variants) {
        inputs.push((variants[key] as Record<string, TokenamiProperties>)[choices[key]]);
      }
      return resolve(inputs, { classes }, defaults);
    });
    const override = memoize((selected: {}, style: TokenamiOverride) =>
      resolve([style], select(selected))
    );

    function component(
      selected: Selection<T> | ComponentProps<ClassProp> = {},
      props?: ComponentProps<ClassProp>
    ): ComponentResult {
      if (!hasVariants) {
        props = selected as ComponentProps<ClassProp>;
        selected = {};
      }
      const style = props?.style;
      const external: string | undefined = props?.[classProp] || undefined;
      const entry = style ? override(selected, style) : select(selected);
      const result = (entry.result ??= [entry.props[classProp], entry.props.style]);
      if (!external) return result;
      const className = result[0] ? result[0] + ' ' + external : external;
      // A caller passing css() already supplied the classes for its style.
      return [style ? joinClasses(className.split(' ')) : className, result[1]];
    }
    components.set(component, (selected) => select(selected).props);
    return component;
  }

  return Object.assign(css, { compose });
}

export const css = /* @__PURE__ */ createCss({});
