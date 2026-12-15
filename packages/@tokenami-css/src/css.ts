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
type Variants<C> = undefined extends C ? {} : { [V in keyof C]?: VariantValue<keyof C[V]> };
type ParsedProperty = [
  property: Tokenami.TokenProperty,
  baseProperty: Tokenami.TokenProperty,
  overrides: Tokenami.TokenProperty[]
];

type StyleInput = TokenamiOverride | (() => TokenamiCSS);
type ClassName = string | undefined | null | false;

type TokenamiComposeInput<T> = TokenamiProperties & {
  includes?: (TokenamiComposeOutput<any> | TokenamiCSS)[];
  variants?: VariantsConfig<T>;
};

type TokenamiComposeOutput<T> = (
  selectedVariants?: Variants<T>
) => [
  cn: (...classNames: ClassName[]) => string,
  style: (...overrides: TokenamiOverride[]) => TokenamiCSS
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
function createResolver(
  config: Pick<Tokenami.Config, 'aliases'>,
  options?: CreateCssOptions,
  getGroups?: (style: object) => unknown,
  composedStyles = new WeakMap<object, TokenamiCSSResult>()
) {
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
      if (getGroups) {
        const groups = getGroups(style);
        if (groups || node !== root) node = node.step(_TOKENAMI_CSS, groups, write);
      }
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

  return { memoizeStyles, composedStyles };
}

function createCss(config: Pick<Tokenami.Config, 'aliases'>, options?: CreateCssOptions) {
  let { memoizeStyles, composedStyles } = createResolver(config, options);
  let css = memoizeStyles() as {
    (...styles: TokenamiOverride[]): TokenamiCSS;
    compose<T>(input: TokenamiComposeInput<T>): TokenamiComposeOutput<T>;
  };

  /* -------------------------------------------------------------------------------------------------
   * compose
   * -----------------------------------------------------------------------------------------------*/

  css.compose = <T>(input: TokenamiComposeInput<T>): TokenamiComposeOutput<T> => {
    let { includes = [], variants, ...composeStyle } = input;
    let ownClassName = Tokenami.generateClassName(composeStyle);
    let variantCache = new CacheNode<ReturnType<TokenamiComposeOutput<T>>>();
    let baseStyle = {} as TokenamiProperties;
    composedStyles.set(baseStyle, composeStyle);

    return function generate(selectedVariants) {
      let node = variantCache.walk(selectedVariants, true);
      if (node.result) return node.result;

      let className = '';
      let internalStyles: StyleInput[] = includes.map((include) => {
        if (typeof include !== 'function') return include;
        let [cn, sx] = include(selectedVariants);
        className += cn() + ' ';
        // Keep the resolver so nested includes follow later app settings.
        return sx;
      });

      className += ownClassName;
      internalStyles.push(baseStyle);

      for (let key in selectedVariants) {
        let variant = selectedVariants[key as keyof typeof selectedVariants];
        let group = variants?.[key as keyof typeof variants];
        let value = group?.[variant as keyof typeof group];
        if (value) internalStyles.push(value);
      }

      let result: ReturnType<TokenamiComposeOutput<T>> = [
        (...classNames) => {
          let value = className;

          for (let className of classNames) {
            if (className) value += ' ' + className;
          }

          return value;
        },

        memoizeStyles(internalStyles),
      ];
      node.result = result;
      return result;
    };
  };

  return css;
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

export let css = /* @__PURE__ */ createCss({});

export type { TokenamiCSS, TokenamiComposeOutput, Variants };
export type { CreateCssOptions, TokenamiOverride, VariantsConfig };
export { createCss, createResolver, getProperties, CacheNode };
