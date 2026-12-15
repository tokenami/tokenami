import type { TokenamiProperties } from 'tokenami';
import * as Tokenami from '@tokenami/config';

const runtimeKey = Symbol.for('@tokenami/css.runtime');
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
  overrides: Tokenami.TokenProperty[]
];

/* -------------------------------------------------------------------------------------------------
 * createCss
 * -----------------------------------------------------------------------------------------------*/

type CreateCssOptions = {
  /**
   * When using arbitrary values, Tokenami will escape special characters. Some frameworks
   * automatically escape so this would result in double-escaping. In that case, switch this
   * off to hand over to your framework. It configures every Tokenami css instance in the
   * current runtime.
   *
   * @default true
   */
  escapeSpecialChars?: boolean;
};

type RuntimeConfig = Pick<Tokenami.Config, 'aliases'> & CreateCssOptions;
/* -------------------------------------------------------------------------------------------------
 * getProperties
 * -----------------------------------------------------------------------------------------------*/

function getProperties(key: string): ParsedProperty[] | null {
  let cached = runtime.properties.get(key);
  if (cached !== undefined) return cached;

  let properties: ParsedProperty[] | null = null;
  if (/^--[^-]/.test(key)) {
    // Only the last segment is needed. Ignore underscores inside arbitrary selectors.
    let alias = key
      .slice(2)
      .split(/_(?![^{}]*})/)
      .pop()!;
    let prefix = key.slice(0, -alias.length);
    properties = (runtime.aliases?.[alias] || [alias]).map((name) => {
      let property = Tokenami.parseProperty((prefix + name) as Tokenami.TokenProperty, runtime);
      let base = prefix === '--' ? property : Tokenami.parseProperty(`--${name}`, runtime);
      let scope = property.slice(0, -name.length);
      let overrides = getLonghands(name).map((key) => (scope + key) as Tokenami.TokenProperty);
      return [property, base, overrides];
    });
  }
  runtime.properties.set(key, properties);
  return properties;
}

// Cache unprefixed descendants once per shorthand, across selectors and css
// instances. The shared config map must keep its direct edges for layer ordering.
const longhands = new Map<string, string[]>();
function getLonghands(name: string): string[] {
  let cached = longhands.get(name);
  if (cached) return cached;
  let nested = Tokenami.mapShorthandToLonghands.get(name as any);
  if (!nested) return [];
  let keys = new Set<string>();
  for (let key of nested) {
    keys.add(key);
    for (let child of getLonghands(key)) keys.add(child);
  }
  let result = [...keys];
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
type Options<K extends ClassProp> = CreateCssOptions & {
  /** The framework's element attribute, defaulting to className. */
  classProp?: K;
};
type ForwardedProps<K extends ClassProp> = {
  style?: TokenamiOverride;
} & Partial<Record<K, string | null | false>>;
type ComposedProps<P, K extends ClassProp> = P extends unknown
  ? Omit<P, K | 'style'> & Pick<Props, K | 'style'>
  : never;
type ComponentArgs<T, P> = keyof T extends never
  ? [props?: P]
  : [variants?: Selection<T>, props?: P];
type Composition<T, K extends ClassProp> = {
  <P extends object = {}>(...args: ComponentArgs<T, P & ForwardedProps<K>>): ComposedProps<P, K>;
};
type Input<T> = TokenamiProperties & {
  includes?: (Composition<any, ClassProp> | Composition<unknown, ClassProp> | Props)[];
  variants?: VariantsConfig<T>;
};

export type Variants<T> = T extends Composition<infer V, ClassProp> ? Selection<V> : {};
export type { TokenamiCSS };

type PropertySet = { id: string; keys?: string[] };

// Design system and app copies must agree on how to identify forwarded groups.
type Entry = {
  props: Props;
  sets: PropertySet[];
  composed?: TokenamiCSSResult;
  sources?: TokenamiOverride[];
};
type Runtime = RuntimeConfig & {
  properties: Map<string, ParsedProperty[] | null>;
  shapes: CacheNode<PropertySet | null>;
  count: number;
  cache: WeakMap<object, Entry>;
  components: WeakMap<object, (selected?: {}) => Props>;
};

// One config and forwarding protocol across copies in the app and design system.
const runtime: Runtime = ((globalThis as any)[runtimeKey] ??= {
  escapeSpecialChars: true,
  properties: new Map(),
  shapes: new CacheNode(),
  count: 0,
  cache: new WeakMap(),
  components: new WeakMap(),
});
const { cache, components } = runtime;

function resetShapes() {
  runtime.shapes = new CacheNode();
  runtime.count = 0;
}

// Values can change on every render while the property names stay the same.
function propertySet(input: TokenamiCSSResult): PropertySet | null {
  let node = runtime.shapes;
  for (const key in input) node = node.step(key, undefined, true);
  if (node.result !== undefined) return node.result;
  if (++runtime.count === cacheLimit) resetShapes();
  const names = new Set<string>();
  for (const key in input) {
    for (const [property, base] of getProperties(key) ?? []) {
      if (!Tokenami.inheritedProperties.has(base.slice(2))) names.add(property);
    }
  }
  const keys = [...names];
  return (node.result = keys.length
    ? { id: Tokenami.propertySetClass(Tokenami.propertySetKey(keys)), keys }
    : null);
}

export function createCss<K extends ClassProp = 'className'>(
  config: Pick<Tokenami.Config, 'aliases'>,
  options?: Options<K>
) {
  const classProp = options?.classProp ?? 'className';
  const aliases = 'aliases' in config ? config.aliases : runtime.aliases;
  const escape = options?.escapeSpecialChars ?? runtime.escapeSpecialChars;
  if (aliases !== runtime.aliases || escape !== runtime.escapeSpecialChars) {
    runtime.aliases = aliases;
    runtime.escapeSpecialChars = escape;
    // Replacing the map invalidates cached styles and selections in every copy.
    runtime.properties = new Map();
    resetShapes();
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
      if (base && !styles.length) return base.props;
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
    for (let style of styles) {
      if (!style) continue;
      // A merged object and two independent sets can have the same flat key/value sequence.
      const forwarded = cache.get(style);
      if (forwarded || node !== root) node = node.step(runtimeKey, forwarded, write);
      // Still read public keys and values on every call, including fresh inline objects.
      node = node.walk(style, write);
    }
    return node;
  }

  function resolve(styles: TokenamiOverride[], seed?: Entry, component?: PropertySet[]): Entry {
    const sets = seed ? seed.sets.slice() : component ?? [];
    const result: TokenamiCSSResult = { ...seed?.props.style };
    let composed = seed?.composed;

    function apply(style: TokenamiCSSResult, source?: TokenamiCSSResult) {
      for (let key in style) {
        let value = style[key];
        let properties = getProperties(key);
        if (!properties) {
          result[key] = value;
          continue;
        }
        for (let [property, baseProperty, overrides] of properties) {
          for (let longhand of overrides) {
            if (composed?.[longhand] !== undefined) result[longhand] = 'initial';
            else if (longhand in result) delete result[longhand];
          }
          if (
            (source === style || source?.[key] !== undefined) &&
            composed?.[property] === undefined
          ) {
            composed![property] = value;
          } else {
            result[property] = Tokenami.parseValue(value, baseProperty);
          }
        }
      }
    }

    for (const style of styles) {
      if (!style) continue;
      const forwarded = cache.get(style);
      if (forwarded) sets.push(...forwarded.sets);
      else {
        const set = propertySet(style);
        if (set) sets.push(set);
      }
      const defaults = forwarded?.composed;
      if (defaults) {
        if (composed === seed?.composed) composed = { ...composed };
        apply(defaults, defaults);
      }
      apply(style, defaults);
    }

    const ids = new Set<string>();
    // Keep masks separate so they cannot activate later groups sharing a longhand.
    let output = result;
    for (const { id, keys } of sets) {
      if (keys && !keys.some((key) => result[key] != null && result[key] !== '')) continue;
      ids.add(id);
      if (!keys) continue;
      for (const key of keys) {
        // Prevent a removed longhand from inheriting an ancestor's variable.
        if (result[key] == null || result[key] === '') {
          if (output === result) output = { ...result };
          output[key] = 'initial';
        }
      }
    }
    const props: Props = { style: output as TokenamiCSS };
    if (ids.size) props[classProp] = [...ids].join(' ');
    const entry: Entry = { props, sets, composed };
    // Utilities used by includes must be replayable after an app config change.
    if (!seed && !component)
      entry.sources = styles.map((input) => (input && !cache.has(input) ? { ...input } : input));
    cache.set(output, entry);
    return entry;
  }

  const css = memoizeStyles();

  function refresh(style: TokenamiOverride): TokenamiOverride {
    const sources = style && cache.get(style)?.sources;
    return sources ? css(...sources.map(refresh)).style : style;
  }

  function compose<T>(input: Input<T>): Composition<T, K> {
    const { variants, includes = [], ...defaults } = input;
    const hasVariants = variants && Object.keys(variants).length;
    // Match the CLI once per definition. The resolver uses the defaults to
    // mask overridden longhands without putting the values back inline.
    const base = {} as TokenamiCSS;
    const componentSets: PropertySet[] = [];
    if (Object.keys(defaults).length) {
      componentSets.push({ id: Tokenami.generateClassName(defaults) });
      cache.set(base, { props: { style: base }, sets: [], composed: defaults });
    }
    let properties = runtime.properties;
    let selections = new CacheNode<typeof css>();

    function run(selected?: Selection<T>, override?: TokenamiOverride): Props {
      // Rebuild includes with the current selection, never a retained caller object.
      if (properties !== runtime.properties) {
        properties = runtime.properties;
        selections = new CacheNode();
      }
      const node = selections.walk(selected, true);
      if (!node.result) {
        const inputs: TokenamiOverride[] = includes.map((item) => {
          if (typeof item === 'function') return components.get(item)!(selected).style;
          return refresh(item.style);
        });
        if (componentSets.length) inputs.push(base);
        for (const key in selected) {
          const group = variants?.[key as keyof T];
          const value = group?.[selected[key] as keyof typeof group];
          if (value) inputs.push(value);
        }
        node.result = memoizeStyles(resolve(inputs, undefined, componentSets.slice()));
      }
      return override ? node.result(override) : node.result();
    }

    function component<P extends object = {}>(
      ...args: ComponentArgs<T, P & ForwardedProps<K>>
    ): ComposedProps<P, K>;
    function component(selected?: Selection<T>, props?: ForwardedProps<ClassProp>) {
      // Never pass arbitrary element props through the variant cache.
      if (!hasVariants) {
        props = selected as ForwardedProps<ClassProp>;
        selected = undefined;
      }
      if (!props) return run(selected);

      // Only style resolution is cached. Never retain the caller's other props.
      const forwarded = { ...props };
      const override = forwarded.style;
      const resolved = run(selected, override);
      let external = forwarded[classProp];
      // A forwarded result already carries the classes for its style groups.
      if (override && external) {
        const previous = cache.get(override)?.props[classProp];
        if (previous === external) external = undefined;
        else if (previous && external.startsWith(previous + ' ')) {
          external = external.slice(previous.length + 1);
        }
      }
      const generated = resolved[classProp];
      if (generated || classProp in forwarded) {
        forwarded[classProp] =
          generated && external ? generated + ' ' + external : generated || external || undefined;
      }
      forwarded.style = resolved.style;
      return forwarded;
    }
    components.set(component, run);
    return component;
  }

  return Object.assign(css, { compose });
}

export const css = /* @__PURE__ */ createCss({});
