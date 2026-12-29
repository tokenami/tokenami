import type * as CSS from 'csstype';

declare const __DEV__: boolean;

// CSS.PropertiesHyphen without vendor and obsolete properties
interface CSSProperties<TLength = (string & {}) | 0, TTime = string & {}>
  extends CSS.StandardPropertiesHyphen<TLength, TTime>, CSS.SvgPropertiesHyphen<TLength, TTime> {}

interface CSSPropertiesWithVendor<TLength = (string & {}) | 0, TTime = string & {}>
  extends CSSProperties<TLength, TTime>, CSS.VendorPropertiesHyphen<TLength, TTime> {}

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

interface System<
  T extends ThemeConfig = ThemeConfig,
  P extends Properties = Properties,
  C extends CustomProperties = CustomProperties,
> {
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

interface Config<
  T extends ThemeConfig = ThemeConfig,
  P extends Properties = Properties,
  C extends CustomProperties = CustomProperties,
> {
  include: string[];
  exclude?: string[];
  /** Base stylesheet path relative to the project root. */
  output: string;
  /** Additional stylesheets for subsets of include. Paths are relative to the project root. */
  split?: { include: string[]; output: string }[];
  /** Additional regex patterns matching the full name of a css.compose alias. */
  composeFunctions?: readonly string[];
  strict?: boolean;
  /** The design system. Other projects can reuse it in their own config. */
  system: System<T, P, C>;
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

let warned = false;

function createConfig<
  C extends Config,
  T extends ThemeConfig,
  P extends Properties,
  CP extends CustomProperties,
>(
  config: ExactConfig<Config, C> & { system: ExactConfig<System, C['system']> } & Config<T, P, CP>
): C {
  if (typeof window !== 'undefined' && __DEV__ && !warned) {
    warned = true;
    console.warn(
      'Tokenami: your config is running in the browser, which can add your whole design system to the bundle. If you only need `aliases`, import them separately instead of reading them from the config.'
    );
  }
  return config as C;
}

/* ---------------------------------------------------------------------------------------------- */

export type { Config };
export type { Theme, ThemeModes, Aliases, Selector };
export type { CSSProperties, CSSProperty };
export { createConfig };
