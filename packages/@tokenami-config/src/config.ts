import type * as CSS from 'csstype';

// CSS.PropertiesHyphen without vendor and obsolete properties
interface CSSProperties<TLength = (string & {}) | 0, TTime = string & {}>
  extends CSS.StandardPropertiesHyphen<TLength, TTime>,
    CSS.SvgPropertiesHyphen<TLength, TTime> {}

interface CSSPropertiesWithVendor<TLength = (string & {}) | 0, TTime = string & {}>
  extends CSSProperties<TLength, TTime>,
    CSS.VendorPropertiesHyphen<TLength, TTime> {}

type CSSProperty = keyof CSSProperties;

type Theme = { [themeKey: string]: { [themeToken: string]: string | number } };
type ThemeMode<T = Theme> = { [mode: string]: T };
type ThemeModes<T = Theme> = { root: Theme; modes: ThemeMode<T> };
type ThemeConfig = Theme | ThemeModes;
type Queries = { [atRule: string]: string };
type Selector = string | string[];
type Selectors = { [name: string]: Selector };
type Aliases = Record<string, (keyof CSSPropertiesWithVendor)[]>;
type Properties = Partial<Record<CSSProperty | (string & {}), string[]>>;
type CustomProperties = Record<string, string[]>;

type ExactTheme<T> = T extends ThemeModes
  ? { [K in keyof T]: K extends 'root' | 'modes' ? T[K] : never }
  : {};

type ExactThemeKey<T> =
  | ('grid' | 'number')
  | (T extends ThemeModes
      ? keyof T['modes'][keyof T['modes']] | keyof T['root']
      : T extends Theme
      ? keyof T
      : string);

type ExactThemeModes<M> = M extends ThemeMode ? ThemeModes<UnionToIntersection<M[keyof M]>> : {};

type ExactProperties<P, T> = Partial<Record<keyof P, ExactThemeKey<T>[]>>;

interface Config<
  T extends ThemeConfig = ThemeConfig,
  P extends Properties = Properties,
  C extends CustomProperties = CustomProperties
> {
  include: string[];
  exclude?: string[];
  /** Additional regex patterns matching the full name of a css.compose alias. */
  composeFunctions?: readonly string[];
  strict?: boolean;
  grid?: string;
  globalStyles?: Record<string, CSS.Properties>;
  keyframes?: { [name: string]: { [step: string]: CSS.Properties } };
  themeSelector: (mode: string) => Selector;
  theme: T & ExactTheme<T> & ExactThemeModes<T['modes']>;
  queries?: Queries;
  selectors?: Selectors;
  aliases?: Aliases;
  properties?: P & ExactProperties<P, T>;
  customProperties?: C & ExactProperties<C, T>;
}

/* -------------------------------------------------------------------------------------------------
 * createConfig
 * -----------------------------------------------------------------------------------------------*/

type UnionToIntersection<U> = (U extends any ? (x: U) => void : never) extends (x: infer I) => void
  ? I
  : never;

type ExactConfig<Shape, T> = T extends Shape
  ? keyof T extends keyof Shape
    ? keyof Shape extends keyof T
      ? T
      : Shape
    : Shape
  : Shape;

// Configs can come from separate copies of @tokenami/config.
const publishedAliases = Symbol.for('@tokenami/config.publishedAliases');
const inheritedAliases = Symbol.for('@tokenami/config.inheritedAliases');
type ConfigAliases = { [publishedAliases]?: Aliases; [inheritedAliases]?: Aliases };

function getAliasDefaults(config: Config): Aliases | undefined {
  const aliases = config as Config & ConfigAliases;
  return aliases[inheritedAliases] ?? aliases[publishedAliases];
}

function createConfig<
  C extends Config,
  T extends ThemeConfig,
  P extends Properties,
  CP extends CustomProperties
>(config: ExactConfig<Config, C> & Config<T, P, CP>): C {
  const inherited = (config as Config & ConfigAliases)[publishedAliases];
  if (!inherited && !config.aliases) return config as C;

  // Spread only this layer's targets into the next config. Keep its parent's
  // targets non-enumerable so a consumer never inherits a grandparent's rules.
  const result = { ...config, [publishedAliases]: config.aliases };
  if (inherited) Object.defineProperty(result, inheritedAliases, { value: inherited });
  return result as C;
}

/* ---------------------------------------------------------------------------------------------- */

export type { Config };
export type { Theme, ThemeModes, Aliases, Selector };
export type { CSSProperties, CSSProperty };
export { createConfig, getAliasDefaults };
