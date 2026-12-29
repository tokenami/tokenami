import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import { build as viteBuild, resolveConfig, transformWithEsbuild } from 'vite';
import * as tokenami from './index';

const timeout = 60_000;

describe('@tokenami/unplugin', () => {
  it(
    'builds direct route CSS imports and updates only the changed route during HMR',
    async () => {
      const fixture = await createFixture({ importStyles: true });
      try {
        const route = join(fixture.root, 'src/route.js');
        const stylesheet = join(fixture.root, 'src/route.css');
        const config = await readFile(fixture.configPath, 'utf8');
        await writeFile(
          fixture.configPath,
          config.replace(
            'split: []',
            "split: [{include: ['src/route.js'], output: 'src/route.css'}]"
          )
        );
        await writeFile(
          fixture.entry,
          (await readFile(fixture.entry, 'utf8')) + "\nimport('./route.js');"
        );
        await writeFile(
          route,
          "import './route.css'; export const styles = {'--margin':'var(--space_sm)'};"
        );
        const options = { cwd: fixture.root };
        await viteBuild({
          root: fixture.root,
          configFile: false,
          logLevel: 'silent',
          plugins: [tokenami.vite(options)],
          build: { outDir: fixture.dist },
        });
        const asset = await findCssFile(fixture.dist, 'var(--margin');
        const baseSheet = await findCssFile(fixture.dist, '--color_red');
        expect(asset).not.toBe(baseSheet);
        expect(await readCssFile(fixture.dist, asset)).not.toContain('--space_sm:');
        expect(await readCssFile(fixture.dist, baseSheet)).not.toContain('var(--margin');
        const plugin = createTestPlugin(options);
        await plugin.buildStart.call({ addWatchFile() {}, emitFile() {} });
        const invalidated: unknown[] = [];
        await plugin.handleHotUpdate({
          file: route,
          read: async () => "css({'--margin':'8px','--padding':'4px','--opacity':1})",
          modules: [],
          server: {
            moduleGraph: {
              getModulesByFile(file) {
                return new Set([{ id: file }]);
              },
              getModuleById() {
                return undefined;
              },
              invalidateModule(module) {
                invalidated.push(module);
              },
            },
            ws: { send() {} },
          },
        });
        expect(invalidated).toEqual([{ id: stylesheet }]);
        expect(await readFile(stylesheet, 'utf8')).toContain('var(--opacity');
        await rm(route);
        await plugin.watchChange(route, { event: 'delete' });
        expect(await readFile(stylesheet, 'utf8')).not.toContain('var(--opacity');
      } finally {
        await fixture.remove();
      }
    },
    timeout
  );

  it('rejects a missing output before writing CSS', async () => {
    const fixture = await createFixture();
    try {
      await writeFile(
        fixture.configPath,
        'export default () => ({ include: [], split: [], system: { theme: {} } })'
      );
      expect(() => createTestPlugin({ cwd: fixture.root })).toThrow(
        '`output` must be a stylesheet path'
      );
      expect(existsSync(fixture.stylesheet)).toBe(false);
    } finally {
      await fixture.remove();
    }
  });

  it('exposes the Vite adapter as a named export', () => {
    expect(tokenami.vite).toBeTypeOf('function');
  });

  it(
    'allows the stylesheet import path to be customized',
    async () => {
      const fixture = await createFixture({
        importStyles: true,
        output: 'src/styles/theme.css',
        styleImport: './styles/theme.css',
      });

      try {
        await viteBuild({
          root: fixture.root,
          configFile: false,
          logLevel: 'silent',
          plugins: [tokenami.vite({ cwd: fixture.root })],
          build: {
            emptyOutDir: true,
            outDir: fixture.dist,
          },
        });

        const cssFile = await findCssFile(fixture.dist, '--color_red');
        expect(await readCssFile(fixture.dist, cssFile)).toContain('--color_red');
      } finally {
        await fixture.remove();
      }
    },
    timeout
  );

  it('transforms the generated stylesheet with Lightning CSS', async () => {
    const fixture = await createFixture({ importStyles: true });

    try {
      const plugin = createTestPlugin({ cwd: fixture.root });

      await plugin.buildStart.call({
        addWatchFile() {},
        emitFile() {},
      });

      const css = await readFile(fixture.stylesheet, 'utf8');

      expect(css).toContain('--color_red: red');
      expect(css).toContain('color: var(--color, revert-layer)');
      expect(css).not.toContain('color: var(--color,revert-layer)');
    } finally {
      await fixture.remove();
    }
  });

  it(
    'processes external Tokenami stylesheets',
    async () => {
      const fixture = await createFixture({
        externalStylesheet: '@layer tkc { .acme-button { --color: var(--color_blue); } }',
        importStyles: true,
      });

      try {
        await viteBuild({
          root: fixture.root,
          configFile: false,
          logLevel: 'silent',
          plugins: [tokenami.vite({ cwd: fixture.root })],
          build: {
            emptyOutDir: true,
            outDir: fixture.dist,
          },
        });

        const cssFile = await findCssFile(fixture.dist, '.acme-button');
        const css = await readCssFile(fixture.dist, cssFile);

        expect(css).toMatch(/\.t[\w-]{3},\.acme-button\{color:var\(--color, revert-layer\)\}/);
        expect(css).toContain('.acme-button{--color: var(--color_blue)}');
      } finally {
        await fixture.remove();
      }
    },
    timeout
  );

  it(
    'emits tokenami.css during Vite builds',
    async () => {
      const fixture = await createFixture({ importStyles: true });

      try {
        await viteBuild({
          root: fixture.root,
          configFile: false,
          logLevel: 'silent',
          plugins: [tokenami.vite({ cwd: fixture.root })],
          build: {
            emptyOutDir: true,
            outDir: fixture.dist,
          },
        });

        const cssFile = await findCssFile(fixture.dist, '--color_red');
        expect(await readCssFile(fixture.dist, cssFile)).toMatchSnapshot();
        expect(await readFile(join(fixture.dist, 'index.html'), 'utf8')).toContain(`/${cssFile}`);
      } finally {
        await fixture.remove();
      }
    },
    timeout
  );

  it(
    'scans Tokenami config includes before emitting CSS during Vite builds',
    async () => {
      const fixture = await createFixture();

      try {
        await writeFile(
          fixture.entry,
          ['import "../tokenami.css";', 'import "./button.js";', 'export {};'].join('\n')
        );
        await writeFile(
          join(fixture.root, 'src/button.js'),
          ['const css = { compose() {} };', 'css.compose({ "--color": "var(--color_red)" });'].join(
            '\n'
          )
        );

        await viteBuild({
          root: fixture.root,
          configFile: false,
          logLevel: 'silent',
          plugins: [tokenami.vite({ cwd: fixture.root })],
          build: {
            emptyOutDir: true,
            outDir: fixture.dist,
          },
        });

        const cssFile = await findCssFile(fixture.dist, '--color_red');
        const css = await readCssFile(fixture.dist, cssFile);

        expect(css).toContain('@layer tkc{.');
        expect(css).toContain('--color: var(--color_red)');
      } finally {
        await fixture.remove();
      }
    },
    timeout
  );

  it('updates generated CSS during Vite hot updates', async () => {
    const fixture = await createFixture({ importStyles: true });

    try {
      const plugin = createTestPlugin({ cwd: fixture.root });

      await plugin.buildStart.call({
        addWatchFile() {},
        emitFile() {},
      });

      expect(await readFile(fixture.stylesheet, 'utf8')).not.toContain('margin');

      const updatedEntry = [
        'import "../tokenami.css";',
        'export const styles = { "--color": "var(--color_red)", "--background-color": "var(--color_blue)", "--padding": "var(--space_sm)", "--margin": "var(--space_sm)" };',
        'export {};',
      ].join('\n');

      const sourceModule = { id: fixture.entry };
      const cssModule = { id: fixture.stylesheet };
      const invalidated: unknown[] = [];
      const modules = await plugin.handleHotUpdate({
        file: fixture.entry,
        read: async () => updatedEntry,
        modules: [sourceModule],
        server: {
          moduleGraph: {
            getModulesByFile(file: string) {
              return file === fixture.stylesheet ? new Set([cssModule]) : undefined;
            },
            getModuleById(id: string) {
              return id === fixture.stylesheet ? cssModule : undefined;
            },
            invalidateModule(module: unknown) {
              invalidated.push(module);
            },
          },
          ws: {
            send() {},
          },
        },
      });

      expect(modules).toEqual([sourceModule, cssModule]);
      expect(invalidated).toEqual([cssModule]);
      expect(await readFile(fixture.stylesheet, 'utf8')).toContain('margin');
    } finally {
      await fixture.remove();
    }
  });

  it('resets aliases only when Vite re-evaluates the app config in development', async () => {
    const fixture = await createFixture();
    try {
      const plugin = createTestPlugin({ cwd: fixture.root });
      const code = await readFile(fixture.configPath, 'utf8');
      const configure = (command: 'serve' | 'build') =>
        plugin.configResolved({
          command,
          build: { minify: false },
          createResolver: () => async () => undefined,
        });

      await configure('build');
      expect(await plugin.transform(code, fixture.configPath)).toBeNull();
      await configure('serve');
      expect(await plugin.transform(code, fixture.entry)).toBeNull();
      expect(await plugin.transform(code, fixture.configPath + '?raw')).toBeNull();
      const transformed = await plugin.transform(code, fixture.configPath);
      if (!transformed) throw new Error('Missing config transform');

      // Reuse Vite's hot data across fresh evaluations of the transformed module.
      const result = await transformWithEsbuild(transformed, fixture.configPath, {
        format: 'cjs',
        define: { 'import.meta.hot': 'hot' },
      });
      const calls: unknown[] = [];
      const hot = { data: {} };
      const evaluate = () =>
        runInNewContext(result.code, {
          module: { exports: {} },
          hot,
          require: () => ({ createCss: (config: unknown) => calls.push(config) }),
        });
      evaluate();
      expect(calls).toEqual([]);
      evaluate();
      expect(calls).toHaveLength(1);
      expect(calls[0]).toHaveProperty('aliases', undefined);
    } finally {
      await fixture.remove();
    }
  });

  it('updates generated CSS during Tokenami config hot updates', async () => {
    const fixture = await createFixture({ importStyles: true });

    try {
      const plugin = createTestPlugin({ cwd: fixture.root });

      await plugin.configResolved({
        build: { minify: false },
        command: 'serve',
        createResolver: () => async () => undefined,
      });
      await plugin.buildStart.call({
        addWatchFile() {},
        emitFile() {},
      });

      expect(await readFile(fixture.stylesheet, 'utf8')).toContain('--color_red: red');

      const configModule = { id: fixture.configPath };
      const cssModule = { id: fixture.stylesheet };
      const invalidated: unknown[] = [];
      const reloads: unknown[] = [];
      const config = await readFile(fixture.configPath, 'utf8');
      await writeFile(fixture.configPath, config.replace("'#f00'", "'#123456'"));

      const update = () =>
        plugin.handleHotUpdate({
          file: fixture.configPath,
          read: async () => readFile(fixture.configPath, 'utf8'),
          modules: [configModule],
          server: {
            moduleGraph: {
              getModulesByFile(file: string) {
                return file === fixture.stylesheet ? new Set([cssModule]) : undefined;
              },
              getModuleById(id: string) {
                return id === fixture.stylesheet ? cssModule : undefined;
              },
              invalidateModule(module: unknown) {
                invalidated.push(module);
              },
            },
            ws: {
              send(message: unknown) {
                reloads.push(message);
              },
            },
          },
        });

      expect(await update()).toEqual([cssModule]);
      expect(invalidated).toEqual([cssModule]);
      expect(reloads).toEqual([]);
      expect(await readFile(fixture.stylesheet, 'utf8')).toContain('--color_red: #123456');

      for (const aliases of [{ ink: ['color'], pad: ['padding'] }, { pad: ['padding'] }, {}]) {
        await writeFile(
          fixture.configPath,
          config.replace('system: {', `system: { aliases: ${JSON.stringify(aliases)},`)
        );
        expect(await update()).toEqual([configModule, cssModule]);
      }
      expect(reloads).toEqual([]);

      await writeFile(fixture.configPath, config.replace('tokenami.css', 'styles/new.css'));
      await update();
      const moved = join(fixture.root, 'styles/new.css');
      expect(await readFile(moved, 'utf8')).toContain('--color_red: red');
    } finally {
      await fixture.remove();
    }
  });

  it('pre-scans includes before loading dev CSS', async () => {
    const fixture = await createFixture();

    try {
      const plugin = createTestPlugin({ cwd: fixture.root });

      await writeFile(
        fixture.entry,
        [
          'import "../tokenami.css";',
          'const css = { compose() {} };',
          'css.compose({ "--color": "var(--color_red)" });',
        ].join('\n')
      );

      await plugin.configResolved({
        build: { minify: false },
        command: 'serve',
        createResolver: () => async () => undefined,
      });
      await plugin.buildStart.call({
        addWatchFile() {},
        emitFile() {},
      });

      expect(await readFile(fixture.stylesheet, 'utf8')).toContain('var(--color_red)');
    } finally {
      await fixture.remove();
    }
  });

  it('removes unused placeholder layers from dev CSS', async () => {
    const fixture = await createFixture({ importStyles: true });

    try {
      const plugin = createTestPlugin({ cwd: fixture.root });

      await plugin.configResolved({
        build: { minify: false },
        command: 'serve',
        createResolver: () => async () => undefined,
      });
      await plugin.buildStart.call({
        addWatchFile() {},
        emitFile() {},
      });

      const css = await readFile(fixture.stylesheet, 'utf8');

      expect(css).toContain('@layer tkb');
      expect(css).not.toMatch(/@layer\s+tks\d/);
      expect(css).not.toMatch(/@layer\s+tkc\d/);
    } finally {
      await fixture.remove();
    }
  });

  it('keeps stale compose classes in dev stylesheets during Vite hot updates', async () => {
    const fixture = await createFixture();

    try {
      const initialEntry = [
        'import "../tokenami.css";',
        'const css = { compose() {} };',
        'css.compose({ "--color": "var(--color_red)" });',
        'export {};',
      ].join('\n');
      const updatedEntry = [
        'import "../tokenami.css";',
        'const css = { compose() {} };',
        'css.compose({ "--color": "var(--color_blue)" });',
        'export {};',
      ].join('\n');
      const nextEntry = [
        'import "../tokenami.css";',
        'const css = { compose() {} };',
        'css.compose({ "--color": "var(--space_sm)" });',
        'export {};',
      ].join('\n');

      await writeFile(fixture.entry, initialEntry);

      const plugin = createTestPlugin({ cwd: fixture.root });

      await plugin.buildStart.call({
        addWatchFile() {},
        emitFile() {},
      });
      await plugin.transform(initialEntry, fixture.entry);

      const initialCss = await readFile(fixture.stylesheet, 'utf8');
      expect(initialCss).toContain('var(--color_red)');
      expect(initialCss).not.toContain('var(--color_blue)');

      const cssModule = { id: fixture.stylesheet };
      await writeFile(fixture.entry, updatedEntry);
      await plugin.handleHotUpdate({
        file: fixture.entry,
        read: async () => updatedEntry,
        modules: [{ id: fixture.entry }],
        server: {
          moduleGraph: {
            getModulesByFile(file: string) {
              return file === fixture.stylesheet ? new Set([cssModule]) : undefined;
            },
            getModuleById(id: string) {
              return id === fixture.stylesheet ? cssModule : undefined;
            },
            invalidateModule() {},
          },
          ws: {
            send() {},
          },
        },
      });

      const updatedCss = await readFile(fixture.stylesheet, 'utf8');
      expect(updatedCss).toContain('var(--color_red)');
      expect(updatedCss).toContain('var(--color_blue)');

      await writeFile(fixture.entry, nextEntry);
      await plugin.handleHotUpdate({
        file: fixture.entry,
        read: async () => nextEntry,
        modules: [{ id: fixture.entry }],
        server: {
          moduleGraph: {
            getModulesByFile(file: string) {
              return file === fixture.stylesheet ? new Set([cssModule]) : undefined;
            },
            getModuleById(id: string) {
              return id === fixture.stylesheet ? cssModule : undefined;
            },
            invalidateModule() {},
          },
          ws: {
            send() {},
          },
        },
      });

      const nextCss = await readFile(fixture.stylesheet, 'utf8');
      expect(nextCss).toContain('var(--color_red)');
      expect(nextCss).toContain('var(--color_blue)');
      expect(nextCss).toContain('var(--space_sm)');
    } finally {
      await fixture.remove();
    }
  });

  it('removes tokens for deleted files', async () => {
    const fixture = await createFixture();

    try {
      const entry = [
        'import "../tokenami.css";',
        'const css = { compose() {} };',
        'css.compose({ "--color": "var(--color_red)" });',
        'export {};',
      ].join('\n');

      await writeFile(fixture.entry, entry);

      const plugin = createTestPlugin({ cwd: fixture.root });

      await plugin.configResolved({
        build: { minify: false },
        command: 'serve',
        createResolver: () => async () => undefined,
      });
      await plugin.buildStart.call({
        addWatchFile() {},
        emitFile() {},
      });
      await plugin.transform(entry, fixture.entry);

      expect(await readFile(fixture.stylesheet, 'utf8')).toContain('var(--color_red)');

      await rm(fixture.entry);
      await plugin.watchChange(fixture.entry, { event: 'delete' });

      expect(await readFile(fixture.stylesheet, 'utf8')).not.toContain('var(--color_red)');
    } finally {
      await fixture.remove();
    }
  });

  it('ignores Vite hot updates outside Tokenami config includes', async () => {
    const fixture = await createFixture({ importStyles: true });

    try {
      const plugin = createTestPlugin({ cwd: fixture.root });

      await plugin.buildStart.call({
        addWatchFile() {},
        emitFile() {},
      });

      expect(await readFile(fixture.stylesheet, 'utf8')).not.toContain('margin');

      const ignoredFile = join(fixture.root, 'scripts/ignored.js');
      const modules = await plugin.handleHotUpdate({
        file: ignoredFile,
        read: async () => 'document.body.style = "--margin: var(--space_sm)";',
        modules: [{ id: ignoredFile }],
        server: {
          moduleGraph: {
            getModulesByFile() {
              return new Set([{ id: fixture.stylesheet }]);
            },
            getModuleById() {
              return { id: fixture.stylesheet };
            },
            invalidateModule() {},
          },
          ws: {
            send() {},
          },
        },
      });

      expect(modules).toBeUndefined();
      expect(await readFile(fixture.stylesheet, 'utf8')).not.toContain('margin');
    } finally {
      await fixture.remove();
    }
  });

  it.each([false, true])(
    'tracks a linked stylesheet across rebuilds (split: %s)',
    async (split) => {
      const fixture = await createFixture();
      try {
        const logical = 'node_modules/@acme/ds/styles.css';
        const linked = join(fixture.root, 'packages/ds');
        const real = join(linked, 'styles.css');
        await mkdir(linked, { recursive: true });
        await mkdir(join(fixture.root, 'node_modules/@acme'), { recursive: true });
        await symlink(linked, join(fixture.root, 'node_modules/@acme/ds'), 'junction');
        const source = (name: string) => `@layer tkc { .${name} { --color: red; } }`;
        await writeFile(real, source('before'));
        const config = await readFile(fixture.configPath, 'utf8');
        const splits = split
          ? [{ include: ['node_modules/@acme/ds/**'], output: 'linked.css' }]
          : [];
        await writeFile(
          fixture.configPath,
          config
            .replace(/include: \[.*\]/, `include: ['src/**/*.js','${logical}']`)
            .replace('split: []', `split: ${JSON.stringify(splits)}`)
        );
        const plugin = createTestPlugin({ cwd: fixture.root });
        await plugin.configResolved(await resolveConfig({ root: fixture.root }, 'serve'));
        await plugin.buildStart.call({ addWatchFile() {}, emitFile() {} });
        const output = split ? join(fixture.root, 'linked.css') : fixture.stylesheet;
        expect(await readFile(output, 'utf8')).toContain('.before');
        if (split) expect(await readFile(fixture.stylesheet, 'utf8')).not.toContain('.before');
        await rm(real);
        await plugin.watchChange(real, { event: 'delete' });
        expect(await readFile(output, 'utf8')).not.toContain('.before');
        await writeFile(real, source('after'));
        await plugin.watchChange(real, { event: 'create' });
        expect(await readFile(output, 'utf8')).toContain('.after');
        if (split) expect(await readFile(fixture.stylesheet, 'utf8')).not.toContain('.after');
      } finally {
        await fixture.remove();
      }
    }
  );

  it('updates generated CSS during external stylesheet hot updates', async () => {
    const fixture = await createFixture({
      externalStylesheet: '@layer tkc { .acme-initial { --color: var(--color_red); } }',
      importStyles: true,
    });

    try {
      const plugin = createTestPlugin({ cwd: fixture.root });
      const externalStylesheet = join(
        fixture.root,
        'node_modules/@acme/design-system/tokenami.css'
      );

      await plugin.configResolved({
        build: { minify: false },
        command: 'serve',
        createResolver: () => async () => externalStylesheet,
      });

      await plugin.buildStart.call({
        addWatchFile() {},
        emitFile() {},
      });

      expect(await readFile(fixture.stylesheet, 'utf8')).not.toContain('.acme-button');

      const invalidated: unknown[] = [];
      const cssModule = { id: fixture.stylesheet };
      const modules = await plugin.handleHotUpdate({
        file: externalStylesheet,
        read: async () => '@layer tkc { .acme-button { --color: var(--color_blue); } }',
        modules: [{ id: externalStylesheet }],
        server: {
          moduleGraph: {
            getModulesByFile(file: string) {
              return file === fixture.stylesheet ? new Set([cssModule]) : undefined;
            },
            getModuleById(id: string) {
              return id === fixture.stylesheet ? cssModule : undefined;
            },
            invalidateModule(module: unknown) {
              invalidated.push(module);
            },
          },
          ws: {
            send() {},
          },
        },
      });

      expect(modules).toEqual([{ id: externalStylesheet }, cssModule]);
      expect(invalidated).toEqual([cssModule]);
      expect(await readFile(fixture.stylesheet, 'utf8')).toContain('.acme-button');
    } finally {
      await fixture.remove();
    }
  });
});

async function createFixture(
  options: {
    externalStylesheet?: string;
    importStyles?: boolean;
    output?: string;
    styleImport?: string;
  } = {}
) {
  const root = join(process.cwd(), '.tmp', `tokenami-unplugin-${randomUUID()}`);
  const src = join(root, 'src');
  const tokenamiDir = join(root, '.tokenami');
  const dist = join(root, 'dist');
  const entry = join(src, 'main.js');
  const configPath = join(tokenamiDir, 'tokenami.config.mjs');
  const stylesheet = join(root, options.output ?? 'tokenami.css');

  await mkdir(src, { recursive: true });
  await mkdir(tokenamiDir, { recursive: true });
  if (options.externalStylesheet) {
    const externalPackagePath = join(root, 'node_modules/@acme/design-system');
    const externalCssPath = join(externalPackagePath, 'tokenami.css');
    await mkdir(externalPackagePath, { recursive: true });
    await writeFile(
      join(externalPackagePath, 'package.json'),
      JSON.stringify({
        name: '@acme/design-system',
        exports: { './tokenami.css': './tokenami.css' },
      })
    );
    await writeFile(externalCssPath, options.externalStylesheet);
  }
  await writeFile(
    join(root, 'index.html'),
    '<!doctype html><html><head></head><body><script type="module" src="/src/main.js"></script></body></html>'
  );
  await writeFile(
    entry,
    [
      options.importStyles
        ? `import ${JSON.stringify(options.styleImport ?? '../tokenami.css')};`
        : '',
      'export const styles = { "--color": "var(--color_red)", "--background-color": "var(--color_blue)", "--padding": "var(--space_sm)" };',
      'export {};',
    ]
      .filter(Boolean)
      .join('\n')
  );
  await writeFile(
    configPath,
    [
      'export default () => ({',
      `  include: ${JSON.stringify(
        [
          './src/**/*.{js,ts,tsx}',
          options.externalStylesheet ? '@acme/design-system/tokenami.css' : undefined,
        ].filter(Boolean)
      )},`,
      `  output: ${JSON.stringify(options.output ?? 'tokenami.css')},`,
      '  split: [],',
      '  system: {',
      "    themeSelector: (mode) => mode === 'root' ? ':root' : `[data-theme=${mode}]`,",
      '    theme: {',
      "      color: { red: '#f00', blue: '#00f' },",
      "      space: { sm: '4px' },",
      '    },',
      '    properties: {',
      "      color: ['color'],",
      "      'background-color': ['color'],",
      "      padding: ['space'],",
      "      margin: ['space'],",
      '    },',
      '  },',
      '});',
    ].join('\n')
  );

  return {
    root,
    dist,
    entry,
    configPath,
    stylesheet,
    async remove() {
      if (existsSync(root)) await rm(root, { recursive: true, force: true });
    },
  };
}

async function findCssFile(dist: string, content: string) {
  const { readdir } = await import('node:fs/promises');
  const files = await readdir(dist, { recursive: true });
  for (const file of files) {
    const fileName = file.toString();
    if (!fileName.endsWith('.css')) continue;
    const css = await readFile(join(dist, fileName), 'utf8');
    if (css.includes(content)) return fileName;
  }

  throw new Error(`Could not find Tokenami CSS asset in ${dist}`);
}

async function readCssFile(dist: string, file: string) {
  return readFile(join(dist, file), 'utf8');
}

interface TestPlugin {
  buildStart: (this: TestBuildContext) => Promise<void> | void;
  config: (config: Record<string, any>, env: { command: 'build'; mode: string }) => unknown;
  configResolved: (config: TestResolvedConfig) => Promise<void> | void;
  handleHotUpdate: (ctx: TestHmrContext) => Promise<unknown[] | void> | unknown[] | void;
  transform: (code: string, id: string) => Promise<string | null> | string | null;
  watchChange: (
    id: string,
    change: { event: 'create' | 'update' | 'delete' }
  ) => Promise<void> | void;
}

interface TestBuildContext {
  addWatchFile: (file: string) => void;
  emitFile: () => void;
}

interface TestResolvedConfig {
  build: Pick<import('vite').ResolvedConfig['build'], 'minify'>;
  command: 'serve' | 'build';
  createResolver: () => (id: string) => Promise<string | undefined>;
}

interface TestHmrContext {
  file: string;
  read: () => Promise<string>;
  modules: unknown[];
  server: {
    moduleGraph: {
      getModulesByFile: (file: string) => Set<unknown> | undefined;
      getModuleById: (id: string) => unknown;
      invalidateModule: (module: unknown) => void;
    };
    ws: {
      send: (message?: unknown) => void;
    };
  };
}

function createTestPlugin(options: tokenami.TokenamiUnpluginOptions) {
  const plugin = tokenami.vite(options);
  return plugin as unknown as TestPlugin;
}
