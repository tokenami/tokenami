import type * as Tokenami from '@tokenami/config';
import {
  createSourceMatcher,
  getOutputPaths,
  generateSheets,
  writeSheets,
  TokenStore,
  utils,
} from '@tokenami/node';
import * as fs from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import * as pathe from 'pathe';
import { createUnplugin } from 'unplugin';
import type { ResolveFn, ViteDevServer } from 'vite';

const PLUGIN_NAME = 'tokenami';

/* -------------------------------------------------------------------------------------------------
 * tokenami
 * -----------------------------------------------------------------------------------------------*/

interface TokenamiUnpluginOptions {
  /**
   * Project root used to resolve the Tokenami config.
   *
   * @default process.cwd()
   */
  cwd?: string;
  /**
   * Path to the Tokenami config file, relative to `cwd` unless absolute.
   */
  config?: string;
}

const tokenami = /* #__PURE__ */ createUnplugin<TokenamiUnpluginOptions | undefined, false>(
  (opts = {}, meta) => {
    const cwd = pathe.resolve(opts.cwd ?? process.cwd());
    const configPath = utils.getConfigPath(cwd, opts.config);
    const initialConfig = utils.getConfigAtPath(configPath, { cache: false });
    const store = new TokenStore(initialConfig);
    let config = initialConfig;
    const externalStylesheetFiles = new Map<string, string>();
    let resolveExternalStylesheet: ResolveFn | undefined;
    let command: 'build' | 'serve' = 'serve';
    let sourceFilter = createSourceFilter(cwd, config);

    async function writeStylesheet() {
      const localConfig = withoutExternalStylesheets(config);
      const sheets = await generateSheets({
        cwd,
        config: localConfig,
        updates: store,
      });
      const changed = writeSheets(sheets);
      return config.split?.length ? changed : Array.from(sheets.keys());
    }

    // Watch the resolved file, but match it against splits by its configured path.
    function sourcePath(file: string) {
      return externalStylesheetFiles.get(file) ?? pathe.relative(cwd, file);
    }

    function updateFile(file: string, content: string) {
      store.updateFile(sourcePath(file), content, {
        mode: command === 'serve' && !externalStylesheetFiles.has(file) ? 'hmr' : 'build',
      });
    }

    function shouldScanFile(file: string) {
      return !file.includes('\0') && sourceFilter(file);
    }

    async function getStylesheetModules(server: ViteDevServer) {
      const paths = await writeStylesheet();
      return paths.flatMap((path) => {
        const modules = server.moduleGraph.getModulesByFile(path);
        if (modules) return Array.from(modules);
        const module = server.moduleGraph.getModuleById(path);
        return module ? [module] : [];
      });
    }

    async function invalidateStylesheetModules(server: ViteDevServer) {
      const modules = await getStylesheetModules(server);

      for (const module of modules) {
        server.moduleGraph.invalidateModule(module);
      }

      return modules;
    }

    async function* scanExternalStylesheets() {
      const externalStylesheets = config.include.filter(isExternalStylesheet);
      externalStylesheetFiles.clear();
      if (!externalStylesheets.length) return;
      if (!resolveExternalStylesheet) throw new Error('Vite resolver is not ready.');

      for (const stylesheet of externalStylesheets) {
        const file = await resolveExternalStylesheet(stylesheet);
        if (!file) throw new Error(`Could not resolve external stylesheet: ${stylesheet}`);

        externalStylesheetFiles.set(file, pathe.normalize(stylesheet));
        if (fs.existsSync(file)) updateFile(file, fs.readFileSync(file, 'utf8'));
        yield file;
      }
    }

    return {
      name: PLUGIN_NAME,

      async buildStart() {
        config = utils.getConfigAtPath(configPath, { cache: false });
        store.updateConfig(config);
        store.clear();
        sourceFilter = createSourceFilter(cwd, config);

        this.addWatchFile(configPath);
        for await (const file of scanExternalStylesheets()) {
          this.addWatchFile(file);
        }

        await writeStylesheet();
      },

      transform(code, id) {
        const file = getFileFromId(id);
        if (!file) return null;
        if (shouldScanFile(file)) updateFile(file, code);
        if (meta.framework !== 'vite' || command !== 'serve' || id !== configPath) return null;

        // A replacement app config may intentionally drop aliases. Clear the previous
        // map before its importers call createCss again, even across an HMR boundary.
        return `${code}
import { createCss as __tokenamiCreateCss } from '@tokenami/css';
if (import.meta.hot) {
  if (import.meta.hot.data.tokenamiLoaded) __tokenamiCreateCss({ aliases: undefined });
  import.meta.hot.data.tokenamiLoaded = true;
}`;
      },

      async watchChange(id, change) {
        if (!externalStylesheetFiles.has(id) && !shouldScanFile(id)) return;
        if (change.event === 'delete') store.removeFile(sourcePath(id));
        else if (change.event === 'create') updateFile(id, fs.readFileSync(id, 'utf8'));
        else return;
        await writeStylesheet();
      },

      vite: {
        configResolved(viteConfig) {
          command = viteConfig.command;
          resolveExternalStylesheet = viteConfig.createResolver();
        },

        async handleHotUpdate(ctx) {
          if (ctx.file === configPath) {
            const previousAliases = config.system.aliases;
            config = utils.getConfigAtPath(configPath, { cache: false });
            store.updateConfig(config);
            sourceFilter = createSourceFilter(cwd, config);
            store.clear();

            for await (const file of scanExternalStylesheets()) {
              ctx.server.watcher.add(file);
            }

            const modules = await invalidateStylesheetModules(ctx.server);
            if (!isDeepStrictEqual(previousAliases, config.system.aliases) && ctx.modules.length) {
              return [...ctx.modules, ...modules];
            }
            if (modules.length) return modules;

            ctx.server.ws.send({ type: 'full-reload' });
            return [];
          }

          if (externalStylesheetFiles.has(ctx.file) || shouldScanFile(ctx.file)) {
            try {
              updateFile(ctx.file, await ctx.read());
            } catch {
              store.removeFile(sourcePath(ctx.file));
            }
          } else {
            return;
          }

          const cssModules = await invalidateStylesheetModules(ctx.server);
          if (!cssModules.length) return;

          return [...ctx.modules, ...cssModules];
        },
      },
    };
  }
);

/* ---------------------------------------------------------------------------------------------- */

function isExternalStylesheet(pattern: string) {
  return pattern.startsWith('@') || pattern.startsWith('node_modules/');
}

function withoutExternalStylesheets(config: Tokenami.Config): Tokenami.Config {
  const include = config.include.filter((pattern) => !isExternalStylesheet(pattern));
  return { ...config, include };
}

function getFileFromId(id: string) {
  return id.split('?')[0];
}

function createSourceFilter(cwd: string, config: Tokenami.Config) {
  const outputs = getOutputPaths(cwd, config);
  const localConfig = withoutExternalStylesheets(config);
  const matches = createSourceMatcher(cwd, localConfig);
  return (file: string) => !outputs.has(pathe.resolve(cwd, file)) && matches(file);
}

const vite = tokenami.vite;

export type { TokenamiUnpluginOptions };
export { vite };
