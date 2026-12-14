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

type RuntimeConfig = Pick<Tokenami.Config, 'aliases'> & CreateCssOptions & { revision?: number };

const runtime: RuntimeConfig = ((globalThis as any)[_TOKENAMI_CSS] ??= {
  escapeSpecialChars: true,
});

function createCss(config: Pick<Tokenami.Config, 'aliases'>, options?: CreateCssOptions) {
  // Only retain runtime settings. The app supplies the final alias map.
  // The default export of another package copy must leave that map alone.
  let { aliases, escapeSpecialChars } = runtime;
  if ('aliases' in config) runtime.aliases = config.aliases;
  if (options?.escapeSpecialChars !== undefined)
    runtime.escapeSpecialChars = options.escapeSpecialChars;
  if (runtime.aliases !== aliases || runtime.escapeSpecialChars !== escapeSpecialChars) {
    runtime.revision = (runtime.revision ?? 0) + 1;
  }

  let revision = runtime.revision;
  let propertyCache = new Map<string, ParsedProperty[] | null>();
  let composedStyles = new WeakMap<object, TokenamiCSSResult>();

  let resolve = memoizeStyles();

  // Invalidate on first use, without a global registry retaining instances.
  function sync() {
    if (revision !== runtime.revision) {
      propertyCache.clear();
      resolve = memoizeStyles();
      revision = runtime.revision;
    }
    return revision;
  }

  function css(...styles: TokenamiOverride[]) {
    sync();
    return resolve(styles);
  }

  // Keep two generations like createLRUCache. A previous-generation hit is promoted
  // by reference. Reads must never grow the old tree.
  function memoizeStyles(seed?: TokenamiCSS) {
    let root = new CacheNode<TokenamiCSS>();
    let previous: CacheNode<TokenamiCSS> | undefined;
    let size = 0;

    return (styles: TokenamiOverride[]) => {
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
    for (let style of styles) {
      if (!style) continue;
      let composed = composedStyles.get(style);
      // Only private, copy-on-write metadata has stable identity. Always read the
      // public styles, even when callers pass the same object again.
      if (composed) node = node.step(_TOKENAMI_CSS, composed, write);
      node = node.walk(style, write);
    }
    return node;
  }

  type StyleInput = TokenamiOverride | (() => TokenamiCSS);

  function flatten(styles: StyleInput[], seed?: TokenamiCSS): TokenamiCSS {
    let result: TokenamiCSSResult = { ...seed };
    let seedComposed = seed && composedStyles.get(seed);
    let composed = seedComposed;
    // A shorthand cannot override anything before the first token is written.
    let first = !seed;

    function setProperty(key: string, value: any, isComposed: boolean) {
      let properties = getProperties(key);
      if (!properties) {
        result[key] = value;
        return;
      }

      for (let [property, baseProperty, overrides] of properties) {
        if (!first) {
          for (let longhand of overrides) {
            if (composed?.[longhand] !== undefined) {
              result[longhand] = 'initial';
            } else if (longhand in result) {
              delete result[longhand];
            }
          }
        }
        first = false;
        let keepComposed = isComposed && composed?.[property] === undefined;
        let target = keepComposed ? composed! : result;
        target[property] = keepComposed ? value : Tokenami.parseValue(value, baseProperty);
      }
    }

    for (let style of styles) {
      if (!style) continue;
      if (typeof style === 'function') style = style();
      let composeStyle = composedStyles.get(style);

      if (composeStyle) {
        if (composed === seedComposed) composed = { ...composed };
        for (let key in composeStyle) {
          setProperty(key, composeStyle[key], true);
        }
      }

      for (let key in style) {
        setProperty(key, style[key as keyof typeof style], composeStyle?.[key] !== undefined);
      }
    }

    if (composed) composedStyles.set(result, composed);
    return result as TokenamiCSS;
  }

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

      let internalStyles: StyleInput[] = [];
      let className = '';

      for (let include of includes) {
        if (typeof include === 'function') {
          let [cn, sx] = include(selectedVariants);
          className += cn() + ' ';
          // Retain the resolver so nested includes pick up later app config.
          internalStyles.push(sx);
        } else {
          internalStyles.push(include);
        }
      }

      className += ownClassName;
      internalStyles.push(baseStyle);

      for (let key in selectedVariants) {
        let variant = selectedVariants[key as keyof typeof selectedVariants];
        let group = variants?.[key as keyof typeof variants];
        let value = group?.[variant as keyof typeof group];
        if (value) internalStyles.push(value);
      }

      let resolvedRevision: number | undefined;
      let resolvedStyle: TokenamiCSS | undefined;
      let resolveOverrides: ReturnType<typeof memoizeStyles> | undefined;

      let result: ReturnType<TokenamiComposeOutput<T>> = [
        (...classNames) => {
          let value = className;

          for (let className of classNames) {
            if (className) value += ' ' + className;
          }

          return value;
        },

        (...overrides) => {
          if (!resolvedStyle || resolvedRevision !== runtime.revision) {
            resolvedRevision = sync();
            resolvedStyle = flatten(internalStyles);
            resolveOverrides = undefined;
          }
          if (!overrides.length) return resolvedStyle;
          return (resolveOverrides ??= memoizeStyles(resolvedStyle))(overrides);
        },
      ];
      node.result = result;
      return result;
    };
  };

  /* -------------------------------------------------------------------------------------------------
   * getProperties
   * -----------------------------------------------------------------------------------------------*/

  function getProperties(key: string): ParsedProperty[] | null {
    let cached = propertyCache.get(key);
    if (cached !== undefined) return cached;

    if (!/^--[^-]/.test(key)) {
      propertyCache.set(key, null);
      return null;
    }

    // Only the last segment is needed. Ignore underscores inside arbitrary selectors.
    let alias = key
      .slice(2)
      .split(/_(?![^{}]*})/)
      .pop()!;
    let prefix = key.slice(0, -alias.length);
    let properties: ParsedProperty[] = (runtime.aliases?.[alias] || [alias]).map((name) => {
      let property = Tokenami.parseProperty((prefix + name) as Tokenami.TokenProperty, runtime);
      let base = prefix === '--' ? property : Tokenami.parseProperty(`--${name}`, runtime);
      let scope = property.slice(0, -name.length);
      let overrides = getLonghands(name).map((key) => (scope + key) as Tokenami.TokenProperty);
      return [property, base, overrides];
    });

    propertyCache.set(key, properties);
    return properties;
  }

  return css;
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

export let css = createCss({});

export type { TokenamiCSS, TokenamiComposeOutput, Variants };
export { createCss };
