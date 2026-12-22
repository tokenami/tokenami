import ts from 'typescript/lib/tsserverlibrary.js';
import type * as Tokenami from '@tokenami/config';
import browserslist from 'browserslist';
import { browserslistToTargets } from 'lightningcss';
import cac from 'cac';
import * as fs from 'fs';
import * as chokidar from 'chokidar';
import * as pathe from 'pathe';
import {
  findSourceFiles,
  findUsedTokens,
  generateSheet,
  TokenamiDiagnostics,
  utils,
  log,
} from '@tokenami/node';
import pkgJson from './../package.json';

type Writeable<T> = { -readonly [P in keyof T]: T[P] };
type GenerateSheetParams = Parameters<typeof generateSheet>[0];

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
    .option('--fix', 'Apply available fixes for errors and warnings')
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
      const reportDiagnostics = (sourceFile: ts.SourceFile) => {
        const { parsed, offset } = parseForCheck(sourceFile);
        const diagnostics = plugin.getSemanticDiagnostics(parsed);
        if (offset) {
          for (const diagnostic of diagnostics) {
            diagnostic.file = sourceFile;
            if (diagnostic.start !== undefined) diagnostic.start -= offset;
          }
        }
        if (!diagnostics.length) return 0;

        const message = ts.formatDiagnosticsWithColorAndContext(diagnostics, formatHost);
        console.log(message);
        const errors = diagnostics.filter(
          ({ category }) => category === ts.DiagnosticCategory.Error
        );
        return errors.length;
      };

      const configSourceFile = createSourceFile(configPath);
      const configErrors = configSourceFile ? reportDiagnostics(configSourceFile) : 0;

      const exclude = [...(config.exclude ?? []), '**/node_modules/**'];
      return findSourceFiles(cwd, { ...config, exclude })
        .then((files) => {
          let fileCount = 0;
          let fixed = 0;
          let errorCount = configErrors;
          for (const file of files) {
            if (!/\.(?:[cm]?[jt]s|[jt]sx)$/i.test(file) || /\.d\.[cm]?ts$/i.test(file)) continue;
            const fileName = pathe.resolve(cwd, file);
            // The glob exclusion doesn't match paths that start with ../.
            if (fileName === configPath || fileName.includes('/node_modules/')) continue;
            let sourceFile = createSourceFile(fileName);
            if (flags.fix && sourceFile) {
              try {
                const result = applyFixes(plugin, sourceFile);
                fixed += result.count;
                sourceFile = result.file;
              } catch (error) {
                console.error(
                  `Cannot safely update ${fileName}. ${
                    error instanceof Error ? error.message : error
                  }`
                );
                errorCount++;
              }
            }
            if (!sourceFile) continue;
            errorCount += reportDiagnostics(sourceFile);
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
          const summary = flags.fix ? ` Fixed ${formatCount(fixed, 'issue')}.` : '';
          console.log(`Checked ${checked}.${summary} Found ${errors}.`);
          if (errorCount > 0) process.exitCode = 1;
        })
        .catch((error) => log.error(error.message));
    });

  cli
    .command('[files]', 'Include file glob')
    .option('-c, --config [path]', 'Path to a custom config file')
    .option('-o, --output [path]', 'Output file', { default: 'public/tokenami.css' })
    .option('-w, --watch', 'Watch for changes and rebuild as needed')
    .option('--minify', 'Minify CSS output')
    .action(async (_, flags) => {
      const startTime = startTimer();
      const minify = flags.minify;
      const configPath = utils.getConfigPath(cwd, flags.config);
      const browsersConfig = browserslist(null, { env: process.env.NODE_ENV || 'development' });
      const browsers = browsersConfig.length ? browsersConfig : ['supports css-cascade-layers'];
      const targets = browserslistToTargets(browsers);

      let config: Writeable<Tokenami.Config> = utils.getConfigAtPath(configPath);
      config.include = flags.files || config.include;
      if (!config.include.length) log.error('Provide a glob pattern to include files');

      async function regenerateStylesheet(file?: string) {
        const generateTime = startTimer();
        const tokens = await findUsedTokens(cwd, config);
        generateStyles({
          tokens,
          cwd,
          out: flags.output,
          config,
          minify,
          targets,
        });
        if (file) log.debug(`Generated styles from ${file} in ${generateTime()}ms.`);
      }

      if (flags.watch) {
        const configWatcher = watch(cwd, [configPath]);
        const tokenWatcher = watch(cwd, config.include, config.exclude);
        log.debug(`Watching for changes to ${config.include}.`);

        tokenWatcher.on('all', (_, file) => regenerateStylesheet(file));

        configWatcher.on('all', async (_, file) => {
          try {
            config = utils.getConfigAtPath(configPath, { cache: false });
            config.include = flags.files || config.include;
            regenerateStylesheet(file);
          } catch (e) {
            log.debug(`Skipped change to ${file} with ${e}`);
          }
        });

        process.once('SIGINT', async () => {
          await tokenWatcher.close();
          await configWatcher.close();
        });
      }

      await regenerateStylesheet();
      log.debug(`Ready in ${startTime()}ms.`);
    });

  cli.help();
  cli.version(pkgJson.version);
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

// TypeScript treats U+FFFD in the first 256 characters as a binary file.
// Parse past that probe while keeping edits and diagnostics in source coordinates.
function parseForCheck(file: ts.SourceFile) {
  if (!file.text.slice(0, 256).includes('\uFFFD')) return { parsed: file, offset: 0 };
  const offset = 256;
  const text = ' '.repeat(offset) + file.text;
  return { parsed: ts.createSourceFile(file.fileName, text, ts.ScriptTarget.Latest, true), offset };
}

function applyFixes(plugin: TokenamiDiagnostics, original: ts.SourceFile) {
  let file = original;
  let count = 0;
  // A token typo can hide a selector diagnostic until the value is valid.
  for (let pass = 0; pass < 2; pass++) {
    const { parsed, offset } = parseForCheck(file);
    const edits = plugin.getFixes(parsed);
    if (!edits.length) break;
    let end = file.text.length;
    const pieces: string[] = [];
    for (const { span, newText } of edits) {
      const start = span.start - offset;
      const after = start + span.length;
      if (after > end) continue;
      pieces.push(file.text.slice(after, end), newText);
      end = start;
      count++;
    }
    pieces.push(file.text.slice(0, end));
    const text = pieces.reverse().join('');
    file = ts.createSourceFile(file.fileName, text, ts.ScriptTarget.Latest, true);
  }
  if (count) {
    // TypeScript strips the BOM when reading. Preserve it and avoid overwriting
    // a file whose contents or encoding differ from what we checked.
    const contents = fs.readFileSync(file.fileName);
    const bom = contents.subarray(0, 3).equals(Buffer.from('\uFEFF')) ? '\uFEFF' : '';
    if (!contents.equals(Buffer.from(bom + original.text))) {
      throw new Error('Check the file contents and encoding.');
    }
    fs.writeFileSync(file.fileName, bom + file.text);
  }
  return { file, count };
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
 * generateStyles
 * -----------------------------------------------------------------------------------------------*/

function generateStyles(
  params: Omit<GenerateSheetParams, 'output'> & { cwd: string; out: string }
) {
  const { cwd, out, ...generateParams } = params;
  const outDir = pathe.join(cwd, pathe.dirname(out));
  const outPath = pathe.join(cwd, out);
  const output = generateSheet({ ...generateParams, output: outPath });
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(outPath, output, { flag: 'w' });
}

/* -------------------------------------------------------------------------------------------------
 * watch
 * -----------------------------------------------------------------------------------------------*/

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
