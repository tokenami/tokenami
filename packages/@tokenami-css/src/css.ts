import type { TokenamiProperties } from 'tokenami';
import * as Tokenami from '@tokenami/config';

let _TOKENAMI_CSS = Symbol.for('@tokenami/css');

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

type StyleInput = TokenamiOverride | (() => TokenamiCSS);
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
const runtime: RuntimeConfig = ((globalThis as any)[_TOKENAMI_CSS] ??= {
  escapeSpecialChars: true,
});

// Share parsed keys across instances, keeping the internal format local to this package version.
let aliases: RuntimeConfig['aliases'];
let escapeSpecialChars: boolean | undefined;
const propertyCache = new Map<string, ParsedProperty[] | null>();
let revision = 0;

// The app supplies the final alias map. Importing another copy of the package
// calls createCss({}) and must preserve both settings.
function createResolver(config: Pick<Tokenami.Config, 'aliases'>, options?: CreateCssOptions) {
  const { composedStyles, cache } = groupsRuntime;
  if ('aliases' in config) runtime.aliases = config.aliases;
  runtime.escapeSpecialChars = options?.escapeSpecialChars ?? runtime.escapeSpecialChars;

  // Keep two generations like createLRUCache. A previous-generation hit is promoted
  // by reference. Reads must never grow the old tree.
  function memoizeStyles(base?: StyleInput[]) {
    let cachedRevision: number;
    let root: CacheNode<TokenamiCSS> | undefined;
    let previous: CacheNode<TokenamiCSS> | undefined;
    let size: number;
    let seed: TokenamiCSS | undefined;

    return (...styles: TokenamiOverride[]) => {
      // Older copies can change escaping directly, without updating a shared revision.
      if (aliases !== runtime.aliases || escapeSpecialChars !== runtime.escapeSpecialChars) {
        aliases = runtime.aliases;
        escapeSpecialChars = runtime.escapeSpecialChars;
        propertyCache.clear();
        revision++;
      }
      if (cachedRevision !== revision) {
        cachedRevision = revision;
        root = previous = undefined;
        size = 0;
        if (base) seed = flatten(base);
      }
      if (seed && !styles.length) return seed;
      root ??= new CacheNode();
      let node = lookup(root, styles, true);
      if (seed && node === root) return seed;
      if (!node.result) {
        let result = (previous && lookup(previous, styles, false).result) || flatten(styles, seed);
        if (size === 750) {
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

  function lookup(node: CacheNode<TokenamiCSS>, styles: TokenamiOverride[], write: boolean) {
    const root = node;
    for (let style of styles) {
      if (!style) continue;
      // A merged object and two independent sets can have the same flat key/value sequence.
      const groups = cache.get(style)?.sets;
      if (groups || node !== root) node = node.step(_TOKENAMI_CSS, groups, write);
      let composed = composedStyles.get(style);
      // Only private, copy-on-write metadata has stable identity. Always read the
      // public styles, even when callers pass the same object again.
      if (composed) node = node.step(_TOKENAMI_CSS, composed, write);
      node = node.walk(style, write);
    }
    return node;
  }

  function flatten(styles: StyleInput[], seed?: TokenamiCSS): TokenamiCSS {
    let result: TokenamiCSSResult = { ...seed };
    let seedComposed = seed && composedStyles.get(seed);
    let composed = seedComposed;
    // A shorthand cannot override anything before the first token is written.
    let first = !seed;

    function apply(style: TokenamiCSSResult, source?: TokenamiCSSResult) {
      for (let key in style) {
        let value = style[key];
        let properties = getProperties(key);
        if (!properties) {
          result[key] = value;
          continue;
        }
        for (let [property, baseProperty, overrides] of properties) {
          if (!first) {
            for (let longhand of overrides) {
              if (composed?.[longhand] !== undefined) result[longhand] = 'initial';
              else if (longhand in result) delete result[longhand];
            }
          }
          first = false;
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

    for (let style of styles) {
      if (!style) continue;
      if (typeof style === 'function') style = style();
      let composeStyle = composedStyles.get(style);

      if (composeStyle) {
        if (composed === seedComposed) composed = { ...composed };
        apply(composeStyle, composeStyle);
      }
      apply(style, composeStyle);
    }

    if (composed) composedStyles.set(result, composed);
    return result as TokenamiCSS;
  }

  return memoizeStyles;
}

/* -------------------------------------------------------------------------------------------------
 * getProperties
 * -----------------------------------------------------------------------------------------------*/

function getProperties(key: string): ParsedProperty[] | null {
  let cached = propertyCache.get(key);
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
  propertyCache.set(key, properties);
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
  ? [props?: P] | [variants: Record<string, never> | undefined, props: P]
  : [variants?: Selection<T>, props?: P];
type Composition<T, K extends ClassProp> = {
  <P extends object = {}>(...args: ComponentArgs<T, P & ForwardedProps<K>>): ComposedProps<P, K>;
  style(variants?: Selection<T>, ...overrides: TokenamiOverride[]): TokenamiCSS;
};
type Input<T> = TokenamiProperties & {
  includes?: (Composition<any, ClassProp> | Composition<unknown, ClassProp> | TokenamiCSS)[];
  variants?: VariantsConfig<T>;
};

export type Variants<T> = T extends Composition<infer V, ClassProp> ? Selection<V> : {};
export type { TokenamiCSS };

type PropertySet = { id: string; keys?: string[] };

// Design system and app copies must agree on how to identify forwarded groups.
type Entry = { props: Props; sets: PropertySet[] };
type PropsRuntime = {
  cache: WeakMap<object, Entry>;
  composedStyles: WeakMap<object, Record<string, unknown>>;
};
const groupsRuntime: PropsRuntime = ((globalThis as any)[Symbol.for('@tokenami/css.groups')] ??= {
  cache: new WeakMap(),
  composedStyles: new WeakMap(),
});

export function createCss<K extends ClassProp = 'className'>(
  config: Pick<Tokenami.Config, 'aliases'>,
  options?: Options<K>
) {
  const memoizeStyles = createResolver(config, options);
  const resolve = memoizeStyles();
  const classProp = options?.classProp ?? 'className';

  function project(
    result: TokenamiCSS,
    inputs: StyleInput[],
    overrides?: TokenamiOverride[],
    component?: PropertySet
  ): Props {
    const { cache } = groupsRuntime;
    const cached = cache.get(result);
    if (cached) return cached.props;

    const sets: PropertySet[] = component ? [component] : [];
    for (let input of overrides?.length ? inputs.concat(overrides) : inputs) {
      if (!input) continue;
      if (typeof input === 'function') input = input();
      // Preserve the original groups when a component forwards css.style(...).
      const forwarded = cache.get(input);
      if (forwarded) {
        sets.push(...forwarded.sets);
        continue;
      }
      const names = new Set<string>();
      for (const key in input) {
        const properties = getProperties(key);
        if (!properties) continue;
        for (const [property, base] of properties) {
          if (Tokenami.inheritedProperties.has(base.slice(2))) continue;
          names.add(property);
        }
      }
      if (!names.size) continue;
      const keys = [...names];
      sets.push({ id: Tokenami.propertySetClass(Tokenami.propertySetKey(keys)), keys });
    }

    const ids = new Set<string>();
    const values: Record<string, unknown> = result;
    let style = values;
    for (const { id, keys } of sets) {
      if (keys && !keys.some((key) => values[key] != null && values[key] !== '')) continue;
      ids.add(id);
      if (!keys) continue;
      for (const key of keys) {
        // Prevent a removed longhand from inheriting an ancestor's variable.
        if (values[key] == null || values[key] === '') {
          if (style === values) style = { ...values };
          style[key] = 'initial';
        }
      }
    }
    const props: Props = { style: style as TokenamiCSS };
    if (ids.size) props[classProp] = [...ids].join(' ');
    const entry = { props, sets };
    cache.set(result, entry);
    if (style !== values) cache.set(style, entry);
    return props;
  }

  function css(...styles: TokenamiOverride[]): Pick<Props, K | 'style'> {
    return project(resolve(...styles), styles);
  }

  function style(...styles: TokenamiOverride[]) {
    const result = resolve(...styles);
    project(result, styles);
    return result;
  }

  function compose<T>(input: Input<T>): Composition<T, K> {
    const { variants, includes = [], ...defaults } = input;
    const hasVariants = variants && Object.keys(variants).length;
    // Match the CLI once per definition. The resolver uses the defaults to
    // mask overridden longhands without putting the values back inline.
    const base = {} as TokenamiCSS;
    const componentClass = Object.keys(defaults).length
      ? { id: Tokenami.generateClassName(defaults) }
      : undefined;
    if (componentClass) groupsRuntime.composedStyles.set(base, defaults);
    const cache = new CacheNode<{ style: typeof resolve; inputs: StyleInput[] }>();

    function select(selected?: Selection<T>) {
      const node = cache.walk(selected, true);
      if (node.result) return node.result;
      const inputs: StyleInput[] = includes.map((item) =>
        typeof item === 'function' ? () => item.style(selected) : item
      );
      if (componentClass) inputs.push(base);
      for (const key in selected) {
        const group = variants?.[key as keyof T];
        const value = group?.[selected[key] as keyof typeof group];
        if (value) inputs.push(value);
      }
      const style = memoizeStyles(inputs);
      return (node.result = { style, inputs });
    }

    function run(selected: Selection<T> | undefined, ...overrides: TokenamiOverride[]) {
      const { style, inputs } = select(selected);
      return project(style(...overrides), inputs, overrides, componentClass);
    }

    function component<P extends object = {}>(
      ...args: ComponentArgs<T, P & ForwardedProps<K>>
    ): ComposedProps<P, K>;
    function component(selected?: Selection<T>, props?: ForwardedProps<ClassProp>) {
      // Never pass arbitrary element props through the variant cache.
      if (!hasVariants) {
        props ??= selected as ForwardedProps<ClassProp>;
        selected = undefined;
      }
      if (!props) return run(selected);

      // Only style resolution is cached. Never retain the caller's other props.
      const forwarded = { ...props };
      const override = forwarded.style;
      const resolved = override ? run(selected, override) : run(selected);
      let external = forwarded[classProp];
      // A forwarded result already carries the classes for its style groups.
      if (override && external) {
        const previous = groupsRuntime.cache.get(override)?.props[classProp];
        if (previous === external) external = undefined;
        else if (previous && external.startsWith(previous + ' ')) {
          external = external.slice(previous.length + 1);
        }
      }
      const generated = resolved[classProp];
      if (external || generated || classProp in forwarded) {
        forwarded[classProp] = external
          ? generated
            ? generated + ' ' + external
            : external
          : generated;
      }
      forwarded.style = resolved.style;
      return forwarded;
    }
    component.style = (selected?: Selection<T>, ...overrides: TokenamiOverride[]) =>
      run(selected, ...overrides).style;
    return component;
  }

  return Object.assign(css, { style, compose });
}

export const css = /* @__PURE__ */ createCss({});
