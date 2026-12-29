import * as Tokenami from '@tokenami/config';
import ts from 'typescript/lib/tsserverlibrary.js';
import createJiti from 'jiti';
import { transform } from 'sucrase';
import * as pathe from 'pathe';
import * as fs from 'fs';
import { createRequire } from 'node:module';
import { supportedProperties } from './supports';

function getOutputPath(cwd: string, output: string) {
  if (typeof output !== 'string' || !output.trim()) {
    throw new Error('`output` must be a stylesheet path in your Tokenami config.');
  }
  return pathe.resolve(cwd, output);
}

const DEFAULT_PATHS = {
  js: './.tokenami/tokenami.config.js',
  ts: './.tokenami/tokenami.config.ts',
  cjs: './.tokenami/tokenami.config.cjs',
  mjs: './.tokenami/tokenami.config.mjs',
};

// Match css variable looking things, including arbitrary selectors inside curly brackets.
const CSS_VARIABLE_REGEX = /--(?:[\w-]+|\{[^\{\}]*\})+/g;

type ProjectType = keyof typeof DEFAULT_PATHS;

function decodeArbitrarySelector(selector: string | undefined) {
  return Tokenami.getArbitrarySelector(selector)?.replace(/_/g, ' ');
}

function getSelectorFromConfig(name: string | undefined, config: Tokenami.Config): string[] {
  const selector = decodeArbitrarySelector(name) || (name && config.system.selectors?.[name]);
  if (!selector) return ['&'];
  const parts = Array.isArray(selector) ? selector : [selector];
  const [rule] = parts;
  if (parts.length === 1 && rule?.startsWith('@')) return [rule, '&'];
  return parts;
}

/* -------------------------------------------------------------------------------------------------
 * getConfigPath
 * -----------------------------------------------------------------------------------------------*/

function getConfigPath(cwd: string, path?: string, type?: ProjectType) {
  if (path) return pathe.join(cwd, path);
  const existing = getConfigPaths(cwd).find((file) => fs.existsSync(file));
  return existing || pathe.join(cwd, DEFAULT_PATHS[type || 'js']);
}

function getConfigPaths(cwd: string, path?: string) {
  const paths = path ? [path] : Object.values(DEFAULT_PATHS);
  return paths.map((file) => pathe.join(cwd, file));
}

/* -------------------------------------------------------------------------------------------------
 * getConfigAtPath
 * -----------------------------------------------------------------------------------------------*/

function getConfigAtPath(
  path: string,
  opts: { cache: boolean } = { cache: true }
): Tokenami.Config {
  const ext = pathe.extname(path);
  const config = ((): unknown => {
    if (['.mjs', '.ts', '.cts', '.mts'].includes(ext)) {
      return lazyJiti({ cache: opts.cache })(path);
    }

    try {
      if (!opts.cache) delete require.cache[require.resolve(path)];
      return require(path);
    } catch {
      return lazyJiti({ cache: opts.cache })(path);
    }
  })();

  return resolveConfig(path, config);
}

function resolveConfig(path: string, config: unknown): Tokenami.Config {
  const exported =
    config && typeof config === 'object' && 'default' in config ? config.default : config;
  if (typeof exported !== 'function') {
    throw new TypeError(
      `Expected ${path} to export a function returning the Tokenami config. Use () => createConfig(...).`
    );
  }
  const getConfig = exported as () => Partial<Tokenami.Config> | undefined;
  const result = getConfig();
  if (!Array.isArray(result?.include)) {
    throw new TypeError(`\`include\` must be an array in ${path}.`);
  }
  if (!result.system) {
    throw new TypeError(`\`system\` is missing in ${path}.`);
  }
  return result as Tokenami.Config;
}

// Jiti delegates CommonJS and JSON to Node. Those imports can be missing from
// module.children, but both loaders populate the same cache during synchronous evaluation.
function createConfigLoader(
  { sys, WatchFileKind }: Pick<typeof ts, 'sys' | 'WatchFileKind'>,
  onChange: (file: string) => void
) {
  const watchers = new Map<string, ts.FileWatcher>();
  const require = createRequire(__filename);

  function load(path: string) {
    const root = require.resolve(path);
    delete require.cache[root];
    const cachedFiles = Object.keys(require.cache);
    const existing = new Set(cachedFiles);
    const imports = new Set<string>();
    function track(file: string) {
      const isDependency = pathe.normalize(file).includes('/node_modules/');
      if (file !== root && !isDependency) imports.add(file);
    }

    // Failed modules disappear from require.cache. Bypass Jiti's disk cache
    // so the transform sees each import before it can fail.
    const loadModule = createJiti(__filename, {
      cache: false,
      interopDefault: true,
      transform(options) {
        if (options.filename) track(options.filename);
        return transformConfig(options);
      },
    });
    let config: Tokenami.Config | undefined;
    try {
      const exported: unknown = loadModule(root);
      config = resolveConfig(path, exported);
      return config;
    } finally {
      const loadedFiles = Object.keys(require.cache);
      for (const file of loadedFiles) {
        if (!existing.has(file)) track(file);
      }
      for (const file of [root, ...imports]) delete require.cache[file];
      // A failed load may stop before reaching a previously watched import.
      if (!config) {
        for (const file of watchers.keys()) imports.add(file);
      }
      updateWatchers(imports);
    }
  }

  function updateWatchers(imports: ReadonlySet<string>) {
    for (const [file, watcher] of watchers) {
      if (imports.has(file)) continue;
      watcher.close();
      watchers.delete(file);
    }
    for (const file of imports) {
      if (watchers.has(file)) continue;
      // File system events can miss edits immediately after a watcher is registered.
      const watcher = sys.watchFile?.(file, onChange, 500, {
        watchFile: WatchFileKind.DynamicPriorityPolling,
      });
      if (watcher) watchers.set(file, watcher);
    }
  }

  function dispose() {
    for (const watcher of watchers.values()) watcher.close();
    watchers.clear();
  }

  return { load, dispose };
}

/* -------------------------------------------------------------------------------------------------
 * getTypeDefsPath
 * -----------------------------------------------------------------------------------------------*/

function getTypeDefsPath(configPath: string) {
  const dirname = pathe.dirname(configPath);
  return `${dirname}/tokenami.env.d.ts`;
}

/* -------------------------------------------------------------------------------------------------
 * getThemeValuesByTokenValues
 * -----------------------------------------------------------------------------------------------*/

function getThemeValuesByTokenValues(tokenValues: Tokenami.TokenValue[], theme: Tokenami.Theme) {
  return getUsedThemeValues(tokenValues, [theme])[0]!;
}

// Follow references across mode boundaries. A root gradient can reference a
// colour defined only in a mode, or a mode can reference a root token.
function getUsedThemeValues(tokenValues: Tokenami.TokenValue[], themes: Tokenami.Theme[]) {
  const usedThemes = themes.map((theme) => {
    const values: Record<string, string> = {};
    return { theme, values };
  });
  const seen = new Set<string>();

  function visit(token: Tokenami.TokenValue) {
    const { property, themeKey, token: name } = Tokenami.getTokenValueParts(token);
    if (seen.has(property)) return;
    seen.add(property);
    for (const { theme, values } of usedThemes) {
      const value = theme[themeKey]?.[name];
      if (value == null) continue;
      const text = String(value);
      values[property] = text;
      const variables = text.matchAll(CSS_VARIABLE_REGEX);
      for (const match of variables) {
        if (!isThemeReference(text, match.index)) continue;
        const [variable] = match;
        const reference = Tokenami.TokenValue.safeParse(`var(${variable})`);
        if (reference.success) visit(reference.output);
      }
    }
  }

  const sortedValues = [...tokenValues].sort();
  for (const token of sortedValues) visit(token);
  return usedThemes.map(({ values }) => values);
}

// Theme values can contain declarations as well as references, e.g. ---via: var(--colour).
function isThemeReference(value: string, offset: number) {
  return value.slice(0, offset).trimEnd().endsWith('var(');
}

function replaceThemeReferences(value: string, replace: (variable: string) => string) {
  return value.replace(CSS_VARIABLE_REGEX, (variable, offset: number) =>
    isThemeReference(value, offset) ? replace(variable) : variable
  );
}

/* -------------------------------------------------------------------------------------------------
 * getThemeFromConfig
 * -----------------------------------------------------------------------------------------------*/

function getThemeFromConfig(themeConfig: Tokenami.Config['system']['theme']): {
  modes: Tokenami.ThemeModes['modes'];
  root: Tokenami.Theme;
} {
  if ('modes' in themeConfig) {
    const config = themeConfig as Tokenami.ThemeModes;
    return { modes: config.modes, root: config.root };
  }
  const { root, ...base } = themeConfig;
  return { modes: {}, root: base };
}

/* -------------------------------------------------------------------------------------------------
 * getThemeValuesByThemeMode
 * -----------------------------------------------------------------------------------------------*/

type Mode = string & {};
type ThemeValue = string & {};

function getThemeValuesByThemeMode(
  tokenValue: Tokenami.TokenValue,
  themeConfig: Tokenami.Config['system']['theme']
): Record<Mode, ThemeValue> {
  const theme = getThemeFromConfig(themeConfig);
  const parts = Tokenami.getTokenValueParts(tokenValue);
  const modeThemeEntries: [string, Tokenami.Theme][] = Object.entries(theme.modes);
  const modeValues = modeThemeEntries.concat([['root', theme.root]]).flatMap(([mode, theme]) => {
    const value = theme[parts.themeKey]?.[parts.token];
    return value == null ? [] : [[mode, String(value)] as const];
  });
  return Object.fromEntries(modeValues);
}

/* -------------------------------------------------------------------------------------------------
 * generateConfig
 * -----------------------------------------------------------------------------------------------*/

function generateConfig(include: string, configPath: string) {
  const filename = pathe.basename(configPath);
  const configStubPath = pathe.resolve(__dirname, `../stubs/${filename}`);
  const configStub = fs.readFileSync(configStubPath, 'utf8');
  return configStub.replace('include: []', `include: [${include}]`);
}

/* -------------------------------------------------------------------------------------------------
 * mergedConfigs
 * -----------------------------------------------------------------------------------------------*/

function mergedConfigs(theirs: Tokenami.Config): Tokenami.Config {
  return theirs;
}

/* -------------------------------------------------------------------------------------------------
 * generateTypeDefs
 * -----------------------------------------------------------------------------------------------*/

function generateTypeDefs(configPath: string, stubPath = '../stubs/tokenami.env.d.ts') {
  const parsed = pathe.parse(configPath);
  const typeDefStubPath = pathe.resolve(__dirname, stubPath);
  const typeDefStub = fs.readFileSync(typeDefStubPath, 'utf8');
  return typeDefStub.replace('tokenami.config', parsed.name);
}

/* -------------------------------------------------------------------------------------------------
 * getValidProperties
 * -----------------------------------------------------------------------------------------------*/

function getValidProperties(config: Tokenami.Config): Set<string> {
  return new Set([
    ...supportedProperties,
    ...Object.keys(config.system.properties || {}),
    ...Object.keys(config.system.customProperties || {}),
    ...Object.keys(config.system.aliases || {}),
  ]);
}

/* -------------------------------------------------------------------------------------------------
 * findTokens
 * -----------------------------------------------------------------------------------------------*/

// Only quoted selectors containing a JS escape need the TypeScript scanner. Match the
// opening quote alone so tokens inside a string that isn't a selector are still found.
const ESCAPED_SELECTOR = /["'`](?=--(?:[\w-]+_)?\{[^{}\\]*(?:\}[\w-]*)?\\)/;
const TOKEN_WITH_ESCAPE = new RegExp(
  `${ESCAPED_SELECTOR.source}|${CSS_VARIABLE_REGEX.source}`,
  'g'
);

function* findTokens(content: string) {
  const pattern = content.includes('\\') ? TOKEN_WITH_ESCAPE : CSS_VARIABLE_REGEX;
  let scanner: ts.Scanner | undefined;
  let remaining = content;
  while (remaining) {
    const source = remaining;
    remaining = '';
    const matches = source.matchAll(pattern);
    for (const match of matches) {
      const [token] = match;
      if (Tokenami.isTokenProperty(token)) {
        yield Tokenami.stringifyProperty(token);
        continue;
      }

      scanner ??= ts.createScanner(ts.ScriptTarget.Latest, false);
      scanner.setText(source, match.index);
      const kind = scanner.scan();
      const key = scanner.getTokenValue();
      const isString =
        kind === ts.SyntaxKind.StringLiteral ||
        kind === ts.SyntaxKind.NoSubstitutionTemplateLiteral;
      if (isString && /^--(?:[\w-]+_)?\{[^{}]+\}_[\w-]+$/.test(key)) {
        yield key;
        // An escaped brace can hide where the selector ends, so restart after the string.
        const end = scanner.getTextPos();
        remaining = source.slice(end);
        break;
      }
    }
  }
}

function findUniqueTokens(content: string) {
  const tokens = [...findTokens(content)];
  return unique(tokens);
}

/* -------------------------------------------------------------------------------------------------
 * unique
 * -----------------------------------------------------------------------------------------------*/

function unique<T>(items: T[]) {
  return Array.from(new Set(items));
}

/* ---------------------------------------------------------------------------------------------- */

type Options = { cache?: boolean };
type Jiti = ReturnType<typeof createJiti>;
const jitiCache: Record<string, Jiti> = {};

function transformConfig({ source }: { source: string }) {
  return transform(source, { transforms: ['typescript', 'imports'] });
}

function lazyJiti(options: Options = {}) {
  const cacheId = JSON.stringify(options);
  return (jitiCache[cacheId] ??= createJiti(__filename, {
    transform: transformConfig,
    interopDefault: true,
    requireCache: options.cache,
  }));
}

/* ---------------------------------------------------------------------------------------------- */

export {
  decodeArbitrarySelector,
  getSelectorFromConfig,
  mergedConfigs,
  getOutputPath,
  getConfigPath,
  getConfigPaths,
  getConfigAtPath,
  createConfigLoader,
  getTypeDefsPath,
  generateConfig,
  generateTypeDefs,
  getValidProperties,
  getThemeValuesByTokenValues,
  getUsedThemeValues,
  replaceThemeReferences,
  getThemeFromConfig,
  getThemeValuesByThemeMode,
  findTokens,
  findUniqueTokens,
  unique,
};
