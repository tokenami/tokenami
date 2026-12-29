import { mkdtempSync, mkdirSync, realpathSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import ts from 'typescript/lib/tsserverlibrary.js';
import { TokenProperty, type Config } from '@tokenami/config';
import {
  TYPE_NOT_ASSIGNABLE,
  NO_PROPERTIES_IN_COMMON,
  UNION_TOO_COMPLEX,
  NO_MATCHING_OVERLOAD,
  TYPE_NOT_ASSIGNABLE_WITH_SUGGESTION,
  EXPECT_EXTRACTABLE_COMPOSE,
  INVALID_VALUE,
  MATCHING_SELECTOR,
  MATCHING_TOKEN,
  REPEATED_ARBITRARY_SELECTOR,
  SELECTOR_ORDER,
} from './ts-plugin/error-codes';
import { TokenamiDiagnostics } from './ts-plugin/diagnostics';
import { TokenamiCompletions } from './ts-plugin/completions';
import { ComposeMatcher } from './compose-matcher';
import { RepeatedSelectors } from './ts-plugin/repeated-selector';
import { createTSPlugin } from './ts-plugin/plugin';

const testConfigPath = 'tokenami.config.ts';
const testConfig: Config = {
  include: ['**/*'],
  output: 'tokenami.css',
  system: {
    themeSelector: () => '',
    theme: { color: { accent: '#ff0000' } },
    queries: {
      md: '@media (min-width: 768px)',
      lg: '@media (min-width: 1024px)',
    },
    selectors: {
      hover: '&:hover',
      before: '&::before',
    },
  },
};

function createPluginTestContext(
  code = '',
  relativePath = 'test.tsx',
  config = testConfig,
  cwd = createTokenamiProject(config),
  options: ts.CompilerOptions = {},
  configPath?: string
) {
  const fileName = join(cwd, relativePath);
  const files = new Map([[fileName, code]]);
  const languageService = createLanguageService(files, options);
  const refreshDiagnostics = vi.fn();
  const log = vi.fn();
  const plugin = createTSPlugin({ typescript: ts }).create({
    languageService,
    config: { configPath },
    project: {
      getCurrentDirectory: () => cwd,
      getFileNames: () => [...files.keys()],
      projectService: { logger: { info: log } },
      refreshDiagnostics,
    },
  } as unknown as ts.server.PluginCreateInfo);
  let disposed = false;
  function dispose() {
    if (disposed) return;
    disposed = true;
    plugin.dispose();
  }
  onTestFinished(dispose);

  const semanticDiagnostics = (path = relativePath) =>
    plugin.getSemanticDiagnostics(join(cwd, path));
  return {
    fileName,
    log,
    languageService,
    refreshDiagnostics,
    dispose,
    removeFile: (path: string) => files.delete(join(cwd, path)),
    setFile: (path: string, text: string) => files.set(join(cwd, path), text),
    semanticDiagnostics,
    warnings: (path = relativePath) =>
      semanticDiagnostics(path).filter((d) => d.code === REPEATED_ARBITRARY_SELECTOR),
    fixesFor(literal: string, codeNumber = MATCHING_TOKEN, preferences: ts.UserPreferences = {}) {
      const start = code.indexOf(literal);
      return plugin.getCodeFixesAtPosition(
        fileName,
        start,
        start + literal.length,
        [codeNumber],
        {},
        preferences
      );
    },
    diagnostics(input: string) {
      return getDiagnosticsWithConfig(input, config);
    },
    completionDetails(position: number, { name, source }: ts.CompletionEntry) {
      return plugin.getCompletionEntryDetails(fileName, position, name, {}, source, {}, undefined);
    },
    completionInfoAfter(search: string) {
      const start = code.indexOf(search);
      if (start < 0) throw new Error(`Missing test input: ${search}`);
      return plugin.getCompletionsAtPosition(fileName, start + search.length, {});
    },
    completionsAfter(search: string) {
      return this.completionInfoAfter(search)?.entries ?? [];
    },
    quickInfoDocs(search: string) {
      const position = code.indexOf('--color', code.indexOf(search)) + 2;
      const quickInfo = plugin.getQuickInfoAtPosition(fileName, position);
      return quickInfo?.documentation?.map((part) => part.text).join('\n');
    },
  };
}

function createLanguageService(files: Map<string, string>, options: ts.CompilerOptions = {}) {
  const compilerOptions: ts.CompilerOptions = {
    allowJs: true,
    // Avoid loading browser globals and workspace @types for every editor fixture.
    lib: ['lib.esnext.d.ts'],
    types: [],
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ESNext,
    ...options,
  };

  const host: ts.LanguageServiceHost = {
    getCompilationSettings: () => compilerOptions,
    getCurrentDirectory: () => process.cwd(),
    getDefaultLibFileName: (options) => ts.getDefaultLibFilePath(options),
    getScriptFileNames: () => Array.from(files.keys()),
    getScriptSnapshot: (name) => {
      const text = files.get(name) ?? ts.sys.readFile(name);
      return text == null ? undefined : ts.ScriptSnapshot.fromString(text);
    },
    getScriptVersion: (name) => files.get(name) ?? '1',
    fileExists: ts.sys.fileExists,
    readFile: ts.sys.readFile,
    readDirectory: ts.sys.readDirectory,
  };

  return ts.createLanguageService(host);
}

function createTokenamiProject(config: Config) {
  const cwd = mkdtempSync(join(tmpdir(), 'tokenami-ts-plugin-'));
  onTestFinished(() => rmSync(cwd, { recursive: true, force: true }));
  const configDir = join(cwd, '.tokenami');
  const configPath = join(configDir, 'tokenami.config.cjs');

  mkdirSync(configDir);
  writeFileSync(join(configDir, 'tokenami.env.d.ts'), '');
  writeFileSync(join(configDir, 'fixture.json'), JSON.stringify(config));
  writeFileSync(configPath, "module.exports = () => require('./fixture.json')");

  return cwd;
}

function createSourceFile(code: string, fileName = 'test.tsx') {
  return ts.createSourceFile(fileName, code, ts.ScriptTarget.Latest, true);
}

it('uses the editor TypeScript instance for diagnostics and completions', ({ onTestFinished }) => {
  const cwd = createTokenamiProject(testConfig);
  const file = join(cwd, 'test.ts');
  const code = "interface TokenamiStyle {} const style: TokenamiStyle = { '--oops_color': 'red' }";
  const typescript = { ...ts };
  const isPropertyAssignment = vi.spyOn(typescript, 'isPropertyAssignment');
  const plugin = createTSPlugin({ typescript }).create({
    languageService: createLanguageService(new Map([[file, code]])),
    config: { configPath: './.tokenami/tokenami.config.cjs' },
    project: {
      getCurrentDirectory: () => cwd,
      projectService: { logger: { info() {} } },
    },
  } as unknown as ts.server.PluginCreateInfo);
  onTestFinished(() => plugin.dispose());

  plugin.getSemanticDiagnostics(file);
  expect(isPropertyAssignment).toHaveBeenCalled();
  isPropertyAssignment.mockClear();
  plugin.getCompletionsAtPosition(file, code.indexOf('--oops') + 3, {});
  expect(isPropertyAssignment).toHaveBeenCalled();
});

function getDiagnosticsWithConfig(input: string, config = testConfig, fileName?: string) {
  const diagnostics = new TokenamiDiagnostics(config, { configPath: testConfigPath });
  return diagnostics.getSemanticDiagnostics(createSourceFile(input, fileName));
}

function getConfigDiagnostics(input: string, config: Config) {
  return getDiagnosticsWithConfig(input, config, testConfigPath);
}

describe('ts plugin', () => {
  it.each([
    ["'--co|lor': ''", '--color', '--color'],
    ["'--color': on ? 'var(|' : 'x'", 'var(', '$accent'],
    ["'--color': `var(|)`", 'var()', '$accent'],
    [String.raw`'--co|\u006cor': ''`, String.raw`--co\u006cor`, '--color'],
  ])('replaces only the literal contents in %s', (input, replaced, name) => {
    const [before, after] = input.split('|');
    const prefix =
      "interface TokenamiStyle { '--color': 'var(--color_accent)' } const style: TokenamiStyle = { ";
    const code = prefix + before + after + ' }';
    const ctx = createPluginTestContext(code);
    const result = ctx.completionInfoAfter(prefix + before);
    expect(result?.optionalReplacementSpan).toEqual({
      start: code.indexOf(replaced, prefix.length),
      length: replaced.length,
    });
    const entry = result?.entries.find((entry) => entry.name === name);
    expect(entry?.insertText).toBe(name === '$accent' ? 'var(--color_accent)' : '--color');
  });

  it.each([
    ['pad|', '--padding', '"--padding": ${1}'],
    ["pad|: '4px'", '--padding', '"--padding"'],
    ["hov|: 'red'", '--hover_', '"--hover_${1}"'],
    ["hov|: 'red'", '--{}_', '"--{${1}}_${2}"'],
    ['in|', '--inset', '"--inset": ${1}'],
    ['in|:', '--inset', '"--inset"'],
  ])('completes %s with %s', (input, name, insertText) => {
    const [key, rest] = input.split('|');
    const prefix = `
      interface TokenamiStyle {}
      declare function css(style: TokenamiStyle): void;
      css({ '--color': 'var(--color_accent)', `;
    const ctx = createPluginTestContext(prefix + key + rest + ' })');
    const result = ctx.completionInfoAfter(prefix + key);
    const entry = result?.entries.find((entry) => entry.name === name);
    expect(entry?.insertText).toBe(insertText);
    expect(Boolean(entry?.isSnippet)).toBe(insertText.includes('${'));
    expect(result?.optionalReplacementSpan).toEqual({
      start: prefix.length,
      length: input.indexOf('|'),
    });
  });

  it('leaves computed keys to TypeScript', () => {
    const ctx = createPluginTestContext(
      "interface TokenamiStyle {} const style: TokenamiStyle = { [pad]: '4px' }"
    );
    expect(ctx.completionsAfter('pad').some((entry) => entry.name === '--padding')).toBe(false);
  });

  it.each([
    ['col', '"--{${1}}_${2}": ${3}'],
    ["'col'", '--{${1}}_'],
  ])('inserts an arbitrary selector at %s', (key, insertText) => {
    const code = `interface TokenamiStyle {} const style: TokenamiStyle = { ${key} }`;
    const ctx = createPluginTestContext(code);
    const entries = ctx.completionsAfter('{ ' + key.slice(0, -1));
    expect(entries.find((entry) => entry.name === '--{}_')).toMatchObject({
      insertText,
      isSnippet: true,
    });
  });

  it('matches variant properties at every hyphen boundary', () => {
    const completions = new TokenamiCompletions(testConfig);
    const result = completions.propertySearch('--hover_color');
    expect(result['--hover_border-top-color']).toBeDefined();
    expect(result['--hover_border-color']).toBeDefined();
    expect(completions.propertySearch('--hover_topcol')['--hover_border-top-color']).toBeDefined();
    expect(completions.propertySearch('--hover_olor')['--hover_border-top-color']).toBeUndefined();
  });

  it.each(['hover', 'md_hover', '{&_a:hover}', 'md_{&_a:hover}'])(
    'preserves the %s variant when completing a property',
    (variant) => {
      const completions = new TokenamiCompletions(testConfig);
      const result = completions.propertySearch(`--${variant}_col`);
      expect(result[`--${variant}_color`]).toBeDefined();
      expect(result['--color']).toBeUndefined();
    }
  );

  it.each([
    ['hover', '&:hover'],
    ['md_hover', '@media (min-width: 768px), &:hover'],
  ])('describes %s property suggestions as Markdown text', (variant, description) => {
    const prefix = `interface TokenamiStyle {} const style: TokenamiStyle = { '--${variant}_col`;
    const ctx = createPluginTestContext(prefix + "': '' }");
    const entry = ctx.completionsAfter(prefix).find((item) => item.name === `--${variant}_color`);
    if (!entry) throw new Error('Missing property suggestion');
    expect(ctx.completionDetails(prefix.length, entry)?.documentation?.[0]).toEqual({
      kind: 'markdown',
      text: description,
    });
  });

  it('leaves completions to TypeScript outside the configured sources', () => {
    const prefix = `interface TokenamiStyle { '--color': 'var(--color_accent)' }
    const style: TokenamiStyle = { '--color': ac`;
    const config = { ...testConfig, include: ['src/**'] };
    const suggestions = (path: string) =>
      createPluginTestContext(prefix + 'cent }', path, config)
        .completionsAfter(prefix)
        .map((entry) => entry.name);
    expect(suggestions('src/style.ts')).toContain('$accent');
    expect(suggestions('other/style.ts')).not.toContain('$accent');
  });

  it('quotes unquoted colour tokens and previews their values against each mode', () => {
    const prefix = `interface TokenamiStyle { '--color': 'var(--surface_accent)' }
    const style: TokenamiStyle = { '--color': ac`;
    const ctx = createPluginTestContext(prefix + 'cent }', 'test.ts', {
      ...testConfig,
      system: {
        ...testConfig.system,
        theme: {
          root: { surface: { accent: '#f00' } },
          modes: { dark: { surface: { accent: 'rgba(255, 0, 0, 0.5)' } } },
        },
      },
    });
    const entry = ctx.completionsAfter(prefix).find((item) => item.name === '$accent');
    if (!entry) throw new Error('Missing colour suggestion');
    expect(entry).toMatchObject({ insertText: '"var(--surface_accent)"', kindModifiers: 'color' });
    const text = ctx.completionDetails(prefix.length, entry)?.documentation?.[0]?.text;
    expect(text).toMatch(/^rgb\(128, 0, 0\)/);
    expect(text).toContain('data:image/svg+xml;base64,');
    expect(text).toContain('#f00');
    expect(text).toContain('rgba(255, 0, 0, 0.5)');
  });

  it('keeps TypeScript suggestions and clears old token details outside token unions', () => {
    const prefix = `interface TokenamiStyle {
      '--color': 'var(--color_accent)';
      '--display': 'flex' | 'block';
    }
    const style: TokenamiStyle = { '--color': '`;
    const display = prefix + "', '--display': '";
    const ctx = createPluginTestContext(display + "' }");
    const entry = ctx.completionsAfter(prefix).find((item) => item.name === '$accent');
    if (!entry) throw new Error('Missing colour suggestion');
    expect(ctx.completionsAfter(display).map((item) => item.name)).toEqual(
      expect.arrayContaining(['flex', 'block'])
    );
    expect(ctx.completionDetails(display.length, entry)).toBeUndefined();
  });

  it('keeps same-named tokens from different scales and resolves their own details', () => {
    const prefix = "const width: 'var(--size_sm)' | 'var(--container_sm)' | 'var(--size_lg)' = '";
    const ctx = createPluginTestContext(prefix + "'", 'test.ts', {
      ...testConfig,
      system: {
        ...testConfig.system,
        theme: { size: { sm: '4px', lg: '8px' }, container: { sm: '640px' } },
      },
    });
    const original = vi.spyOn(ctx.languageService, 'getCompletionEntryDetails');
    const entries = ctx.completionsAfter(prefix);
    expect(entries).toHaveLength(3);
    for (const [name, insertText, value] of [
      ['$sm', 'var(--size_sm)', '4px'],
      ['$sm', 'var(--container_sm)', '640px'],
      ['$lg', 'var(--size_lg)', '8px'],
    ]) {
      const entry = entries.find((item) => item.labelDetails?.description === insertText);
      if (!entry) throw new Error(`Missing suggestion for ${insertText}`);
      expect(entry).toMatchObject({ name, insertText, source: insertText });
      const details = ctx.completionDetails(prefix.length, entry);
      expect(details?.documentation?.[0]?.text).toContain(value);
    }
    expect(original).not.toHaveBeenCalled();
  });

  it('sorts token value completions by theme config order', () => {
    const completions = new TokenamiCompletions({
      ...testConfig,
      system: {
        ...testConfig.system,
        theme: {
          color: {
            zebra: '#000',
            apple: '#111',
            mango: '#222',
          },
        },
      },
    });

    const result = completions.valueSearch([
      { name: "'var(--color_mango)'", kind: ts.ScriptElementKind.string, sortText: '11' },
      { name: "'var(--color_zebra)'", kind: ts.ScriptElementKind.string, sortText: '11' },
      { name: "'var(--color_apple)'", kind: ts.ScriptElementKind.string, sortText: '11' },
    ]);

    expect(Object.values(result).map((entry) => [entry.name, entry.sortText])).toEqual([
      ['$mango', '$color000002'],
      ['$zebra', '$color000000'],
      ['$apple', '$color000001'],
    ]);
  });

  describe('theme config completions', () => {
    const configPath = '.tokenami/tokenami.config.cjs';
    const config = {
      ...testConfig,
      system: {
        ...testConfig.system,
        theme: {
          color: { purple9: '#909', purple11: '#707', keyword: 'red' },
          gradient: { purple9: 'linear-gradient(red, blue)' },
        },
      },
    };
    const code = `
      createConfig({
        system: {
          selectors: { hover: 'pur' },
          theme: {
            color: { ...palette, keyword: 'pur', accent: 'var(--color_pur)' },
            'gradient': {
              hero: 'linear-gradient(135deg, pur, transparent)',
              card: \`linear-gradient(\${angle}, pur, transparent)\`,
              fallback: 'var(--color_pu, red)',
              partial: 'var(--color_purple',
            },
          },
        },
      });
    `;
    let ctx: ReturnType<typeof createPluginTestContext>;
    beforeEach(() => {
      ctx = createPluginTestContext(code, configPath, config);
    });

    function complete(search: string, value: string) {
      const entry = ctx.completionsAfter(search).find((entry) => entry.name === value)!;
      expect(entry.filterText).toMatch(/^purple/);
      const { start, length } = entry.replacementSpan!;
      return code.slice(0, start) + entry.insertText + code.slice(start + length);
    }

    it('marks invalid compose patterns without disabling completions or valid aliases', () => {
      const source = `
        createConfig({ composeFunctions: ['ui.[a-z', 'styled', '('],
          system: {
            theme: { color: { keyword: 'pur' } },
          },
        });
        styled({ '--color': dynamic });
      `;
      const plugin = createPluginTestContext(source, configPath, {
        ...config,
        composeFunctions: ['ui.[a-z', 'styled', '('],
      });

      expect(plugin.semanticDiagnostics()).toMatchObject([
        {
          start: source.indexOf("'ui.[a-z'"),
          length: "'ui.[a-z'".length,
          messageText: expect.stringContaining('Invalid composeFunctions[0]'),
        },
        {
          start: source.indexOf("'('"),
          length: "'('".length,
          messageText: expect.stringContaining('Invalid composeFunctions[2]'),
        },
        { start: source.indexOf('dynamic'), code: EXPECT_EXTRACTABLE_COMPOSE },
      ]);
      expect(plugin.completionsAfter("keyword: 'pur")).toContainEqual(
        expect.objectContaining({ name: 'var(--color_purple11)' })
      );
    });

    it('reports an invalid pattern even when the config omits createConfig', () => {
      const plugin = createPluginTestContext(
        "module.exports = () => ({ composeFunctions: ['['] })",
        configPath,
        {
          ...config,
          composeFunctions: ['['],
        }
      );
      expect(plugin.semanticDiagnostics()).toMatchObject([
        { messageText: expect.stringContaining('Invalid composeFunctions[0]') },
      ]);
    });

    it('replaces a bare fragment or a partially written variable without duplicating quotes or parentheses', () => {
      const value = 'var(--color_purple11)';
      expect(complete("keyword: 'pur", value)).toContain("keyword: 'var(--color_purple11)'");
      expect(complete('var(--color_pur', value)).toContain("accent: 'var(--color_purple11)'");
    });

    it('preserves template substitutions and existing var() fallbacks', () => {
      const value = 'var(--color_purple11)';
      expect(complete('angle}, pur', value)).toContain(
        '${angle}, var(--color_purple11), transparent'
      );
      expect(complete("fallback: 'var(--color_pu", value)).toContain('var(--color_purple11, red)');
      expect(complete("partial: 'var(--color_purple", value)).toContain(
        "partial: 'var(--color_purple11)'"
      );
    });

    it('ranks the current category first while retaining duplicate names across categories', () => {
      const sorted = (search: string) =>
        ctx
          .completionsAfter(search)
          .sort((a, b) => a.sortText.localeCompare(b.sortText))
          .map((entry) => entry.name);
      expect(sorted("keyword: 'pur")).toEqual([
        'var(--color_purple9)',
        'var(--color_purple11)',
        'var(--gradient_purple9)',
      ]);
      expect(sorted('135deg, pur')[0]).toBe('var(--gradient_purple9)');
      expect(complete('135deg, pur', 'var(--color_purple9)')).toContain(
        'linear-gradient(135deg, var(--color_purple9), transparent)'
      );
    });

    it('includes root and mode tokens in a mode value', () => {
      const modes = createPluginTestContext(
        "createConfig({ system: { theme: { modes: { dark: { color: { label: '' } } } } } })",
        configPath,
        {
          ...testConfig,
          system: {
            ...testConfig.system,
            theme: {
              root: { color: { paper: 'white' }, size: { sm: 1 } },
              modes: { dark: testConfig.system.theme },
            },
          },
        }
      );
      expect(modes.completionsAfter("label: '").map((entry) => entry.name)).toEqual(
        expect.arrayContaining(['var(--size_sm)', 'var(--color_paper)', 'var(--color_accent)'])
      );
    });

    it('leaves keys, unrelated strings and other files alone', () => {
      const other = createPluginTestContext(code);
      for (const entries of [
        ctx.completionsAfter('keyw'),
        ctx.completionsAfter("hover: 'pur"),
        other.completionsAfter("keyword: 'pur"),
      ]) {
        expect(entries.some((entry) => entry.name.startsWith('var(--'))).toBe(false);
      }
    });
  });

  it('adds quick info documentation for quoted token values in tokenami objects only', () => {
    const fileName = 'test.ts';
    const code = `
      interface TokenamiProperties {
        '--color'?: 'var(--color_accent)';
      }

      declare const css: {
        (styles: TokenamiProperties): void;
        compose(styles: TokenamiProperties): void;
      };

      const plain = { '--color': 'var(--color_accent)' };
      css({ '--color': 'var(--color_accent)' });
      css.compose({ '--color': 'var(--color_accent)' });
    `;
    const ctx = createPluginTestContext(code, fileName);

    expect(ctx.quickInfoDocs('plain =')).not.toContain('#ff0000');
    expect(ctx.quickInfoDocs('css({')).toContain('#ff0000');
    expect(ctx.quickInfoDocs('compose({')).toContain('#ff0000');
  });

  it.each(['missing', 'broken', 'deleted'])(
    'recovers from a %s config without restarting the language service',
    (state) => {
      const cwd = createTokenamiProject(testConfig);
      const configPath = join(cwd, '.tokenami/tokenami.config.cjs');
      if (state === 'missing') rmSync(configPath);
      if (state === 'broken') writeFileSync(configPath, 'module.exports =');

      const watcher = vi.spyOn(ts.sys, 'watchFile').mockReturnValue({ close() {} });
      const write = vi.spyOn(ts.sys, 'writeFile');
      onTestFinished(() => {
        watcher.mockRestore();
        write.mockRestore();
      });
      const ctx = createPluginTestContext(
        "const styles = { '--hvoer_color': 'red' };",
        'test.ts',
        testConfig,
        cwd
      );
      const notify = (event: ts.FileWatcherEventKind) => {
        const watcherCall = watcher.mock.calls.find(([path]) => path === configPath);
        if (!watcherCall) throw new Error('No config watcher');
        watcherCall[1](configPath, event);
      };

      if (state === 'deleted') {
        rmSync(configPath);
        notify(ts.FileWatcherEventKind.Deleted);
      }
      expect(ctx.semanticDiagnostics()).toEqual([]);
      writeFileSync(configPath, "module.exports = () => require('./fixture.json')");
      notify(
        state === 'broken' ? ts.FileWatcherEventKind.Changed : ts.FileWatcherEventKind.Created
      );
      expect(ctx.semanticDiagnostics()).toMatchObject([
        { messageText: expect.stringContaining('hvoer') },
      ]);
      notify(ts.FileWatcherEventKind.Changed);
      expect(write).toHaveBeenCalledTimes(1);
    }
  );

  it.each(['ts', 'js', 'cjs'])('tracks .%s imports across config edits', (ext) => {
    const cwd = realpathSync(createTokenamiProject(testConfig));
    writeFileSync(join(cwd, 'package.json'), '{"type":"module"}');
    const config = join(
      cwd,
      ext === 'js' ? '.tokenami/tokenami.config.js' : '.tokenami/tokenami.config.ts'
    );
    const exportValue = ext === 'cjs' ? 'module.exports =' : 'export default';
    const theme = join(cwd, `theme.${ext}`);
    const colors = join(cwd, `colors.${ext}`);
    writeFileSync(
      config,
      `import theme from '../theme.${ext}'; export default () => ({ include: ['**/*'], system: { theme } });`
    );
    const source =
      ext === 'cjs'
        ? "module.exports = { color: require('./colors.cjs') };"
        : `import color from './colors.${ext}'; export default { color };`;
    writeFileSync(theme, source);
    writeFileSync(colors, `${exportValue} {`);

    const watchers = new Map<string, ts.FileWatcherCallback>();
    const watcher = vi.spyOn(ts.sys, 'watchFile').mockImplementation((path, callback) => {
      watchers.set(path, callback);
      return { close: () => watchers.delete(path) };
    });
    onTestFinished(() => watcher.mockRestore());
    const open = () =>
      createPluginTestContext(
        "const styles = { '--color': 'var(--color_accent)' };",
        'test.ts',
        testConfig,
        cwd
      );
    const ctx = open();
    expect(ctx.semanticDiagnostics()).toEqual([]);
    expect(watchers.has(theme)).toBe(true);
    expect(watchers.has(colors)).toBe(true);
    writeFileSync(colors, `${exportValue} { primary: 'red' };`);
    watchers.get(colors)?.(colors, ts.FileWatcherEventKind.Changed);
    expect(ctx.semanticDiagnostics()).toMatchObject([
      { messageText: expect.stringContaining('accent') },
    ]);

    writeFileSync(theme, `${exportValue} { color: { accent: 'blue' } };`);
    watchers.get(theme)?.(theme, ts.FileWatcherEventKind.Changed);
    expect(ctx.semanticDiagnostics()).toEqual([]);
    expect(watchers.has(colors)).toBe(false);
    ctx.dispose();
    expect(watchers.size).toBe(0);

    writeFileSync(theme, `${exportValue} { color: { primary: 'blue' } };`);
    const reopened = open();
    expect(reopened.semanticDiagnostics()).toMatchObject([
      { messageText: expect.stringContaining('accent') },
    ]);
  });

  it('keeps TypeScript errors and reports a missing env file only on the config', ({
    onTestFinished,
  }) => {
    const cwd = mkdtempSync(join(tmpdir(), 'tokenami-ts-plugin-'));
    onTestFinished(() => rmSync(cwd, { recursive: true, force: true }));
    const configPath = join(cwd, 'tokenami.config.ts');
    const refreshDiagnostics = vi.fn();
    const watcher = vi.spyOn(ts.sys, 'watchFile').mockReturnValue({ close() {} });
    onTestFinished(() => watcher.mockRestore());

    function saveConfig(token: string) {
      const code = `
        const createConfig = (config) => config;
        export default () => createConfig({
          include: [],
          system: {
            theme: { color: { sky1: 'blue', code: 'var(--color_${token})' } },
          },
        });
      `;
      writeFileSync(configPath, code);
      return ts.createSourceFile(configPath, code, ts.ScriptTarget.Latest, true);
    }

    let sourceFile = saveConfig('sky1');
    const original = { code: 2322, messageText: 'Type mismatch' };
    const getSemanticDiagnostics = vi.fn(() => [original]);
    const getCompletionsAtPosition = vi.fn();
    const plugin = createTSPlugin({ typescript: ts }).create({
      languageService: {
        getCompletionsAtPosition,
        getSemanticDiagnostics,
        dispose: vi.fn(),
        getProgram: () => ({ getSourceFile: () => sourceFile, getSourceFiles: () => [sourceFile] }),
      },
      config: { configPath: './tokenami.config.ts' },
      project: {
        getCurrentDirectory: () => cwd,
        projectService: { logger: { info: () => {} } },
        refreshDiagnostics,
      },
    } as unknown as ts.server.PluginCreateInfo);
    onTestFinished(() => plugin.dispose());
    const envPath = join(cwd, 'tokenami.env.d.ts');
    const missingEnv = {
      category: ts.DiagnosticCategory.Error,
      messageText: expect.stringContaining('tokenami.env.d.ts'),
      start: sourceFile.text.indexOf('export default'),
      length: 'export'.length,
    };
    expect(plugin.getSemanticDiagnostics(configPath)).toMatchObject([missingEnv, original]);
    expect(plugin.getSemanticDiagnostics(join(cwd, 'app.ts'))).toEqual([original]);
    getSemanticDiagnostics.mockReturnValue([]);

    plugin.getCompletionsAtPosition(configPath, 0, undefined);
    expect(getCompletionsAtPosition).toHaveBeenCalledWith(configPath, 0, undefined);

    const configChanged = watcher.mock.calls.find(([path]) => path === configPath)![1];
    sourceFile = saveConfig('sky99');
    configChanged(configPath, ts.FileWatcherEventKind.Changed);
    expect(plugin.getSemanticDiagnostics(configPath)).toMatchObject([missingEnv]);

    const [, envChanged, interval] = watcher.mock.calls.find(([path]) => path === envPath)!;
    expect(interval).toBeGreaterThan(0);
    writeFileSync(envPath, "import config from './tokenami.config.js';");
    envChanged(envPath, ts.FileWatcherEventKind.Created);
    expect(plugin.getSemanticDiagnostics(configPath)).toMatchObject([
      { messageText: expect.stringContaining('color.sky99') },
    ]);

    sourceFile = saveConfig('sky1');
    configChanged(configPath, ts.FileWatcherEventKind.Changed);
    expect(plugin.getSemanticDiagnostics(configPath)).toEqual([]);

    rmSync(envPath);
    envChanged(envPath, ts.FileWatcherEventKind.Deleted);
    expect(plugin.getSemanticDiagnostics(configPath)).toMatchObject([missingEnv]);
    expect(refreshDiagnostics).toHaveBeenCalled();
  });

  describe('diagnostics', () => {
    it('respects @ts-ignore on compose calls and individual token properties', () => {
      const diagnostics = getDiagnosticsWithConfig(`
        // @ts-ignore
        css.compose({ ...base });
        css({
          // @ts-ignore
          '--hvoer_color': 'red',
          '--focsu_color': 'blue',
        });
      `);
      expect(diagnostics).toMatchObject([
        { messageText: expect.stringContaining("Selector 'focsu'") },
      ]);
    });

    it('checks escaped property prefixes', () => {
      const source = String.raw`css({ '\x2d\u002dhvoer_color': 'red' });`;
      expect(getDiagnosticsWithConfig(source)).toMatchObject([
        { messageText: expect.stringContaining("Selector 'hvoer'") },
      ]);
    });

    it('checks compose aliases in files without token keys', () => {
      const diagnostics = getDiagnosticsWithConfig('styled({ ...base })', {
        ...testConfig,
        composeFunctions: ['styled'],
      });
      expect(diagnostics).toMatchObject([
        { messageText: expect.stringContaining('statically extractable') },
      ]);
    });

    function mockBatches(onTestFinished: (fn: () => void) => void) {
      vi.useFakeTimers({ toFake: ['setImmediate', 'clearImmediate'] });
      onTestFinished(() => {
        vi.useRealTimers();
      });
    }

    it('yields between batches and reconciles edits before reporting warnings', ({
      onTestFinished,
    }) => {
      mockBatches(onTestFinished);
      const style = "export const style = { '--{&_svg}_color': 'blue' }";
      const editor = createPluginTestContext(style, 'first.ts');
      for (let i = 0; i < 70; i++) editor.setFile(`empty-${i}.ts`, 'export {}');
      editor.setFile('last.ts', style + "\nconst invalid = { '--hvoer_color': 'red' }");
      expect(editor.semanticDiagnostics('last.ts')).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ messageText: expect.stringContaining("Selector 'hvoer'") }),
        ])
      );
      expect(editor.warnings('last.ts')).toEqual([]);
      vi.advanceTimersToNextTimer();
      expect(editor.refreshDiagnostics).not.toHaveBeenCalled();
      editor.setFile('first.ts', 'export {}');
      expect(editor.warnings('last.ts')).toEqual([]);
      vi.runAllTimers();
      expect(editor.refreshDiagnostics).toHaveBeenCalledTimes(1);
      expect(editor.warnings('last.ts')).toEqual([]);
      editor.setFile('first.ts', style);
      expect(editor.warnings('last.ts')).toHaveLength(1);
    });

    it('cancels pending indexing when the editor service closes', ({ onTestFinished }) => {
      mockBatches(onTestFinished);
      const editor = createPluginTestContext("const a = { '--{&_svg}_color': 'blue' }");
      const dispose = vi.spyOn(editor.languageService, 'dispose');
      editor.semanticDiagnostics();
      editor.dispose();
      expect(dispose).toHaveBeenCalledTimes(1);
      vi.runAllTimers();
      expect(editor.refreshDiagnostics).not.toHaveBeenCalled();
    });

    it('resolves source patterns relative to the TypeScript project directory', () => {
      const config = {
        ...testConfig,
        include: ['./src/**/*.ts'],
      };
      const root = createTokenamiProject(config);
      const app = join(root, 'apps/web');
      mkdirSync(app, { recursive: true });
      const editor = createPluginTestContext(
        "const style = { '--hvoer_color': 'red' }",
        'src/a.ts',
        config,
        app,
        {},
        '../../.tokenami/tokenami.config.cjs'
      );
      expect(editor.semanticDiagnostics()).toMatchObject([
        { messageText: expect.stringContaining("Selector 'hvoer'") },
      ]);
    });

    it('checks Vue sources provided by the editor language service', () => {
      const editor = createPluginTestContext(
        "const style = { '--hvoer_color': 'red' }",
        'src/App.vue',
        { ...testConfig, include: ['src/**/*.vue'] },
        undefined,
        { allowNonTsExtensions: true } as ts.CompilerOptions
      );
      expect(editor.semanticDiagnostics()).toMatchObject([
        { messageText: expect.stringContaining("Selector 'hvoer'") },
      ]);
    });

    it('logs unmatched project patterns once', () => {
      const editor = createPluginTestContext('export {}', 'other.ts', {
        ...testConfig,
        include: ['src/**'],
      });
      editor.semanticDiagnostics();
      editor.semanticDiagnostics();
      expect(
        editor.log.mock.calls.filter(([message]) => message.includes('No project sources'))
      ).toHaveLength(1);
    });

    it('skips dependencies and declarations even with broad include patterns', () => {
      const editor = createPluginTestContext();
      for (const path of ['node_modules/lib/a.ts', 'src/a.d.ts']) {
        editor.setFile(path, "export const style = { '--hvoer_color': 'red' }");
        expect(editor.semanticDiagnostics(path)).toEqual(
          editor.languageService.getSemanticDiagnostics(join(dirname(editor.fileName), path))
        );
      }
    });

    it('limits editor diagnostics and repeated selectors to configured sources', ({
      onTestFinished,
    }) => {
      mockBatches(onTestFinished);
      const style = "export const style = { '--{&_svg}_color': 'red', '--hvoer_color': 'red' }";
      const editor = createPluginTestContext(style, 'src/a.ts', {
        ...testConfig,
        include: ['./src/**/*.{ts,tsx}', '!src/generated/**'],
        exclude: ['**/*.test.ts'],
      });
      for (const path of ['other.ts', 'src/generated/a.ts', 'src/a.test.ts']) {
        editor.setFile(path, style + '; const n: number = "x"');
        expect(editor.semanticDiagnostics(path).map((d) => d.code)).toEqual([TYPE_NOT_ASSIGNABLE]);
      }
      expect(editor.semanticDiagnostics()).toMatchObject([
        { messageText: expect.stringContaining("Selector 'hvoer'") },
      ]);
      vi.runAllTimers();
      expect(editor.warnings()).toEqual([]);
      editor.setFile('src/b.tsx', style);
      editor.warnings();
      vi.runAllTimers();
      expect(editor.warnings()).toHaveLength(1);
    });

    it('ignores declarations and dependencies when counting repeated selectors in the editor', () => {
      const style = "const style = { '--{&_svg}_color': 'red' }";
      const file = createSourceFile(style);
      const files = ['types.d.ts', '/app/node_modules/lib/styles.ts'].map((name) =>
        ts.createSourceFile(name, style, ts.ScriptTarget.Latest, true)
      );
      const diagnostics = new TokenamiDiagnostics(testConfig);
      expect(diagnostics.getSemanticDiagnostics(file, [file, ...files])).toEqual([]);
      const repeated = diagnostics.getSemanticDiagnostics(file, [file, createSourceFile(style)]);
      expect(repeated).toMatchObject([{ code: REPEATED_ARBITRARY_SELECTOR }]);
    });

    it('reports repeated selectors in project order and refreshes after edits', ({
      onTestFinished,
    }) => {
      mockBatches(onTestFinished);
      const first = "const a = { '--{&_>_svg}_color': 'blue', '--md_{&_>_svg}_color': 'red' }";
      const second = "const b = { '--md_{&_>_svg}_color': 'green' }";
      const editor = createPluginTestContext(first, 'a.ts');
      editor.setFile('b.ts', second);

      const expected = [
        {
          category: ts.DiagnosticCategory.Warning,
          start: second.indexOf("'--md"),
          messageText: "Repeated arbitrary selector '{&_>_svg}'. Consider a named selector.",
          relatedInformation: [
            {
              file: { fileName: expect.stringMatching(/a\.ts$/) },
              start: first.indexOf("'--"),
              messageText: 'First used here.',
            },
          ],
        },
      ];
      expect(editor.warnings('b.ts')).toEqual([]);
      vi.runAllTimers();
      expect(editor.refreshDiagnostics).toHaveBeenCalledTimes(1);
      expect(editor.warnings('b.ts')).toMatchObject(expected);
      expect(editor.warnings('a.ts')).toMatchObject([
        {
          start: first.indexOf("'--"),
          relatedInformation: [
            {
              file: { fileName: expect.stringMatching(/b\.ts$/) },
              start: second.indexOf("'--"),
              messageText: 'Also used here.',
            },
          ],
        },
      ]);
      expect(editor.warnings('b.ts')).toMatchObject(expected);
      editor.setFile('b.ts', 'const b = {}');
      expect(editor.warnings('a.ts')).toEqual([]);
      editor.setFile('b.ts', second);
      editor.setFile('a.ts', 'const a = {}');
      expect(editor.warnings('b.ts')).toEqual([]);
      editor.setFile('a.ts', first);
      expect(editor.warnings('b.ts')).toMatchObject(expected);
    });

    it('warns at every site as styles are added, removed or reordered', ({ onTestFinished }) => {
      mockBatches(onTestFinished);
      const style = "{ '--{&_svg}_color': 'blue' }";
      const editor = createPluginTestContext(`export const a = ${style}`, 'a.ts');
      expect(editor.warnings('a.ts')).toEqual([]);
      vi.runAllTimers();
      editor.setFile('b.ts', `export const b = ${style}`);
      editor.setFile('c.ts', `export const c = ${style}`);
      expect(editor.warnings('b.ts')).toHaveLength(1);
      expect(editor.warnings('c.ts')).toHaveLength(1);
      editor.setFile('a.ts', `export const a = [${style}, ${style}]`);
      const [first, second] = editor.warnings('a.ts');
      expect(editor.warnings('a.ts')).toHaveLength(2);
      expect(first?.relatedInformation?.[0]?.start).toBe(second?.start);
      expect(second?.relatedInformation?.[0]?.start).toBe(first?.start);
      expect(editor.warnings('b.ts')).toHaveLength(1);
      editor.setFile('a.ts', 'export const a = {}');
      expect(editor.warnings('c.ts')[0]?.relatedInformation?.[0]?.file?.fileName).toMatch(/b\.ts$/);
      editor.removeFile('b.ts');
      expect(editor.warnings('c.ts')).toEqual([]);
      vi.runAllTimers();
      editor.setFile('b.ts', `export const b = ${style}`);
      expect(editor.warnings('b.ts')[0]?.relatedInformation?.[0]?.file?.fileName).toMatch(/c\.ts$/);
      editor.removeFile('b.ts');
      expect(editor.warnings('c.ts')).toEqual([]);
    });

    it('parses each selector property once during a project check', ({ onTestFinished }) => {
      const plugin = new TokenamiDiagnostics(testConfig);
      const key = '--{&_svg}_color';
      const file = createSourceFile(`css({ '${key}': 'blue' }); css({ '${key}': 'green' })`);
      const parse = vi.spyOn(TokenProperty, 'safeParse');
      onTestFinished(() => parse.mockRestore());

      const [diagnostics] = plugin.getProjectDiagnostics([file]);
      expect(diagnostics?.filter((d) => d.code === REPEATED_ARBITRARY_SELECTOR)).toHaveLength(2);
      expect(parse.mock.calls.filter(([input]) => input === key)).toHaveLength(2);
    });

    it('reuses first-use files when project warnings alternate between selectors', () => {
      const source = (name: string, code: string) =>
        ts.createSourceFile(name, code, ts.ScriptTarget.Latest, true);
      const svg = "css({ '--{&_svg}_color': 'blue' });";
      const icon = "css({ '--{&_i}_color': 'blue' });";
      const a = source('a.ts', svg);
      const b = source('b.ts', icon);
      const files = [a, b, source('c.ts', svg + icon), source('d.ts', svg + icon)];
      const plugin = new TokenamiDiagnostics(testConfig);
      const batches = [...plugin.getProjectDiagnostics(files)];
      const warnings = batches[3]!.filter((d) => d.code === REPEATED_ARBITRARY_SELECTOR);
      expect(warnings).toHaveLength(2);
      expect(warnings[0]?.relatedInformation?.[0]?.file).toBe(a);
      expect(warnings[1]?.relatedInformation?.[0]?.file).toBe(b);
    });

    it('formats both warning locations after eviction without rebuilding the syntax tree', () => {
      const source = (name: string, selector: string) =>
        ts.createSourceFile(
          name,
          `css({\n  '--{&_${selector}}_color': 'blue',\n});`,
          ts.ScriptTarget.Latest,
          true
        );
      const first = source('first.ts', 'svg');
      const last = source('last.ts', 'svg');
      const fillers = Array.from({ length: 16 }, (_, i) => source(`file-${i}.ts`, `item${i}`));
      const plugin = new TokenamiDiagnostics(testConfig);
      const warnings = (files: ts.SourceFile[]) =>
        [...plugin.getProjectDiagnostics(files)]
          .flat()
          .filter((d) => d.code === REPEATED_ARBITRARY_SELECTOR);
      const format = (diagnostics: ts.Diagnostic[]) =>
        ts.formatDiagnosticsWithColorAndContext(diagnostics, {
          getCanonicalFileName: (name) => name,
          getCurrentDirectory: () => '',
          getNewLine: () => '\n',
        });

      const cached = warnings([first, last]);
      const evicted = warnings([first, ...fillers, last]);
      expect(evicted).toHaveLength(2);
      expect(evicted[0]?.file).not.toHaveProperty('statements');
      expect(format(evicted)).toBe(format(cached));
    });

    it('updates the repeat count when a selector is ignored or restored', ({ onTestFinished }) => {
      mockBatches(onTestFinished);
      const style = "export const style = { '--{&_svg}_color': 'blue' }";
      const ignored = `// tokenami-ignore-next-line\n${style}`;
      const editor = createPluginTestContext(ignored, 'first.ts');
      editor.setFile('second.ts', style);
      editor.semanticDiagnostics('second.ts');
      vi.runAllTimers();
      expect(editor.refreshDiagnostics).toHaveBeenCalledTimes(1);
      expect(editor.warnings('first.ts')).toEqual([]);
      expect(editor.warnings('second.ts')).toEqual([]);

      editor.setFile('first.ts', style);
      expect(editor.warnings('second.ts')).toHaveLength(1);
      editor.setFile('first.ts', ignored);
      expect(editor.warnings('second.ts')).toEqual([]);

      editor.setFile('third.ts', style);
      expect(editor.warnings('first.ts')).toEqual([]);
      expect(editor.warnings('second.ts')[0]?.relatedInformation?.[0]?.file?.fileName).toMatch(
        /third\.ts$/
      );
      expect(editor.warnings('third.ts')[0]?.relatedInformation?.[0]?.file?.fileName).toMatch(
        /second\.ts$/
      );
    });

    it('keeps nested calls independent of the surrounding compose variants', () => {
      const plugin = new TokenamiDiagnostics(testConfig);
      const file = createSourceFile(`
        css.compose({
          '--{&_svg}_color': 'red',
          variants: { size: {
            sm: { '--{&_svg}_width': '1px' },
            lg: css({ '--{&_svg}_width': '2px' }),
          } },
        } as const);
      `);
      const [diagnostics] = plugin.getProjectDiagnostics([file]);
      const warnings = diagnostics?.filter((d) => d.code === REPEATED_ARBITRARY_SELECTOR);
      expect(warnings?.map((d) => d.start)).toEqual([
        file.text.indexOf("'--"),
        file.text.lastIndexOf("'--"),
      ]);
    });

    it('counts each configured compose call once across base and variant styles', ({
      onTestFinished,
    }) => {
      mockBatches(onTestFinished);
      const styles = `{
        '--{&_svg}_color': 'red',
        variants: { size: {
          sm: { '--{&_svg}_width': '1px' },
          lg: { '--{&_svg}_width': '2px' },
        } },
      }`;
      const editor = createPluginTestContext(`button(${styles} as const)`, 'a.ts', {
        ...testConfig,
        composeFunctions: ['button'],
      });
      expect(editor.warnings()).toEqual([]);
      vi.runAllTimers();
      expect(editor.warnings()).toEqual([]);
      editor.setFile('b.ts', `css.compose(${styles})`);
      expect(editor.warnings()).toHaveLength(1);
      expect(editor.warnings('b.ts')).toHaveLength(1);
    });

    it('skips named selectors even when a value error takes precedence', ({ onTestFinished }) => {
      mockBatches(onTestFinished);
      const editor = createPluginTestContext(
        "css({ '--{&:hover}_color': 'var(--color_missing)' })"
      );
      editor.setFile('other.ts', "css({ '--{&:hover}_color': 'red' })");
      editor.semanticDiagnostics();
      vi.runAllTimers();
      expect(editor.warnings()).toEqual([]);
      expect(editor.warnings('other.ts')).toEqual([]);
    });

    it('keeps the token fix and independent overload errors with the real strict css types', () => {
      const input = `
        import { css } from '@tokenami/css';
        import 'tokenami';
        declare module 'tokenami' {
          interface TokenamiConfig {
            strict: true;
            system: {
              properties: { color: ['color']; padding: ['space'] };
              theme: { color: { accent: 'red' }; space: { sm: '4px' } };
            };
          }
        }
        css({ '--color': 'var(--color_accentt)' });
        css({ '--color': 'var(--color_missing)' });
        css({ '--color': 'var(--color_accentt)', '--padding': 'invalid' });
      `;
      const editor = createPluginTestContext(input, 'test.ts', testConfig, undefined, {
        strict: true,
        moduleResolution: ts.ModuleResolutionKind.NodeJs,
        baseUrl: fileURLToPath(new URL('..', import.meta.url)),
        paths: {
          tokenami: ['src/declarations'],
          '@tokenami/css': ['../@tokenami-css/src'],
          '@tokenami/config': ['../@tokenami-config/src'],
        },
      });
      const location = ({ code, start }: ts.Diagnostic) => ({ code, start });
      const original = editor.languageService.getSemanticDiagnostics(editor.fileName);
      const missingKey = input.lastIndexOf("'--color'", input.indexOf('--color_missing'));
      const callError = { code: NO_MATCHING_OVERLOAD, start: input.lastIndexOf('css(') };
      expect(original.map(location)).toEqual([
        { code: NO_MATCHING_OVERLOAD, start: input.indexOf("'--color'") },
        { code: NO_MATCHING_OVERLOAD, start: missingKey },
        callError,
      ]);
      expect(editor.semanticDiagnostics().map(location)).toEqual([
        { code: INVALID_VALUE, start: input.indexOf('--color_accentt') },
        { code: INVALID_VALUE, start: input.indexOf('--color_missing') },
        { code: INVALID_VALUE, start: input.lastIndexOf('--color_accentt') },
        callError,
      ]);
      expect(editor.fixesFor('--color_accentt', INVALID_VALUE)).toMatchObject([
        { description: "Use '--color_accent'" },
      ]);
    });

    it.each([
      [TYPE_NOT_ASSIGNABLE_WITH_SUGGESTION, "'var(--color_accent)' | 'var(--color_other)'"],
      [TYPE_NOT_ASSIGNABLE, "'var(--color_accent)'"],
    ])('keeps the token quick fix instead of a duplicate TS%s', (code, type) => {
      const input = `
        declare function css(style: { '--color': ${type}, other: number }): void;
        css({ '--color': 'var(--color_accentt)', other: 'invalid' });
      `;
      const editor = createPluginTestContext(input);
      const original = editor.languageService.getSemanticDiagnostics(editor.fileName);
      expect(original[0]?.code).toBe(code);
      expect(editor.semanticDiagnostics()).toMatchObject([
        { start: input.indexOf('--color_accentt'), length: '--color_accentt'.length },
        { code: TYPE_NOT_ASSIGNABLE, start: input.indexOf("other: 'invalid'") },
      ]);
      expect(editor.fixesFor('--color_accentt', INVALID_VALUE)).toMatchObject([
        { description: "Use '--color_accent'" },
      ]);
    });

    it.each([
      ['number', 'var(--color_missing)'],
      ["'var(--color_accent)'", 'linear-gradient(var(--color_missing), red)'],
    ])('keeps independent assignment errors for %s and %s', (type, value) => {
      const input = `const style: { '--color': ${type} } = { '--color': '${value}' }`;
      expect(createPluginTestContext(input).semanticDiagnostics()).toMatchObject([
        { start: input.indexOf('--color_missing') },
        { code: TYPE_NOT_ASSIGNABLE, start: input.lastIndexOf("'--color'") },
      ]);
    });

    describe('forwarded styles', () => {
      const declarations = `
        interface TokenamiProperties { '--display'?: string }
        interface NativeStyle { color?: string }
        interface Props { style?: NativeStyle }
        declare const props: Props;
        type TokenamiCSS = { [key: symbol]: TokenamiProperties };
        declare const css: {
          (styles: TokenamiProperties, ...overrides: NativeStyle[]): { style: TokenamiCSS };
          (styles: TokenamiProperties): { style: TokenamiCSS };
        };
      `;

      it.each(['props', 'props.style'])('explains why css(%s) is invalid', (arg) => {
        const code = declarations + `css(${arg}); css({}, {}, props.style);`;
        expect(createPluginTestContext(code).semanticDiagnostics()).toMatchObject([
          {
            start: code.indexOf(`css(${arg})`) + 4,
            length: arg.length,
            category: ts.DiagnosticCategory.Error,
            messageText:
              'Expected Tokenami properties as the first argument. Pass style overrides last.',
          },
        ]);
      });

      it('distinguishes a renamed utility from a configured compose function', () => {
        const code =
          declarations +
          `
          const styles = css;
          declare const ui: {
            button: {
              (styles: TokenamiProperties): () => void;
              (styles: TokenamiProperties, options?: object): () => void;
            };
          };
          styles(props);
          ui.button(props);
        `;
        const editor = createPluginTestContext(code, 'test.tsx', {
          ...testConfig,
          composeFunctions: ['ui\\.button'],
        });
        expect(editor.semanticDiagnostics()).toMatchObject([
          { messageText: expect.stringContaining('Expected Tokenami properties') },
          { code: NO_MATCHING_OVERLOAD },
        ]);
      });

      it('keeps the overload error when the result has a non-Tokenami style', () => {
        const code = declarations.replaceAll('style: TokenamiCSS', 'style: NativeStyle');
        expect(createPluginTestContext(code + 'css(props);').semanticDiagnostics()).toMatchObject([
          { code: 2769 },
        ]);
      });

      it('removes TS2590 only for the call with a confirmed props error', () => {
        const code = declarations + 'css(props); css({});';
        const editor = createPluginTestContext(code);
        const service = editor.languageService;
        const original = service.getSemanticDiagnostics.bind(service);
        // TypeScript only produces the extra error with sufficiently complex framework types.
        vi.spyOn(service, 'getSemanticDiagnostics').mockImplementation((fileName) => {
          const complexity = (call: string) => ({
            file: service.getProgram()!.getSourceFile(fileName),
            start: code.indexOf(call),
            length: call.length,
            code: UNION_TOO_COMPLEX,
            category: ts.DiagnosticCategory.Error,
            messageText: 'Expression produces a union type that is too complex to represent.',
          });
          return [complexity('css(props)'), ...original(fileName), complexity('css({})')];
        });
        expect(editor.semanticDiagnostics()).toMatchObject([
          { start: code.indexOf('props);') },
          { code: UNION_TOO_COMPLEX, start: code.indexOf('css({})') },
        ]);
      });

      it('keeps TypeScript errors for other utilities and invalid Tokenami values', () => {
        const code =
          declarations +
          `
          declare function other(style: TokenamiProperties): void;
          other(props);
          css({ '--display': 123 });
        `;
        expect(createPluginTestContext(code).semanticDiagnostics()).toMatchObject([
          { code: NO_PROPERTIES_IN_COMMON },
          { code: NO_MATCHING_OVERLOAD },
        ]);
      });
    });

    describe('theme token quick fixes', () => {
      it.each([
        "'var(--color_accentt)'",
        '`linear-gradient(var(--color_missing), var(--color_accentt, red))`',
        "true ? 'red' : 'var(--color_accentt)'",
        '`var(--color_accentt, ${"red"})`',
        '`linear-gradient(${"red"}, var(--color_accentt))`',
      ])('corrects only the suggested identifier in %s', (value) => {
        const code = `const style = { '--background': ${value} }`;
        const editor = createPluginTestContext(code);
        const typo = '--color_accentt';
        expect(editor.semanticDiagnostics()).toContainEqual(
          expect.objectContaining({
            start: code.indexOf(typo),
            length: typo.length,
            code: INVALID_VALUE,
            messageText: "Unknown theme token 'color.accentt'. Did you mean 'var(--color_accent)'?",
          })
        );
        expect(editor.fixesFor(typo, INVALID_VALUE)).toMatchObject([
          {
            description: "Use '--color_accent'",
            changes: [
              {
                textChanges: [
                  {
                    span: { start: code.indexOf(typo), length: typo.length },
                    newText: '--color_accent',
                  },
                ],
              },
            ],
          },
        ]);
      });

      it('reports private variables without offering an inline replacement', () => {
        const code = "const style = { '--color': 'var(--_accent)' }";
        const editor = createPluginTestContext(code, 'test.tsx', {
          ...testConfig,
          system: {
            ...testConfig.system,
            customProperties: { accent: ['color'] },
          },
        });
        expect(editor.semanticDiagnostics()).toMatchObject([
          {
            start: code.indexOf('--_accent'),
            length: '--_accent'.length,
            category: ts.DiagnosticCategory.Error,
            code: INVALID_VALUE,
            messageText: "Cannot reference private variable '--_accent'.",
          },
        ]);
        expect(editor.fixesFor('--_accent', INVALID_VALUE)).toEqual([]);
      });

      it('skips missing tokens, mismatched requests and escaped source offsets', () => {
        const editor = createPluginTestContext(
          "const style = { '--color': 'var(--color_missing)', '--background': 'var(--color_accentt)', '--border': '\\x20var(--color_accentt)' }"
        );
        expect(editor.fixesFor('--color_missing', INVALID_VALUE)).toEqual([]);
        expect(editor.fixesFor('--color_accentt', MATCHING_TOKEN)).toEqual([]);
        expect(editor.fixesFor('--color_accent', INVALID_VALUE)).toEqual([]);
        expect(editor.fixesFor("'\\x20var(--color_accentt)'", INVALID_VALUE)).toEqual([]);
      });
    });

    describe('matching token warnings', () => {
      const config: Config = {
        ...testConfig,
        strict: false,
        system: {
          ...testConfig.system,
          properties: {
            padding: ['spacing'],
            margin: ['grid', 'spacing'],
            gap: ['grid'],
            color: ['color'],
            'padding-inline': ['spacing'],
            'font-weight': ['weight'],
          },
          aliases: { px: ['padding-inline'] },
          theme: {
            root: {
              spacing: { sm: '0.5rem', unit: '1', small: '8px', compact: '8px' },
              color: { text: 'red', accent: 'var(--brand-accent)' },
              weight: { bold: 700 },
            },
            modes: { dark: { color: { text: 'white' } } },
          },
        },
      };

      it('offers independent fixes for the selector and theme value', () => {
        const key = "'--md_{&:hover}_px'";
        const code = `const style = { ${key}: '0.5rem' }`;
        const editor = createPluginTestContext(code, 'test.tsx', config);
        expect(editor.semanticDiagnostics()).toMatchObject([
          { code: MATCHING_SELECTOR },
          { code: MATCHING_TOKEN },
        ]);
        expect(editor.fixesFor(key, MATCHING_SELECTOR)).toMatchObject([
          { changes: [{ textChanges: [{ newText: "'--md_hover_px'" }] }] },
        ]);
        expect(editor.fixesFor("'0.5rem'")).toMatchObject([
          { changes: [{ textChanges: [{ newText: "'var(--spacing_sm)'" }] }] },
        ]);
      });

      it('reports an invalid selector without suggesting a token for the alias', () => {
        const code = "const style = { '--hvoer_px': '0.5rem' }";
        const editor = createPluginTestContext(code, 'test.tsx', config);
        expect(editor.semanticDiagnostics()).toMatchObject([
          { messageText: expect.stringContaining("Selector 'hvoer'") },
        ]);
        expect(editor.fixesFor("'0.5rem'")).toEqual([]);
      });

      it('points at the matching literal in the editor', () => {
        const code = `declare const css: any; css({ '--md_hover_px': '0.5rem' })`;
        const editor = createPluginTestContext(code, 'test.tsx', config);
        expect(editor.semanticDiagnostics()).toMatchObject([
          {
            start: code.indexOf("'0.5rem'"),
            length: "'0.5rem'".length,
            category: ts.DiagnosticCategory.Warning,
            messageText: expect.stringContaining('var(--spacing_sm)'),
          },
        ]);
      });

      it.each([
        ['--md_hover_px', "'0.5rem'", "'var(--spacing_sm)'"],
        ['--padding', '"0.5rem"', '"var(--spacing_sm)"'],
        ['--padding', '`0.5rem`', '`var(--spacing_sm)`'],
        ['--font-weight', '700', "'var(--weight_bold)'"],
      ])('offers a quick fix for %s with %s', (key, literal, replacement) => {
        const code = `const style = { '${key}': ${literal} }`;
        const editor = createPluginTestContext(code, 'test.tsx', config);
        expect(
          ts.getSupportedCodeFixes().filter((code) => code === String(MATCHING_TOKEN))
        ).toHaveLength(1);
        expect(editor.fixesFor(literal)).toMatchObject([
          {
            description: `Use '${replacement.slice(1, -1)}'`,
            changes: [
              {
                textChanges: [
                  {
                    span: { start: code.indexOf(literal), length: literal.length },
                    newText: replacement,
                  },
                ],
              },
            ],
          },
        ]);
      });

      it('keeps TypeScript fixes and uses the preferred quotes for numeric values', () => {
        const code = "const style = { '--font-weight': 700 }";
        const editor = createPluginTestContext(code, 'test.tsx', config);
        const original = { fixName: 'typescript', description: 'TypeScript fix', changes: [] };
        vi.spyOn(editor.languageService, 'getCodeFixesAtPosition').mockReturnValueOnce([original]);

        expect(editor.fixesFor('700', MATCHING_TOKEN, { quotePreference: 'double' })).toMatchObject(
          [original, { changes: [{ textChanges: [{ newText: '"var(--weight_bold)"' }] }] }]
        );
      });

      it('withholds a fix if the token name would terminate the string', () => {
        const editor = createPluginTestContext("const style = { '--color': 'red' }", 'test.tsx', {
          ...config,
          system: {
            ...config.system,
            theme: { color: { "brand's": 'red' } },
          },
        });
        expect(editor.semanticDiagnostics()).toMatchObject([{ code: MATCHING_TOKEN }]);
        expect(editor.fixesFor("'red'")).toEqual([]);
      });

      it('ignores stale, ambiguous and unrelated fix requests', () => {
        const code = "const style = { '--padding': '8px', '--margin': '0.5rem' }";
        const editor = createPluginTestContext(code, 'test.tsx', config);
        expect(editor.fixesFor("'8px'")).toEqual([]);
        expect(editor.fixesFor("'0.5")).toEqual([]);
        const unrelatedCode = 999999;
        expect(editor.fixesFor("'0.5rem'", unrelatedCode)).toEqual([]);
      });

      it('matches an external CSS variable and a numeric token', () => {
        const editor = createPluginTestContext('', 'test.tsx', config);
        const diagnostics = editor.diagnostics(`css.compose({
          '--color': 'var(--brand-accent)', '--font-weight': 700,
        })`);
        expect(diagnostics.map((d) => d.messageText)).toEqual([
          expect.stringContaining('var(--color_accent)'),
          expect.stringContaining('var(--weight_bold)'),
        ]);
      });

      it('skips conflicting scales, conflicting alias targets and CSS-wide keywords', () => {
        const diagnostics = getDiagnosticsWithConfig(
          `css({
            '--gap': '8px',
            '--px': '8px',
            '--padding': 'inherit',
            '--padding-left': '8px',
            '--padding-right': '8px',
          })`,
          {
            ...testConfig,
            system: {
              ...testConfig.system,
              theme: { space: { sm: '8px', parent: 'inherit' }, size: { md: '8px' } },
              properties: {
                gap: ['space', 'size'],
                padding: ['space'],
                'padding-left': ['space'],
                'padding-right': ['size'],
              },
              aliases: { px: ['padding-left', 'padding-right'] },
            },
          }
        );
        expect(diagnostics.map((d) => d.messageText)).toEqual([
          expect.stringContaining('var(--space_sm)'),
          expect.stringContaining('var(--size_md)'),
        ]);
      });

      it('skips ambiguous, mode-dependent, unconfigured and nonliteral values', () => {
        const editor = createPluginTestContext('', 'test.tsx', config);
        expect(
          editor.diagnostics(`css({
          '--color': 'red', '--padding': '8px', '--margin': 1, '--width': '0.5rem',
          '--hover_padding': 'var(--spacing_sm)', '--before_padding': variable,
          '--md_padding': '0.5rem 0', '--hover_gap': '0.5rem', '--constructor': 'red',
        })`)
        ).toEqual([]);
      });
    });

    describe('valid usages', () => {
      it.each([
        "css({ '--md_padding': 10, '--lg_color': 'red' })",
        `css({ '--hover_background-color': 'red', '--before_content': '""' })`,
        "css({ '--md_hover_color': 'white' })",
      ])('accepts valid variants in %s', (source) => {
        expect(getDiagnosticsWithConfig(source)).toEqual([]);
      });

      it.each([
        ["'--{&:hover}_color'", "'--hover_color'", '&:hover', 'hover'],
        [
          '"--md_{&:focus:hover}_color"',
          '"--md_hover-focus_color"',
          '&:hover:focus',
          'hover-focus',
        ],
        [
          "'--{&:not(:disabled):hover}_color'",
          "'--enabled_color'",
          '&:hover:not(:disabled)',
          'enabled',
        ],
        ["'--{&_em}_color'", "'--em_color'", '& em', 'em'],
        ["'--{&:not(.a):not(_.b)}_color'", "'--named_color'", '&:not(.a):not(.b)', 'named'],
        [
          "'--{&:nth-child(2n+1):nth-child(2n_+_3)}_color'",
          "'--named_color'",
          '&:nth-child(2n+1):nth-child(2n+3)',
          'named',
        ],
        ["'--{&:active}_color'", "'--active_color'", '&[data-active]', 'active'],
        ["'--{&:focus-visible}_color'", "'--focus-visible_color'", '&:focus', 'focus-visible'],
      ])('suggests and replaces only the key for %s', (key, replacement, selector, name) => {
        const code = `const style = { ${key}: 'red' }`;
        const editor = createPluginTestContext(code, 'test.tsx', {
          ...testConfig,
          system: {
            ...testConfig.system,
            selectors: { [name]: selector },
          },
        });
        const span = { start: code.indexOf(key), length: key.length };
        expect(editor.diagnostics(code)).toMatchObject([
          {
            ...span,
            code: MATCHING_SELECTOR,
            category: ts.DiagnosticCategory.Error,
            messageText: `Use the named selector '${name}' instead.`,
          },
        ]);
        expect(ts.getSupportedCodeFixes()).toContain(String(MATCHING_SELECTOR));
        expect(editor.fixesFor(key, MATCHING_SELECTOR)).toMatchObject([
          {
            fixName: 'tokenami.useMatchingSelector',
            description: `Use '${replacement.slice(1, -1)}'`,
            changes: [{ textChanges: [{ span, newText: replacement }] }],
          },
        ]);
        expect(editor.fixesFor(key)).toEqual([]);
        expect(editor.diagnostics(code.replace(key, replacement))).toEqual([]);
      });

      it.each([
        ['&:hover_>_span', '& > span:hover'],
        ['&:hover::before', '&::before:hover'],
        ['&:hover:BEFORE', '&:BEFORE:hover'],
        ['&', ''],
        ['&', []],
        ['&:hover', ['@media (hover: hover)', '&:hover']],
        ['&:hover:not(:focus)', '&:focus:not(:hover)'],
      ] as const)('keeps distinct conditions for %s', (arbitrary, selector) => {
        const code = `css({ '--{${arbitrary}}_color': 'red' })`;
        expect(
          getDiagnosticsWithConfig(code, {
            ...testConfig,
            system: {
              ...testConfig.system,
              selectors: { state: typeof selector === 'string' ? selector : [...selector] },
            },
          })
        ).toEqual([]);
      });

      it('reserves a simple pseudo-class even when the selector has a media query', () => {
        const key = "'--md_{&:hover}_color'";
        const code = `const style = { ${key}: 'red' }`;
        const editor = createPluginTestContext(code, 'test.tsx', {
          ...testConfig,
          system: {
            ...testConfig.system,
            selectors: { hover: ['@media (pointer: fine)', '&:not(:disabled):hover'] },
          },
        });
        expect(editor.semanticDiagnostics()).toMatchObject([
          { code: MATCHING_SELECTOR, category: ts.DiagnosticCategory.Error },
        ]);
        expect(editor.fixesFor(key, MATCHING_SELECTOR)).toMatchObject([
          { changes: [{ textChanges: [{ newText: "'--md_hover_color'" }] }] },
        ]);
        for (const selector of [
          '&:disabled:hover',
          '&.hover',
          '&_button:hover',
          '&::hover',
          '&:hover:not(:disabled)',
        ]) {
          expect(editor.diagnostics(code.replace('&:hover', selector))).toEqual([]);
        }
      });

      it('prefers an equivalent selector over a matching name', () => {
        const code = "css({ '--{&:active}_color': 'red' })";
        expect(
          getDiagnosticsWithConfig(code, {
            ...testConfig,
            system: {
              ...testConfig.system,
              selectors: { active: '&[data-active]', pressed: '&:active' },
            },
          })
        ).toMatchObject([{ messageText: "Use the named selector 'pressed' instead." }]);
      });

      it('ignores selector names that split into multiple variants', () => {
        const key = "'--{&:focus:hover}_color'";
        const code = `const style = { ${key}: 'red' }`;
        const selectors = { hover_focus: '&:hover:focus' };
        const editor = createPluginTestContext(code, 'test.tsx', {
          ...testConfig,
          system: { ...testConfig.system, selectors },
        });
        expect(editor.semanticDiagnostics()).toEqual([]);
        expect(editor.fixesFor(key, MATCHING_SELECTOR)).toEqual([]);

        const valid = createPluginTestContext(code, 'test.tsx', {
          ...testConfig,
          system: {
            ...testConfig.system,
            selectors: { ...selectors, 'hover-focus': '&:hover:focus' },
          },
        });
        expect(valid.fixesFor(key, MATCHING_SELECTOR)).toMatchObject([
          { changes: [{ textChanges: [{ newText: "'--hover-focus_color'" }] }] },
        ]);
      });

      it('reports ambiguous names and duplicate keys without offering unsafe fixes', () => {
        const code = "css({ '--{&:hover}_color': 'red' })";
        const ambiguous = createPluginTestContext(code, 'test.tsx', {
          ...testConfig,
          system: {
            ...testConfig.system,
            selectors: { hover: '&:hover', over: '&:hover' },
          },
        });
        const duplicate = createPluginTestContext(
          "css({ '--{&:hover}_color': 'red', '--hover_color': 'blue' })"
        );
        const computed = createPluginTestContext(
          "css({ '--{&:hover}_color': 'red', [`--hover_color`]: 'blue' })"
        );
        for (const editor of [ambiguous, duplicate, computed]) {
          expect(editor.semanticDiagnostics()).toContainEqual(
            expect.objectContaining({
              code: MATCHING_SELECTOR,
              category: ts.DiagnosticCategory.Error,
            })
          );
          expect(editor.fixesFor("'--{&:hover}_color'", MATCHING_SELECTOR)).toEqual([]);
        }
      });

      it.each([
        ['--{&:hover:focus}_color', '--{&:focus:hover}_color'],
        ['--{&:not(_.b):not(.a)}_color', '--{&:not(.a):not(_.b)}_color'],
        ['--md_{&:not(:disabled):hover}_color', '--md_{&:hover:not(:disabled)}_color'],
        [
          '--{&:hover:active_>_span:hover:focus::before}_color',
          '--{&:active:hover_>_span:focus:hover::before}_color',
        ],
      ])('orders %s without a named selector', (key, ordered) => {
        const code = `const style = { '${key}': 'red' }`;
        const editor = createPluginTestContext(code, 'test.tsx', {
          ...testConfig,
          system: { ...testConfig.system, selectors: {} },
        });
        expect(editor.semanticDiagnostics()).toMatchObject([
          {
            category: ts.DiagnosticCategory.Warning,
            code: SELECTOR_ORDER,
            messageText:
              'Name this selector or sort its conditions alphabetically to reduce stylesheet size',
          },
        ]);
        expect(editor.fixesFor(`'${key}'`, SELECTOR_ORDER)).toMatchObject([
          {
            description: `Use '${ordered}'`,
            changes: [{ textChanges: [{ newText: `'${ordered}'` }] }],
          },
        ]);
        expect(editor.diagnostics(code.replace(key, ordered))).toEqual([]);
      });

      it('does not reorder into an existing key', () => {
        const editor = createPluginTestContext(
          "const style = { '--{&:hover:focus}_color': 'red', '--{&:focus:hover}_color': 'blue' }"
        );
        expect(editor.semanticDiagnostics()).toMatchObject([{ code: SELECTOR_ORDER }]);
        expect(editor.fixesFor("'--{&:hover:focus}_color'", SELECTOR_ORDER)).toEqual([]);
      });

      it('accepts arbitrary selectors', () => {
        const diagnostics = getDiagnosticsWithConfig(`
          css({ '--{&:focus:hover}_background-color': 'red' });
        `);
        expect(diagnostics).toHaveLength(0);
      });
    });

    describe('CSS values', () => {
      it.each([
        ['--margin', '8p', 'margin'],
        ['--word-spacing', '10% 20%', 'word-spacing'],
        ['--padding', 'auto', 'padding'],
        ['--padding', 'auto 8px', 'padding'],
        ['--md_hover_margin', 'auto 1px 8pp', 'margin'],
        ['--{&:hover}_transition-duration', '8px', 'transition-duration'],
        ['--mx', '1s', 'margin-left'],
      ])('reports invalid CSS on %s at the property', (key, value, property) => {
        const source = `css({ '${key}': '${value}' })`;
        const diagnostics = getDiagnosticsWithConfig(source, {
          ...testConfig,
          strict: false,
          system: {
            ...testConfig.system,
            aliases: { mx: ['margin-left', 'margin-right'] },
          },
        });
        expect(diagnostics).toHaveLength(1);
        expect(diagnostics[0]).toMatchObject({
          start: source.indexOf(`'${key}'`),
          length: key.length + 2,
          category: ts.DiagnosticCategory.Error,
          messageText: `Type '"${value}"' is not assignable to CSS property '${property}'.`,
        });
      });

      it.each([
        ['display', 'flxe'],
        ['border', '1px soliid red'],
        ['appearance', 'base-select'],
      ])('skips uncertain values for %s', (name, value) => {
        const source = `css({ '--${name}': '${value}' })`;
        expect(getDiagnosticsWithConfig(source, testConfig)).toEqual([]);
      });

      it('skips CSS grammar checks for custom properties sharing a CSS name', () => {
        const source = "css({ '--width': '8p' })";
        expect(getDiagnosticsWithConfig(source)).toMatchObject([{ code: INVALID_VALUE }]);
        const config: Config = {
          ...testConfig,
          system: { ...testConfig.system, customProperties: { width: ['size'] } },
        };
        expect(getDiagnosticsWithConfig(source, config)).toEqual([]);
      });

      it('allows valid dimensions and leaves dynamic and experimental values alone', () => {
        const diagnostics = getDiagnosticsWithConfig(
          `
          css({
            '--margin': 'auto 8px -2rem 0',
            '--width': '10cqw',
            '--height': '100dvh',
            '--padding': 4,
            '--font-size': '1cap',
            '--word-spacing': '-2.5%',
            '--top': 'anchor-size(width)',
            '--align-items': 'anchor-center',
            '--display': 'inline flex',
            '--border': '1px solid red',
            '--margin-top': 'env(safe-area-inset-top)',
            '--margin-left': 'attr(data-margin type(<length>))',
            '--bottom': 'calc(100% - 4px)',
            '--left': 'var(--external, 10px)',
            '--right': offset,
            '--gap': \`\${gap}px\`,
            '---margin': '8p',
            '--experimental': '8p',
            '--constructor': '8p',
          })
        `,
          { ...testConfig, system: { ...testConfig.system, aliases: {} } }
        );
        expect(diagnostics).toEqual([]);
      });
    });

    describe('invalid usages', () => {
      it('ignores keys with a double hyphen in the middle', () => {
        const file = createSourceFile(`
          clsx({ 'btn--primary_large': on, 'btn--{&_svg}_color': on });
          css({ '--{&_svg}_color': 'red' });
        `);
        const plugin = new TokenamiDiagnostics(testConfig);
        expect(plugin.getSemanticDiagnostics(file, [file])).toEqual([]);
      });

      it('checks the query before an arbitrary selector', () => {
        const diagnostics = getDiagnosticsWithConfig(`
          css({ '--mdd_{&:focus}_color': 'red', '--md_{&:focus}_color': 'blue' });
        `);
        expect(diagnostics).toMatchObject([
          { messageText: expect.stringContaining("Selector 'mdd_{&:focus}' does not exist") },
        ]);
      });

      it('checks queries before arbitrary selectors in config references', () => {
        const config = {
          ...testConfig,
          system: {
            ...testConfig.system,
            theme: { color: { accent: 'var(--mdd_{&:focus}_color)' } },
          },
        };
        expect(getDiagnosticsWithConfig('createConfig({})', config)).toEqual([]);
        expect(getConfigDiagnostics('createConfig({})', config)).toMatchObject([
          { messageText: expect.stringContaining("selector 'mdd_{&:focus}' does not exist") },
        ]);
      });

      it.each([
        ['invalidbp', 'padding'],
        ['notasel', 'color'],
        ['motion_notasel', 'color'],
        ['unknown_hover', 'color'],
      ])('underlines only the property key for an unknown variant %s', (variant, property) => {
        const key = `'--${variant}_${property}'`;
        const source = `css({ '--motion_hover_transform': 'scale(1.05)', ${key}: 'red' })`;
        const diagnostics = getDiagnosticsWithConfig(source, {
          ...testConfig,
          system: {
            ...testConfig.system,
            queries: { motion: '@media (prefers-reduced-motion: no-preference)' },
          },
        });
        expect(diagnostics).toMatchObject([
          {
            start: source.indexOf(key),
            length: key.length,
            messageText: expect.stringContaining(`Selector '${variant}' does not exist`),
          },
        ]);
      });

      it('errors on empty arbitrary selector', () => {
        const diagnostics = getDiagnosticsWithConfig(`
          css({ '--{}_color': 'red' });
        `);
        expect(diagnostics).toHaveLength(1);
        expect(diagnostics[0]?.messageText).toContain('Add an arbitrary selector or remove');
      });

      it('reports private references in config values and accepts public theme inputs', () => {
        const values = {
          theme: {
            gradient: {
              valid: 'linear-gradient(var(--gradient-from), var(--color_accent))',
              invalid: 'var(---via); ---via: var(--_gradient-from)',
            },
            color: { accent: 'red' },
          },
          globalStyles: {
            body: { color: 'var(--gradient-from, var(--_accent))', content: '"var(--_quoted)"' },
          },
          keyframes: { slide: { from: { left: 'calc(-1 * var(--_offset))' } } },
          grid: 'var(--external, var(--_unit))',
        };
        const source = `createConfig(${JSON.stringify({ system: values })})`;
        const diagnostics = getConfigDiagnostics(source, {
          ...testConfig,
          ...values,
          system: {
            ...testConfig.system,
            ...values,
            customProperties: { 'gradient-from': ['color'] },
          },
        });

        expect(diagnostics.map((error) => error.messageText)).toEqual([
          "Cannot reference private variable '--_gradient-from' in 'system.theme.gradient.invalid'.",
          "Cannot reference private variable '--_accent' in 'system.globalStyles.body.color'.",
          "Cannot reference private variable '--_offset' in 'system.keyframes.slide.from.left'.",
          "Cannot reference private variable '--_unit' in 'system.grid'.",
        ]);
        for (const error of diagnostics) {
          expect(error.category).toBe(ts.DiagnosticCategory.Error);
        }
      });

      it('errors on missing theme values referenced by config theme values', () => {
        const diagnostics = getConfigDiagnostics(
          `
            createConfig({
              system: {
                theme: {
                  color: {
                    primary: 'red',
                  },
                  surface: {
                    gradient: 'linear-gradient(var(--color_missing), transparent)',
                  },
                },
              },
            });
          `,
          {
            ...testConfig,
            system: {
              ...testConfig.system,
              theme: {
                color: { primary: 'red' },
                surface: { gradient: 'linear-gradient(var(--color_missing), transparent)' },
              },
            },
          }
        );

        expect(diagnostics).toHaveLength(1);
        expect(diagnostics[0]?.messageText).toContain(
          "Config value 'system.theme.surface.gradient' references 'var(--color_missing)'"
        );
      });

      it('errors on missing theme values resolved from config template literals', () => {
        const target = '`linear-gradient(${color}, transparent)`';
        const source = `
          const color = 'var(--color_missing)';
          createConfig({ system: { theme: { color: { primary: 'red' }, surface: { gradient: ${target} } } } });
        `;
        const diagnostics = getConfigDiagnostics(source, {
          ...testConfig,
          system: {
            ...testConfig.system,
            theme: {
              color: { primary: 'red' },
              surface: { gradient: 'linear-gradient(var(--color_missing), transparent)' },
            },
          },
        });
        expect(diagnostics).toMatchObject([
          {
            start: source.indexOf(target),
            length: target.length,
            messageText: expect.stringContaining(
              "Config value 'system.theme.surface.gradient' references 'var(--color_missing)'"
            ),
          },
        ]);
      });

      it('errors on missing tokenami properties referenced by config values', () => {
        const diagnostics = getConfigDiagnostics(
          `
            createConfig({
              system: {
                theme: {
                  surface: {
                    gradient: 'linear-gradient(var(--gradient-from), transparent)',
                  },
                },
                customProperties: {
                  'gradient-to': ['color'],
                },
              },
            });
          `,
          {
            ...testConfig,
            system: {
              ...testConfig.system,
              theme: {
                surface: { gradient: 'linear-gradient(var(--gradient-from), transparent)' },
              },
              customProperties: {
                'gradient-to': ['color'],
              },
            },
          }
        );

        expect(diagnostics).toHaveLength(1);
        expect(diagnostics[0]?.messageText).toContain(
          "Config value 'system.theme.surface.gradient' references '--gradient-from'"
        );
      });

      it('errors on missing config values loaded from spreads', () => {
        const target = "{ system: { theme: { ...externalTheme, color: { primary: 'red' } } } }";
        const source = `
          const externalTheme = {
            surface: { gradient: 'linear-gradient(var(--color_missing), transparent)' },
          };
          createConfig(${target});
        `;
        const diagnostics = getConfigDiagnostics(source, {
          ...testConfig,
          system: {
            ...testConfig.system,
            theme: {
              color: { primary: 'red' },
              surface: { gradient: 'linear-gradient(var(--color_missing), transparent)' },
            },
          },
        });
        expect(diagnostics).toMatchObject([
          {
            start: source.indexOf(target),
            length: target.length,
            messageText: expect.stringContaining(
              "Config value 'system.theme.surface.gradient' references 'var(--color_missing)'"
            ),
          },
        ]);
      });

      it('reports every missing reference in a config value', () => {
        const diagnostics = getConfigDiagnostics(
          `
            createConfig({
              system: {
                theme: {
                  surface: {
                    gradient: 'linear-gradient(var(--color_missing), var(--space_missing))',
                  },
                },
              },
            });
          `,
          {
            ...testConfig,
            system: {
              ...testConfig.system,
              theme: {
                surface: {
                  gradient: 'linear-gradient(var(--color_missing), var(--space_missing))',
                },
              },
            },
          }
        );

        expect(diagnostics).toHaveLength(2);
        expect(diagnostics.map((diagnostic) => diagnostic.messageText)).toEqual([
          expect.stringContaining("references 'var(--color_missing)'"),
          expect.stringContaining("references 'var(--space_missing)'"),
        ]);
      });
    });

    describe('theme value validation', () => {
      it('accepts existing theme values referenced by config theme values', () => {
        const diagnostics = getConfigDiagnostics(
          `
            createConfig({
              system: {
                theme: {
                  color: {
                    primary: 'red',
                  },
                  surface: {
                    gradient: 'linear-gradient(var(--color_primary), transparent)',
                  },
                },
              },
            });
          `,
          {
            ...testConfig,
            system: {
              ...testConfig.system,
              theme: {
                color: { primary: 'red' },
                surface: { gradient: 'linear-gradient(var(--color_primary), transparent)' },
              },
            },
          }
        );

        expect(diagnostics).toHaveLength(0);
      });

      it('accepts references with var fallbacks', () => {
        const diagnostics = getConfigDiagnostics(
          `
            createConfig({
              system: {
                theme: {
                  color: {
                    primary: 'red',
                  },
                  surface: {
                    gradient: 'linear-gradient(var(--color_primary, red), var(--gradient-from, red))',
                  },
                },
                customProperties: {
                  'gradient-from': ['color'],
                },
              },
            });
          `,
          {
            ...testConfig,
            system: {
              ...testConfig.system,
              theme: {
                color: { primary: 'red' },
                surface: {
                  gradient: 'linear-gradient(var(--color_primary, red), var(--gradient-from, red))',
                },
              },
              customProperties: {
                'gradient-from': ['color'],
              },
            },
          }
        );

        expect(diagnostics).toHaveLength(0);
      });

      it('accepts existing tokenami properties referenced by config values', () => {
        const diagnostics = getConfigDiagnostics(
          `
            createConfig({
              system: {
                theme: {
                  surface: {
                    gradient: 'linear-gradient(var(--gradient-from), transparent)',
                  },
                },
                customProperties: {
                  'gradient-from': ['color'],
                },
              },
            });
          `,
          {
            ...testConfig,
            system: {
              ...testConfig.system,
              theme: {
                surface: { gradient: 'linear-gradient(var(--gradient-from), transparent)' },
              },
              customProperties: {
                'gradient-from': ['color'],
              },
            },
          }
        );

        expect(diagnostics).toHaveLength(0);
      });

      it('ignores non-css config strings', () => {
        const diagnostics = getConfigDiagnostics(
          `
            createConfig({ include: ['src/--missing.ts'],
              system: {
                selectors: {
                  hover: '&:hover --missing',
                },
                theme: {
                  color: {
                    primary: 'red',
                  },
                },
              },
            });
          `,
          {
            ...testConfig,
            include: ['src/--missing.ts'],
            system: {
              ...testConfig.system,
              selectors: {
                hover: '&:hover --missing',
              },
              theme: {
                color: { primary: 'red' },
              },
            },
          }
        );

        expect(diagnostics).toHaveLength(0);
      });

      it('ignores custom css variables referenced by config values', () => {
        const diagnostics = getConfigDiagnostics(
          `
            createConfig({
              system: {
                theme: {
                  surface: {
                    gradient: 'linear-gradient(red, var(---custom-color), transparent)',
                  },
                },
              },
            });
          `,
          {
            ...testConfig,
            system: {
              ...testConfig.system,
              theme: {
                surface: {
                  gradient: 'linear-gradient(red, var(---custom-color), transparent)',
                },
              },
            },
          }
        );

        expect(diagnostics).toHaveLength(0);
      });

      it('accepts mode theme values that reference root theme values', () => {
        const diagnostics = getConfigDiagnostics(
          `
            createConfig({
              system: {
                theme: {
                  root: {
                    color: {
                      primary: 'red',
                    },
                  },
                  modes: {
                    dark: {
                      color: { secondary: 'blue' },
                      surface: {
                        gradient: 'linear-gradient(var(--color_primary), transparent)',
                      },
                    },
                  },
                },
              },
            });
          `,
          {
            ...testConfig,
            system: {
              ...testConfig.system,
              theme: {
                root: {
                  color: { primary: 'red' },
                },
                modes: {
                  dark: {
                    color: { secondary: 'blue' },
                    surface: { gradient: 'linear-gradient(var(--color_primary), transparent)' },
                  },
                },
              },
            },
          }
        );

        expect(diagnostics).toHaveLength(0);
      });
    });

    describe('css.compose validation', () => {
      it('checks configured compose functions and ignores unrelated calls', () => {
        const diagnostics = getDiagnosticsWithConfig(
          `
            tokenami.compose({ '--color': dynamic })
            styled({ ...styles } as const)
            css.compose({ '--padding': dynamic })
            other.styled({ '--color': dynamic })
            ui.button({ '--color': 'red' })
          `,
          {
            ...testConfig,
            composeFunctions: ['tokenami\\.compose', 'styled', 'ui\\.button'],
          }
        );
        expect(diagnostics.map((d) => d.file?.text.slice(d.start!, d.start! + d.length!))).toEqual([
          'dynamic',
          '...styles',
          'dynamic',
        ]);
      });

      it('allows a dynamic includes list alongside static compose styles', () => {
        const source = "css.compose({ includes: shared, '--color': 'red' })";
        expect(getDiagnosticsWithConfig(source)).toEqual([]);
      });

      it('checks later variants after a valid nested object', () => {
        const source = 'css.compose({ variants: { size: { sm: {}, lg: { ...shared } } } })';
        expect(getDiagnosticsWithConfig(source)).toMatchObject([
          { start: source.indexOf('...shared'), length: '...shared'.length },
        ]);
      });

      it('allows plain template literals but rejects interpolation in compose', () => {
        const source = "css.compose({ '--color': `red`, '--width': `${size}px` })";
        expect(getDiagnosticsWithConfig(source)).toMatchObject([
          { start: source.indexOf('`${size}px`'), length: '`${size}px`'.length },
        ]);
      });

      it('errors on spread assignments in compose', () => {
        const diagnostics = getDiagnosticsWithConfig(`
          const base = { '--color': 'red' };
          css.compose({ ...base });
        `);
        expect(diagnostics).toHaveLength(1);
        expect(diagnostics[0]?.messageText).toContain('statically extractable');
      });

      it('errors on computed property names in compose', () => {
        const diagnostics = getDiagnosticsWithConfig(`
          const key = '--color';
          css.compose({ [key]: 'red' });
        `);
        expect(diagnostics).toHaveLength(1);
        expect(diagnostics[0]?.messageText).toContain('statically extractable');
      });
    });
  });
});

it('keeps TypeScript errors and later Tokenami errors in the editor', () => {
  const ctx = createPluginTestContext(`
    // tokenami-ignore-next-line
    const invalid: number = { '--hvoer_color': 'red' };
    const other = { '--focsu_color': 'red' };
  `);
  const diagnostics = ctx.semanticDiagnostics();
  expect(diagnostics.some((d) => d.code === TYPE_NOT_ASSIGNABLE)).toBe(true);
  expect(diagnostics.map((d) => d.messageText).join(' ')).toContain("Selector 'focsu'");
  expect(diagnostics.map((d) => d.messageText).join(' ')).not.toContain("Selector 'hvoer'");
});

it.each(['// toknami-ignore-next-line', '// tokenami-ignore-next-line\n'])(
  'keeps diagnostics after a misspelling or blank line (%j)',
  (comment) => {
    const ctx = createPluginTestContext(`${comment}\nconst styles = { '--hvoer_color': 'red' };`);
    expect(
      ctx
        .semanticDiagnostics()
        .map((d) => d.messageText)
        .join(' ')
    ).toContain("Selector 'hvoer'");
  }
);

it('uses prefix positions for completions and diagnostics when names overlap', () => {
  const motion = '@media (prefers-reduced-motion: no-preference)';
  const md = '@media (min-width: 48rem)';
  const config = {
    ...testConfig,
    system: {
      ...testConfig.system,
      queries: { md, 'motion-safe': motion },
      selectors: { ...testConfig.system.selectors, 'motion-safe': [motion, '&'] },
    },
  };
  const completions = new TokenamiCompletions(config);
  const snippets = completions.variantSearch('--md_');
  expect(snippets['--md_hover_']).toBeDefined();
  expect(Object.keys(snippets).every((key) => key.startsWith('--md_'))).toBe(true);
  const single = completions.variantSearch('--motion-safe_anim');
  expect(single['--motion-safe_animation']?.details.selector).toBe(motion);
  const combined = completions.variantSearch('--md_motion-safe_anim');
  expect(combined['--md_motion-safe_animation']?.details.selector).toEqual([md, motion, '&']);
  expect(combined['--motion-safe_motion-safe_animation']).toBeUndefined();
  expect(completions.variantSearch('--md_motion-safe_hover_anim')).toEqual({});

  const source = `css({
    '--motion-safe_animation': 'none',
    '--md_motion-safe_animation': 'none',
    '--motion-safe_hover_animation': 'none',
    '--md_motion-safe_hover_animation': 'none',
  })`;
  const diagnostics = getDiagnosticsWithConfig(source, config);
  expect(diagnostics).toHaveLength(1);
  expect(diagnostics[0]?.messageText).toContain('md_motion-safe_hover');
});

it('only suggests a shared selector name after a query', () => {
  const config = {
    ...testConfig,
    system: {
      ...testConfig.system,
      queries: { ...testConfig.system.queries, compact: '@media (width < 20rem)' },
      selectors: { compact: '&[data-compact]' },
    },
  };
  const standalone = "'--{&[data-compact]}_color'";
  const scoped = "'--md_{&[data-compact]}_color'";
  const source = `css({ ${standalone}: 'red', ${scoped}: 'blue' })`;
  const editor = createPluginTestContext(source, 'test.tsx', config);
  expect(editor.diagnostics(source)).toMatchObject([
    { start: source.indexOf(scoped), code: MATCHING_SELECTOR },
  ]);
  expect(editor.fixesFor(standalone, MATCHING_SELECTOR)).toEqual([]);
  expect(editor.fixesFor(scoped, MATCHING_SELECTOR)).toMatchObject([
    { changes: [{ textChanges: [{ newText: "'--md_compact_color'" }] }] },
  ]);
});

it('reports a conflicting selector even when the query comes from a preset', () => {
  const source =
    "createConfig({ system: { ...ds.system, selectors: { ...ds.system.selectors, compact: '&[data-compact]' } } })";
  const editor = createPluginTestContext(source, '.tokenami/tokenami.config.cjs', {
    ...testConfig,
    system: {
      ...testConfig.system,
      queries: { compact: '@media (width < 20rem)' },
      selectors: { compact: '&[data-compact]' },
    },
  });
  expect(editor.semanticDiagnostics()).toMatchObject([
    {
      start: source.indexOf("'&[data-compact]'"),
      category: ts.DiagnosticCategory.Error,
      messageText: expect.stringContaining(
        "'system.selectors.compact' and 'system.queries.compact'"
      ),
    },
  ]);
});

it('accepts equivalent shared names and flags extra selector constraints', () => {
  const rule = '@media print';
  const source =
    "createConfig({ system: { queries: { paper: '@media print' }, ...preset.system } })";
  const diagnostics = getConfigDiagnostics(source, {
    ...testConfig,
    system: {
      ...testConfig.system,
      queries: { print: rule, page: rule, paper: rule },
      selectors: { print: [rule, '&'], page: rule, paper: [rule, '&:hover'] },
    },
  });
  expect(diagnostics).toMatchObject([
    {
      start: source.indexOf("'@media print'"),
      messageText: expect.stringContaining("'system.selectors.paper' and 'system.queries.paper'"),
    },
  ]);
});

it('skips selector matching until a second scope uses the selector', () => {
  const suggestion = vi.fn();
  const index = new RepeatedSelectors(
    ts,
    testConfig,
    new ComposeMatcher(),
    suggestion,
    () => false
  );
  const file = createSourceFile("css({ '--{&_svg}_color': 'red', '--{&_svg}_width': '1px' })");
  const other = createSourceFile("css({ '--{&_a}_color': 'blue' })");
  expect(index.getWarnings(file, [file, other])).toEqual([]);
  expect(suggestion).not.toHaveBeenCalled();

  const repeat = createSourceFile("css({ '--{&_svg}_color': 'blue' })");
  expect(index.getWarnings(file, [file, repeat])).toHaveLength(1);
  expect(suggestion).toHaveBeenCalled();
  expect(index.getWarnings(file, [file, other])).toEqual([]);
});

it('counts only selector uses without a more specific suggestion in both scans', () => {
  const diagnostics = new TokenamiDiagnostics({
    ...testConfig,
    system: {
      ...testConfig.system,
      queries: { ...testConfig.system.queries, compact: '@media (width < 20rem)' },
      selectors: { compact: '&[data-compact]' },
    },
  });
  const plain = "css({ '--{&[data-compact]}_color': 'red' });";
  const scoped = "css({ '--md_{&[data-compact]}_color': 'blue' });";
  const mixed =
    "css({ '--md_{&[data-compact]}_color': 'blue', '--{&[data-compact]}_color': 'red' });";
  for (const [source, count] of [
    [plain + scoped, 0],
    [scoped + plain + plain, 2],
    [mixed + plain, 2],
  ] as const) {
    const file = createSourceFile(source);
    const editor = diagnostics.getSemanticDiagnostics(file, [file]);
    const cli = Array.from(diagnostics.getProjectDiagnostics([file])).flat();
    const warnings = (items: ts.Diagnostic[]) =>
      items.filter((item) => item.code === REPEATED_ARBITRARY_SELECTOR).map((item) => item.start);
    expect(warnings(cli)).toHaveLength(count);
    expect(warnings(editor)).toEqual(warnings(cli));
  }
});
