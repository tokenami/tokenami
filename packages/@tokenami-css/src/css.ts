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
  const css: Css<K> = memoize(undefined, (...styles: TokenamiOverride[]) => resolve(styles).props);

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

    const variantStyles = variants as
      Record<string, Record<string, TokenamiProperties>> | undefined;
    const names = Object.keys(variantStyles ?? {});
    // Includes can read selection keys that the outer component doesn't declare.
    const keys = new Set(names);
    for (const item of includes) {
      const included = typeof item === 'function' && runtime.components.get(item);
      if (included) included.keys.forEach((key) => keys.add(key));
    }
    let classes: string[] | undefined;

    // An override continues from the cached path of its selection.
    const select = memoize(
      keys,
      (selected?: TokenamiCSSResult, style?: TokenamiOverride): Entry => {
        if (style) {
          const selection = select(selected);
          return resolve([style], selection);
        }
        const inputs: TokenamiOverride[] = includes.map((item) =>
          typeof item === 'function'
            ? runtime.components.get(item)!.select(selected).props.style
            : item.style
        );
        inputs.push(defaults);
        for (const name in variantStyles) {
          // Prototype getters are not part of the cache key.
          const value = selected && Object.hasOwn(selected, name) ? selected[name] : undefined;
          inputs.push(variantStyles[name]?.[value as string]);
        }
        // Match the CLI once per definition. The resolver uses the defaults to
        // mask overridden longhands without putting the values back inline.
        classes ??= Object.keys(defaults).length ? [Tokenami.generateClassName(defaults)] : [];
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
    runtime.components.set(component, { select, keys });
    return component;
  }

  function resolve(
    styles: TokenamiOverride[],
    seed?: Partial<Entry>,
    defaults?: TokenamiCSSResult
  ): Entry {
    const output: TokenamiCSSResult = {};
    const props: Props = { style: output };
    const layers: Layers = { extracted: seed?.extracted ?? [], inline: [] };
    let classes = seed?.classes ?? [];

    for (const { token, value } of layers.extracted) token.restoreDefault(layers, value);
    const selected = seed?.props?.style as TokenamiCSSResult;
    for (const key in selected) {
      const token = getToken('', key);
      token.place(layers, selected[key]);
    }

    for (const style of styles) {
      if (!style) continue;
      const forwarded = runtime.entries.get(style);
      if (forwarded) {
        // Forwarding can share the array until two sources need joining.
        classes = classes.length
          ? [...new Set([...classes, ...forwarded.classes])]
          : forwarded.classes;
        // The seed's defaults are shared until another source adds to them.
        layers.extracted = layers.extracted.slice();
        for (const { token, value } of forwarded.extracted) applyDefault(layers, token.name, value);
      }
      const values = style as TokenamiCSSResult;
      const apply = style === defaults ? applyDefault : applyInline;
      for (const key in values) apply(layers, key, values[key]);
    }

    // Only extracted component classes need forwarding. Utility classes follow
    // the surviving longhands after all aliases and overrides have resolved.
    let className = classes.join(' ');
    let position = 0;
    for (const token of layers.inline) {
      // A removed token leaves its old position behind.
      if (token.position !== position++) continue;
      const { name, value } = token;
      output[name] = value;
      if (!value || !token.calc) continue;
      let id: string | undefined;
      if (token.initial === undefined) id = token.id ??= Tokenami.parsedPropertyClass(name);
      // Pair with the explicit WebKit rollback in createSheet. Only the CLI
      // knows which logical shorthands have an extracted declaration.
      else if (value === 'initial' && Tokenami.needsLogicalReset(name)) {
        id = Tokenami.parsedResetClass(name);
      }
      if (id) className = className ? className + ' ' + id : id;
    }
    if (className) props[classProp] = className;
    const entry: Entry = { props, classes, extracted: layers.extracted };
    new runtime.entries(output, entry);
    return entry;
  }

  return Object.assign(css, { compose });
}

/* -------------------------------------------------------------------------------------------------
 * layers
 * -----------------------------------------------------------------------------------------------*/

/** Where the properties of a style end up while it is being resolved. */
type Layers = {
  /** Defaults that the component classes supply. */
  extracted: Default[];
  /** Tokens in output order, including the old positions of those that moved. */
  inline: Token[];
};

function applyDefault(layers: Layers, key: string, value: unknown) {
  const tokens = getTokens(key);
  for (const token of tokens) token.applyDefault(layers, value);
}

function applyInline(layers: Layers, key: string, value: unknown) {
  const tokens = getTokens(key);
  for (const token of tokens) token.applyInline(layers, value);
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
 * tokens
 * -----------------------------------------------------------------------------------------------*/

// A resolved property has one token, which keeps its working state for the layers being
// resolved. Replacing and removing a property are then field writes, which are much
// faster than adding and deleting the keys of an object.
class Token {
  readonly name: string;
  /** Undefined for custom variables and native styles, which pass through as they are. */
  declare readonly calc?: string;
  declare id?: string;
  /** Every token that this one overrides as a shorthand, found on first use. */
  declare longhands?: Token[];
  declare layers?: Layers;
  position = -1;
  declare value?: unknown;
  declare initial?: unknown;

  constructor(
    readonly scope: string,
    readonly base: string
  ) {
    this.name = scope + base;
    const calcProperty = Tokenami.calcProperty(`--${base}`);
    if (isProperty(this.name)) this.calc = ` * var(${calcProperty}, 1))`;
  }

  // Discard the state of any earlier layers.
  claim(layers: Layers) {
    if (this.layers === layers) return;
    this.layers = layers;
    this.position = -1;
    this.initial = undefined;
  }

  restoreDefault(layers: Layers, value: unknown) {
    this.claim(layers);
    this.initial = value;
  }

  applyDefault(layers: Layers, value: unknown) {
    this.claim(layers);
    if (value !== undefined) this.resetLonghands(layers);
    // An earlier inline include must not beat this extracted default.
    this.position = -1;
    // The stylesheet supplies the first default. Keep conflicts inline
    // because include order can differ from stylesheet order.
    const isFirstDefault = this.name[0] === '-' && this.initial === undefined;
    if (isFirstDefault) {
      layers.extracted.push({ token: this, value });
      this.initial = value;
    } else this.place(layers, value);
  }

  applyInline(layers: Layers, value: unknown) {
    this.claim(layers);
    if (value !== undefined) this.resetLonghands(layers);
    // A masked longhand must follow its shorthand when the style is forwarded.
    if (this.value === 'initial') this.position = -1;
    this.place(layers, value);
  }

  place(layers: Layers, value: unknown) {
    this.claim(layers);
    if (this.position < 0) this.position = layers.inline.push(this) - 1;
    this.value = this.calc && typeof value === 'number' ? 'calc(' + value + this.calc : value;
  }

  resetLonghands(layers: Layers) {
    this.longhands ??= getLonghandTokens(this);
    for (const longhand of this.longhands) longhand.reset(layers);
  }

  reset(layers: Layers) {
    if (this.layers !== layers) return;
    this.position = -1;
    // Removing an inline longhand would expose a component default again.
    // Mask it with initial so var() falls back to the new shorthand's layer.
    if (this.initial !== undefined) this.place(layers, 'initial');
  }
}

function getLonghandTokens({ scope, base }: Token) {
  // Shorthands like border reach the same longhand by several routes.
  const names = new Set(Tokenami.getLonghands(base));
  return [...names].map((name) => getToken(scope, name));
}

// Resolve the aliases in a key once per alias map.
function getTokens(key: string): Token[] {
  let tokens = runtime.properties.get(key);
  if (!tokens) {
    if (isProperty(key)) {
      const [scope, alias] = Tokenami.splitPropertyAlias(key);
      const names = Tokenami.getCSSPropertiesForAlias(alias, runtime.aliases);
      tokens = names.map((base) => getToken(scope, base));
    } else tokens = [getToken('', key)];
    runtime.properties.set(key, tokens);
  }
  return tokens;
}

function getToken(scope: string, base: string): Token {
  const name = scope + base;
  let token = runtime.tokens.get(name);
  if (!token) {
    token = new Token(scope, base);
    runtime.tokens.set(name, token);
  }
  return token;
}

const isProperty = (key: string) => /^--[^-]/.test(key);
const joinClasses = (classes: string[]) => [...new Set(classes)].join(' ');

/* -------------------------------------------------------------------------------------------------
 * memoize
 * -----------------------------------------------------------------------------------------------*/

const CACHE_LIMIT = 1500;

// Pass keys when the first argument is a variant selection instead of a style.
function memoize<A extends unknown[], T extends object>(
  keys: ReadonlySet<string> | undefined,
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
      if (argument)
        node = keys && !i ? stepValues(node, argument, keys) : stepStyle(node, argument);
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
  const forwarded = runtime.entries.get(style);
  const next = node.step(RUNTIME_KEY, forwarded);
  return stepValues(next, style);
}

// Only variant names identify a selection. Callers forward all their props, and
// fresh callbacks or children must not look like a new selection on every render.
function stepValues<T>(node: CacheNode<T>, values: TokenamiCSSResult, keys?: ReadonlySet<string>) {
  let next = node;
  for (const key in values) if (!keys || keys.has(key)) next = next.step(key, values[key]);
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

// Returning an object from the base constructor makes a derived class define its
// private fields on that object.
function returnTarget(target: object) {
  return target;
}

// Link a style to its entry through a private field. Like a WeakMap, this is invisible
// to callers and isn't copied with the style. Writing to a WeakMap can take longer than
// resolving the style, and its entries are slow to garbage collect.
class EntryLink extends (returnTarget as unknown as new (target: object) => object) {
  #entry: Entry;

  constructor(style: object, entry: Entry) {
    super(style);
    this.#entry = entry;
  }

  static get(style: object): Entry | undefined {
    // Untyped callers can pass strings, which throw when checked for a field.
    return typeof style === 'object' && #entry in style ? style.#entry : undefined;
  }
}

// Apps and design systems can load separate builds. Keep the shared Runtime,
// Entry and Token member names unmangled and bump this key if their shapes diverge.
const RUNTIME_KEY = Symbol.for('@tokenami/css.v8');

// One config and forwarding protocol across copies in the app and design system.
const runtime: Runtime = ((globalThis as { [RUNTIME_KEY]?: Runtime })[RUNTIME_KEY] ??= {
  properties: new Map(),
  tokens: new Map(),
  entries: EntryLink,
  components: new WeakMap(),
});

type Runtime = Pick<Tokenami.Config['system'], 'aliases'> & {
  properties: Map<string, Token[]>;
  tokens: Map<string, Token>;
  entries: typeof EntryLink;
  components: WeakMap<object, Component>;
};

type Default = { token: Token; value: unknown };

type Component = {
  select: (selected?: TokenamiCSSResult) => Entry;
  /** Every variant name that the component or its includes read. */
  keys: ReadonlySet<string>;
};

type Entry = {
  props: Props;
  classes: string[];
  /** The defaults that the component classes supply. */
  extracted: Default[];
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
type VariantsConfig<T> = { [K in keyof T]: { [V in keyof T[K]]: TokenamiProperties } };
type Selection<C> = undefined extends C ? {} : { [V in keyof C]?: VariantValue<keyof C[V]> };
type VariantValue<T> = VariantNumber<VariantBoolean<T>>;
type VariantNumber<T> = T extends `${infer N extends number}` ? N : T;
type VariantBoolean<T> = T extends 'true' | 'false' ? boolean : T;

/* ---------------------------------------------------------------------------------------------- */

const css = /* @__PURE__ */ createCss({});

export { createCss, css };
export type { TokenamiCSS, Variants };
