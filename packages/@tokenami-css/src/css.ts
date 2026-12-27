import type { TokenamiProperties } from 'tokenami';
import * as Tokenami from '@tokenami/config';

declare const __DEV__: boolean;

// Apps and design systems can load separate builds. Keep the shared Runtime
// and Entry field names unmangled and bump this key if their shapes diverge.
const runtimeKey = Symbol.for('@tokenami/css.v6');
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
  baseProperty: Tokenami.TokenProperty,
  overrides: Tokenami.TokenProperty[],
  id: string
];

/* -------------------------------------------------------------------------------------------------
 * getProperties
 * -----------------------------------------------------------------------------------------------*/

function getProperties(key: string): ParsedProperty[] | null {
  let properties = runtime.properties.get(key);
  if (properties !== undefined) return properties;

  properties = null;
  if (/^--[^-]/.test(key)) {
    const [scope, alias] = Tokenami.splitPropertyAlias(key);
    const names = Tokenami.getCSSPropertiesForAlias(alias, runtime.aliases);
    properties = names.map<ParsedProperty>((name) => {
      const escaped = Tokenami.escapeProperty(name);
      const property = (scope + escaped) as Tokenami.TokenProperty;
      return [
        property,
        `--${escaped}`,
        getLonghands(name).map((key) => (scope + key) as Tokenami.TokenProperty),
        Tokenami.parsedPropertyClass(property),
      ];
    });
  }
  runtime.properties.set(key, properties);
  return properties;
}

// Cache unprefixed descendants once per shorthand, across selectors and css
// instances. The shared config map must keep its direct edges for layer ordering.
const longhands = new Map<string, string[]>();
function getLonghands(name: string): string[] {
  const cached = longhands.get(name);
  if (cached) return cached;
  const parts = Tokenami.shorthandParts.get(name);
  if (!parts) return [];
  const keys = new Set<string>();
  for (const part of parts.split(' ')) {
    const key = part[0] === '-' ? name + part : part;
    keys.add(key);
    for (const child of getLonghands(key)) keys.add(child);
  }
  const result = [...keys];
  longhands.set(name, result);
  return result;
}

// Each edge is one ordered key/value pair. A single successor only needs
// fields on the node. Allocate Maps when a different pair shares this prefix.
class CacheNode<T> {
  key?: string | symbol;
  value?: unknown;
  child?: CacheNode<T>;
  branches?: Map<string | symbol, Map<unknown, CacheNode<T>>>;
  result?: T;

  step(key: string | symbol, value: unknown, write: boolean): CacheNode<T> {
    if (this.key === key && this.value === value) return this.child!;
    let values = this.branches?.get(key);
    let next = values?.get(value);
    if (next || !write) return next || empty;
    next = new CacheNode();
    if (!this.child) {
      this.key = key;
      this.value = value;
      this.child = next;
    } else {
      if (!values) (this.branches ??= new Map()).set(key, (values = new Map()));
      values.set(value, next);
    }
    return next;
  }

  walk(style: TokenamiCSSResult | undefined, write: boolean) {
    let node: CacheNode<T> = this;
    for (let key in style) node = node.step(key, style[key], write);
    return node;
  }
}

const empty = new CacheNode<never>();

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
  ids: Record<string, string | undefined>;
  composed?: TokenamiCSSResult;
  sources?: TokenamiOverride[];
  replay?: () => TokenamiCSS;
};
type Runtime = Pick<Tokenami.Config, 'aliases'> & {
  properties: Map<string, ParsedProperty[] | null>;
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

// A lazy library can supply a subset of the aliases the app already composed.
function resolveAliases(incoming: Tokenami.Aliases | undefined) {
  const current = runtime.aliases;
  if (!current || !incoming || incoming === current) return incoming;
  const keys = Object.keys(incoming);
  const names = Object.keys(current);
  if (keys.length < names.length && keys.every((key) => Object.hasOwn(current, key))) {
    return current;
  }

  if (__DEV__) {
    const missing = names.find((key) => !Object.hasOwn(incoming, key));
    if (missing !== undefined) {
      const added = keys.find((key) => !Object.hasOwn(current, key));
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

  // Keep two generations like createLRUCache. A previous-generation hit is promoted
  // by reference. Reads must never grow the old tree.
  function memoizeStyles(base?: Entry) {
    let properties = runtime.properties;
    let root = new CacheNode<Props>();
    let previous: CacheNode<Props> | undefined;
    let size = 0;

    return (...styles: TokenamiOverride[]): Pick<Props, K | 'style'> => {
      if (properties !== runtime.properties) {
        properties = runtime.properties;
        root = new CacheNode();
        previous = undefined;
        size = 0;
      }
      let node = lookup(root, styles, true);
      if (base && node === root) return base.props;
      if (!node.result) {
        const result =
          (previous && lookup(previous, styles, false).result) || resolve(styles, base).props;
        if (size === cacheLimit) {
          previous = root;
          root = new CacheNode();
          node = lookup(root, styles, true);
          size = 0;
        }
        size++;
        node.result = result;
      }
      return node.result;
    };
  }

  function lookup(node: CacheNode<Props>, styles: TokenamiOverride[], write: boolean) {
    const root = node;
    for (const style of styles) {
      if (!style) continue;
      // Preserve argument boundaries for replaying includes after a config change.
      const forwarded = cache.get(style);
      if (forwarded || node !== root) node = node.step(runtimeKey, forwarded, write);
      // Still read public keys and values on every call, including fresh inline objects.
      node = node.walk(style, write);
    }
    return node;
  }

  function resolve(
    styles: TokenamiOverride[],
    seed?: Entry,
    defaults?: TokenamiCSSResult,
    base?: string
  ): Entry {
    const classes = seed ? seed.classes.slice() : base ? [base] : [];
    const result: TokenamiCSSResult = { ...seed?.props.style };
    let composed = seed?.composed;
    const names: Entry['ids'] = { ...seed?.ids };

    let removed = false;
    function remove(key: string) {
      if (key in result) {
        delete result[key];
        removed = true;
      }
    }

    function apply(style: TokenamiCSSResult, extracted?: TokenamiCSSResult) {
      for (let key in style) {
        let value = style[key];
        let properties = getProperties(key);
        if (!properties) {
          // The stylesheet supplies the first default. Keep conflicts inline
          // because include order can differ from stylesheet order.
          if (extracted && Tokenami.isCustomVariable(key) && extracted[key] === undefined) {
            remove(key);
            extracted[key] = value;
          } else result[key] = value;
          continue;
        }
        for (let [property, baseProperty, overrides, id] of properties) {
          names[property] = id;
          // Deleting an inline longhand would expose a component default again.
          // Mask it with initial so var() falls back to the new shorthand's layer.
          if (value !== undefined) {
            for (let longhand of overrides) {
              if (composed?.[longhand] !== undefined) result[longhand] = 'initial';
              else remove(longhand);
            }
          }
          if (extracted && extracted[property] === undefined) {
            // An earlier inline include would otherwise beat this extracted default.
            remove(property);
            extracted[property] = value;
          } else {
            // Reinsert a masked longhand after its shorthand for forwarded styles.
            if (result[property] === 'initial') remove(property);
            result[property] = Tokenami.parseValue(value, baseProperty);
          }
        }
      }
    }

    for (let i = 0; i < styles.length; i++) {
      const style = styles[i];
      if (!style) continue;
      const forwarded = cache.get(style);
      const source = style === defaults ? style : forwarded?.composed;
      if (source) {
        if (composed === seed?.composed) composed = { ...composed };
        apply(source, composed);
        if (style === defaults) continue;
      }
      if (forwarded) classes.push(...forwarded.classes);
      else if (!defaults) styles[i] = { ...style };
      apply(style);
    }

    // Only extracted component classes need forwarding. Utility classes follow
    // the surviving longhands after all aliases and overrides have resolved.
    const ids = classes.length > 1 ? [...new Set(classes)] : classes.slice();
    for (const key in result) {
      const value = result[key];
      if (value == null || value === '') continue;
      if (composed?.[key] !== undefined) {
        // Pair with the explicit WebKit rollback in createSheet. Only the CLI
        // knows which logical shorthands have an extracted declaration.
        if (value === 'initial' && Tokenami.needsLogicalReset(key)) {
          ids.push(Tokenami.parsedResetClass(key));
        }
        continue;
      }
      const id = names[key];
      if (id) ids.push(id);
    }
    // Copy after deletes so repeated reads of the cached style stay fast.
    const style = removed ? { ...result } : result;
    const props: Props = { style: style as TokenamiCSS };
    if (ids.length) props[classProp] = ids.join(' ');
    const entry: Entry = { props, classes, composed, ids: names };
    // Replay the chosen variant styles without retaining the caller's selection.
    if (defaults) {
      entry.replay = () => resolve(styles.map(refresh), undefined, defaults, base).props.style;
    } else {
      if (seed) styles.unshift(seed.props.style);
      entry.sources = styles;
    }
    cache.set(style, entry);
    return entry;
  }

  const css: Css<K> = memoizeStyles();

  function refresh(style: TokenamiOverride): TokenamiOverride {
    if (!style) return style;
    const entry = cache.get(style);
    if (entry?.replay) return entry.replay();
    return entry?.sources ? css(...entry.sources.map(refresh)).style : style;
  }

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
    const base = Object.keys(defaults).length ? Tokenami.generateClassName(defaults) : undefined;
    let properties = runtime.properties;
    type SelectionEntry = Entry & { result?: ComponentResult; override?: typeof css };
    let selections = new CacheNode<SelectionEntry>();
    let size = 0;

    function select(selected?: Record<string, unknown>): SelectionEntry {
      if (properties !== runtime.properties) {
        properties = runtime.properties;
        selections = new CacheNode();
        size = 0;
      }
      // Includes can read selection keys that the outer component doesn't declare.
      let node = selections.walk(selected, true);
      if (!node.result) {
        if (size === cacheLimit) {
          selections = new CacheNode();
          node = selections.walk(selected, true);
          size = 0;
        }
        size++;
        // Match CacheNode.walk: prototype getters are not part of the cache key.
        const choices: Record<string, unknown> = Object.create(null);
        for (const key in selected) choices[key] = selected[key];
        const inputs: TokenamiOverride[] = includes.map((item) => {
          if (typeof item === 'function') return components.get(item)!(choices).style;
          return refresh(item.style);
        });
        if (base) inputs.push(defaults);
        for (const key in variants) {
          const choice = choices[key];
          if (choice === undefined) continue;
          const group = variants[key];
          const value = group[choice as keyof typeof group];
          if (value) inputs.push(value);
        }
        node.result = resolve(inputs, undefined, defaults, base);
      }
      return node.result;
    }

    function component(
      selected?: Selection<T>,
      props?: ComponentProps<ClassProp>
    ): ComponentResult {
      if (!hasVariants) {
        props = selected as ComponentProps<ClassProp>;
        selected = undefined;
      }
      const entry = select(selected);
      const override = props?.style;
      let external: string | undefined = props?.[classProp] || undefined;
      if (!override && !external) {
        return (entry.result ??= [entry.props[classProp], entry.props.style]);
      }

      const resolved: Props = override
        ? (entry.override ??= memoizeStyles(entry))(override)
        : entry.props;
      // A caller passing css() already supplied the classes for its style.
      if (override && external) {
        const previous = cache.get(override)?.props[classProp];
        if (previous === external) external = undefined;
        else if (previous && external.startsWith(previous + ' ')) {
          external = external.slice(previous.length + 1);
        }
      }
      const generated = resolved[classProp];
      const className = generated && external ? generated + ' ' + external : generated || external;
      return [className, resolved.style];
    }
    components.set(component, (selected) => select(selected).props);
    return component;
  }

  return Object.assign(css, { compose });
}

export const css = /* @__PURE__ */ createCss({});
