import ts from 'typescript/lib/tsserverlibrary.js';
import type * as Tokenami from '@tokenami/config';
import browserslist from 'browserslist';
import { browserslistToTargets } from 'lightningcss';
import cac from 'cac';
import * as fs from 'fs';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { isDeepStrictEqual } from 'node:util';
import * as chokidar from 'chokidar';
import * as pathe from 'pathe';
import {
  findSourceFiles,
  isCheckableSource,
  generateSheets,
  writeSheets,
  TokenamiDiagnostics,
  utils,
  log,
} from '@tokenami/node';

const questions = [
  {
    type: 'list',
    name: 'type',
    message: 'TypeScript or JavaScript?',
    choices: [
      { name: 'TypeScript', value: 'ts' },
      { name: 'JavaScript', value: 'js' },
    ],
  },
  {
    type: 'input',
    name: 'folder',
    message: 'What folder should Tokenami watch for token properties?',
    default: './app',
  },
];

function run() {
  const cli = cac('tokenami');
  const cwd = process.cwd();

  cli
    .command('init')
    .option('-c, --config [path]', 'Path to a custom config file')
    .action(async (_, flags) => {
      const projectConfig = getProjectConfig(cwd);

      if (projectConfig) questions.shift();

      const { default: inquirer } = await import('inquirer');
      const answers = await inquirer.prompt(questions);
      const type = projectConfig?.type ?? answers.type;
      const extensions = projectConfig?.type === 'ts' ? 'ts,tsx' : 'js,jsx';
      const include = `'${answers.folder}/**/*.{${extensions}}'`;
      const configPath = utils.getConfigPath(cwd, flags?.config, type);
      const outDir = pathe.dirname(configPath);
      const initialConfig = utils.generateConfig(include, configPath);
      const typeDefs = utils.generateTypeDefs(configPath);

      fs.mkdirSync(outDir, { recursive: true });
      fs.writeFileSync(configPath, initialConfig, { flag: 'w' });
      fs.writeFileSync(utils.getTypeDefsPath(configPath), typeDefs, { flag: 'w' });
      log.debug(`Project successfully configured in './tokenami'`);
    });

  cli
    .command('check')
    .option('-c, --config [path]', 'Path to a custom config file')
    .action((flags) => {
      const configPath = utils.getConfigPath(cwd, flags.config);
      const config = utils.getConfigAtPath(configPath);
      const plugin = new TokenamiDiagnostics(config, { configPath });
      const formatHost: ts.FormatDiagnosticsHost = {
        getCanonicalFileName: (path) => path,
        getCurrentDirectory: ts.sys.getCurrentDirectory,
        getNewLine: () => ts.sys.newLine,
      };
      const reportDiagnostics = (diagnostics: ts.Diagnostic[]) => {
        if (!diagnostics.length) return 0;

        const message = ts.formatDiagnosticsWithColorAndContext(diagnostics, formatHost);
        console.log(message);
        const errors = diagnostics.filter(
          ({ category }) => category === ts.DiagnosticCategory.Error
        );
        return errors.length;
      };

      const configSourceFile = createSourceFile(configPath);
      const configErrors = configSourceFile
        ? reportDiagnostics(plugin.getSemanticDiagnostics(configSourceFile))
        : 0;

      const exclude = [...(config.exclude ?? []), '**/node_modules/**'];
      return findSourceFiles(cwd, { ...config, exclude })
        .then((files) => {
          let fileCount = 0;
          let errorCount = configErrors;
          for (const diagnostics of plugin.getProjectDiagnostics(
            checkSources(cwd, files, configPath)
          )) {
            errorCount += reportDiagnostics(diagnostics);
            fileCount++;
          }

          if (fileCount === 0) {
            console.error(
              'No JS or TS source files checked. Run tokenami check from the project root and verify your include and exclude patterns.'
            );
            errorCount++;
          }

          const checked = formatCount(fileCount, 'file');
          const errors = formatCount(errorCount, 'error');
          console.log(`Checked ${checked}. Found ${errors}.`);
          if (errorCount > 0) process.exitCode = 1;
        })
        .catch((error) => log.error(error.message));
    });

  cli
    .command('[files]', 'Include file glob')
    .option('-c, --config [path]', 'Path to a custom config file')
    .option('-w, --watch', 'Watch for changes and rebuild as needed')
    .option('--minify', 'Minify CSS output')
    .action(async (_, flags) => {
      const startTime = startTimer();
      const minify = flags.minify;
      const configPath = utils.getConfigPath(cwd, flags.config);
      const browsersConfig = browserslist(null, { env: process.env.NODE_ENV || 'development' });
      const browsers = browsersConfig.length ? browsersConfig : ['supports css-cascade-layers'];
      const targets = browserslistToTargets(browsers);

      function prepareConfig(config: Tokenami.Config) {
        const include = flags.files || config.include;
        if (!include.length) {
          const message = 'Provide a glob pattern to include files';
          if (!flags.watch) log.error(message);
          throw new Error(message);
        }
        return { ...config, include };
      }

      async function regenerateStylesheet(config: Tokenami.Config, file?: string) {
        const generateTime = startTimer();
        const sheets = await generateSheets({ cwd, config, minify, targets });
        writeSheets(sheets);
        if (file) log.debug(`Generated styles from ${file} in ${generateTime()}ms.`);
        else log.debug(`Ready in ${startTime()}ms.`);
      }

      if (!flags.watch) {
        try {
          const config = prepareConfig(utils.getConfigAtPath(configPath));
          await regenerateStylesheet(config);
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          log.error(message);
        }
        return;
      }

      const loader = utils.createConfigLoader(ts, reloadConfig);
      // Chokidar can drop a second config save within its change throttle window.
      const configWatcher = ts.sys.watchFile?.(configPath, reloadConfig, 500, {
        watchFile: ts.WatchFileKind.DynamicPriorityPolling,
      });
      let tokenWatcher: chokidar.FSWatcher | undefined;
      let config: Tokenami.Config;
      let reloads = Promise.resolve();
      let stopped = false;

      function reloadConfig(file?: string) {
        // The config and its imports have independent file watchers.
        reloads = reloads
          .then(() => applyConfig(file))
          .catch((error) => log.debug(`Failed to load ${configPath}: ${error}`));
        return reloads;
      }

      async function applyConfig(file?: string) {
        if (stopped) return;
        const next = prepareConfig(loader.load(configPath));
        const reuse =
          tokenWatcher &&
          isDeepStrictEqual(next.include, config.include) &&
          isDeepStrictEqual(next.exclude, config.exclude);
        const replacement = reuse ? undefined : watch(cwd, next.include, next.exclude);
        try {
          // Scan after ready so edits during discovery are included.
          if (replacement) await once(replacement, 'ready');
          await regenerateStylesheet(next, file);
        } catch (error) {
          await replacement?.close();
          throw error;
        }
        config = next;
        if (!replacement) return;
        const previous = tokenWatcher;
        tokenWatcher = replacement;
        replacement.on('all', (_, source) => {
          setTimeout(() => {
            regenerateStylesheet(config, source).catch((error) =>
              log.debug(`Failed to generate styles from ${source}: ${error}`)
            );
          }, CHANGE_SETTLE_MS);
        });
        await previous?.close();
        log.debug(`Watching for changes to ${config.include}.`);
      }

      process.once('SIGINT', async () => {
        stopped = true;
        configWatcher?.close();
        loader.dispose();
        await reloads;
        await tokenWatcher?.close();
      });
      await reloadConfig();
    });

  // Auto bumps the version after tsup builds, so a static JSON import would be stale.
  const require = createRequire(import.meta.url);
  const { version } = require('../package.json');

  cli.help();
  cli.version(version);
  cli.parse();
}

/* -------------------------------------------------------------------------------------------------
 * getProjectConfig
 * -----------------------------------------------------------------------------------------------*/

function getProjectConfig(cwd: string) {
  const tsconfigPath = ts.findConfigFile(cwd, ts.sys.fileExists, 'tsconfig.json');

  if (tsconfigPath) {
    const config = ts.readConfigFile(tsconfigPath, ts.sys.readFile);
    if (config.error) return null;
    return { type: 'ts', ...config } as const;
  }

  const jsconfigPath = ts.findConfigFile(cwd, ts.sys.fileExists, 'jsconfig.json');
  if (jsconfigPath) {
    const config = ts.readConfigFile(jsconfigPath, ts.sys.readFile);
    if (config.error) return null;
    return { type: 'js', ...config } as const;
  }

  return null;
}

function* checkSources(cwd: string, files: string[], configPath: string) {
  for (const file of files) {
    if (!/\.(?:[cm]?[jt]s|[jt]sx)$/i.test(file)) continue;
    const fileName = pathe.resolve(cwd, file);
    if (fileName === configPath || !isCheckableSource(fileName)) continue;
    const sourceFile = createSourceFile(fileName);
    if (sourceFile) yield sourceFile;
  }
}

function createSourceFile(fileName: string) {
  const contents = ts.sys.readFile(fileName);
  if (!contents) return null;

  return ts.createSourceFile(fileName, contents, ts.ScriptTarget.Latest, true);
}

function formatCount(count: number, noun: string) {
  return `${count.toLocaleString('en-US')} ${noun}${count === 1 ? '' : 's'}`;
}

/* -------------------------------------------------------------------------------------------------
 * watch
 * -----------------------------------------------------------------------------------------------*/

// Chokidar can miss changes for up to 55ms after reporting one: it drops repeat
// changes for 50ms, and file events within 5ms of each other.
const CHANGE_SETTLE_MS = 60;

function watch(cwd: string, include: readonly string[], exclude?: readonly string[]) {
  return chokidar.watch(include, {
    cwd,
    persistent: true,
    ignoreInitial: true,
    ignorePermissionErrors: true,
    ignored: exclude as string[],
  });
}

/* -------------------------------------------------------------------------------------------------
 * startTimer
 * -----------------------------------------------------------------------------------------------*/

function startTimer() {
  const start = performance.now();
  return () => {
    const stop = performance.now();
    return Math.round(stop - start);
  };
}

/* ---------------------------------------------------------------------------------------------- */

export { run };
