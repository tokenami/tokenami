import type { Config } from '@tokenami/config';
import * as lightning from 'lightningcss';
import { getOutputPath } from './utils';
import * as log from './log';
import * as pathe from 'pathe';
import * as fs from 'node:fs';
import { TokenStore } from './core';
import { createSourceMatcher, findSourceFiles } from './source-files';
import { createSplitSheets, createSheet, type CreateSheetParams } from './sheet';

type GenerateSheetParams = CreateSheetParams & {
  output: string;
  minify?: boolean;
  targets?: lightning.Targets;
};

/* -------------------------------------------------------------------------------------------------
 * generate
 * -----------------------------------------------------------------------------------------------*/

function generate(params: GenerateSheetParams) {
  try {
    const sheet = createSheet(params);
    return transform(sheet, params);
  } catch (e) {
    return errorSheet(e);
  }
}

function transform(
  sheet: string,
  params: Pick<GenerateSheetParams, 'output' | 'targets' | 'minify'>
) {
  const transformed = lightning.transform({
    code: Buffer.from(sheet),
    filename: params.output,
    minify: params.minify,
    targets: params.targets,
  });

  return transformed.code.toString();
}

function errorSheet(e: unknown) {
  const message = e instanceof Error ? e.message : 'Unknown error';
  const content = JSON.stringify(`Error generating stylesheet: ${message}`);
  log.debug(`Error generating stylesheet: ${message}`);
  return `body::after { content: ${content}; position: fixed; inset: 0; background: #ec6142; color: white; padding: 20px; font-family: sans-serif; z-index: 9999; }`;
}

/* ---------------------------------------------------------------------------------------------- */

type ProjectOptions = Omit<GenerateSheetParams, 'tokens' | 'output'> & {
  cwd: string;
  updates?: TokenStore;
};

function getOutputPaths(cwd: string, config: Config) {
  const output = getOutputPath(cwd, config.output);
  const splits = config.split ?? [];
  const paths = splits.map((split) => getOutputPath(cwd, split.output));
  const outputs = new Set([output, ...paths]);
  if (outputs.size !== paths.length + 1) throw new Error('Stylesheet outputs must be unique');
  return outputs;
}

async function generateSheets(options: ProjectOptions) {
  const { cwd, config, updates } = options;
  const outputs = getOutputPaths(cwd, config);
  const store = new TokenStore(config);
  const files = await findSourceFiles(cwd, config);
  for (const file of files) {
    const path = pathe.resolve(cwd, file);
    if (outputs.has(path)) continue;
    store.updateFile(pathe.relative(cwd, path), fs.readFileSync(path, 'utf8'));
  }
  const tokens = store.getTokens(undefined, updates);
  const sheets = new Map<string, string>();
  const [output, ...paths] = [...outputs];
  if (!output) throw new Error('Expected a base stylesheet');
  const splits = config.split ?? [];
  if (!splits.length) {
    sheets.set(output, generate({ ...options, output, tokens }));
    return sheets;
  }
  const matches = splits.map(({ include }) => createSourceMatcher(cwd, { ...config, include }));
  const shared = store.getTokens((file) => !matches.some((match) => match(file)), updates);
  const groups = matches.map((match) => store.getTokens(match, updates));
  try {
    const css = createSplitSheets({ config, tokens }, shared, groups);
    for (const [index, path] of [...outputs].entries()) {
      sheets.set(path, transform(css[index]!, { ...options, output: path }));
    }
  } catch (error) {
    sheets.set(output, errorSheet(error));
    for (const path of paths) sheets.set(path, '');
  }
  return sheets;
}

function writeSheets(sheets: Map<string, string>) {
  const changed = [];
  for (const [path, css] of sheets) {
    if (fs.existsSync(path) && fs.readFileSync(path, 'utf8') === css) continue;
    fs.mkdirSync(pathe.dirname(path), { recursive: true });
    fs.writeFileSync(path, css);
    changed.push(path);
  }
  return changed;
}

export { generate, generateSheets, getOutputPaths, writeSheets };
