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
  const config = (() => {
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
  const result = exported() as Partial<Tokenami.Config> | undefined;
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
    const existing = new Set(Object.keys(require.cache));
    const imports = new Set<string>();
    function track(file: string) {
      if (file !== root && !pathe.normalize(file).includes('/node_modules/')) imports.add(file);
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
      config = resolveConfig(path, loadModule(root));
      return config;
    } finally {
      for (const file of Object.keys(require.cache)) {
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

  function updateWatchers(imports: Set<string>) {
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
  const values = themes.map(() => ({}) as Record<string, string>);
  const seen = new Set<string>();

  function visit(token: Tokenami.TokenValue) {
    const { property, themeKey, token: name } = Tokenami.getTokenValueParts(token);
    if (seen.has(property)) return;
    seen.add(property);
    themes.forEach((theme, index) => {
      const value = theme[themeKey]?.[name];
      if (value == null) return;
      const text = String(value);
      values[index]![property] = text;
      for (const match of text.matchAll(CSS_VARIABLE_REGEX)) {
        if (!isThemeReference(text, match.index)) continue;
        const [variable] = match;
        const reference = Tokenami.TokenValue.safeParse(`var(${variable})`);
        if (reference.success) visit(reference.output);
      }
    });
  }

  for (const token of [...tokenValues].sort()) visit(token);
  return values;
}

// Theme values can contain declarations as well as references, e.g. ---via: var(--colour).
function isThemeReference(value: string, offset: number) {
  return value.slice(0, offset).trimEnd().endsWith('var(');
}

function replaceThemeReferences(value: string, replace: (variable: string) => string) {
  return value.replace(CSS_VARIABLE_REGEX, (variable, offset) =>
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
  const { modes = {}, root, ...base } = themeConfig;
  if ('modes' in themeConfig) {
    const config = themeConfig as Tokenami.ThemeModes;
    return { modes: config.modes, root: config.root };
  }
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

// Only quoted selectors containing a JS escape need the TypeScript scanner.
const ESCAPED_SELECTOR = /["'`]--(?:[\w-]+_)?\{[^{}\\]*(?:\}[\w-]*)?\\/;
const TOKEN_WITH_ESCAPE = ESCAPED_SELECTOR.source + '|' + CSS_VARIABLE_REGEX.source;

function* findTokens(content: string) {
  const pattern = new RegExp(
    content.includes('\\') ? TOKEN_WITH_ESCAPE : CSS_VARIABLE_REGEX.source,
    'g'
  );
  let scanner: ts.Scanner | undefined;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(content))) {
    if (Tokenami.isTokenProperty(match[0])) {
      yield Tokenami.stringifyProperty(match[0]);
      continue;
    }

    scanner ??= ts.createScanner(
      ts.ScriptTarget.Latest,
      false,
      ts.LanguageVariant.Standard,
      content
    );
    scanner.setTextPos(match.index);
    const kind = scanner.scan();
    const key = scanner.getTokenValue();
    if (
      (kind === ts.SyntaxKind.StringLiteral ||
        kind === ts.SyntaxKind.NoSubstitutionTemplateLiteral) &&
      /^--(?:[\w-]+_)?\{[^{}]+\}_[\w-]+$/.test(key)
    ) {
      yield key;
      pattern.lastIndex = scanner.getTextPos();
    } else {
      pattern.lastIndex = match.index + 1;
    }
  }
}

function findUniqueTokens(content: string) {
  return unique(Array.from(findTokens(content)));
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
