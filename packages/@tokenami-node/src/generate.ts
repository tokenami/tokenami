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
 * generateSheets
 * -----------------------------------------------------------------------------------------------*/

type ProjectOptions = Omit<GenerateSheetParams, 'tokens' | 'output'> & {
  cwd: string;
  updates?: TokenStore;
};

async function generateSheets(options: ProjectOptions) {
  const { cwd, config, updates } = options;
  const outputs = getOutputPaths(cwd, config);
  const store = new TokenStore(config);
  const files = await findSourceFiles(cwd, config);
  for (const file of files) {
    const path = pathe.resolve(cwd, file);
    if (outputs.has(path)) continue;
    const relativePath = pathe.relative(cwd, path);
    const content = fs.readFileSync(path, 'utf8');
    store.updateFile(relativePath, content);
  }
  const tokens = store.getTokens(undefined, updates);
  const sheets = new Map<string, string>();
  const [output, ...paths] = [...outputs];
  if (!output) throw new Error('Expected a base stylesheet');
  const splits = config.split ?? [];
  if (!splits.length) {
    const css = generate({ ...options, output, tokens });
    sheets.set(output, css);
    return sheets;
  }
  const matches = splits.map(({ include }) => createSourceMatcher(cwd, { ...config, include }));
  const shared = store.getTokens((file) => !matches.some((match) => match(file)), updates);
  const groups = matches.map((match) => store.getTokens(match, updates));
  try {
    const splitSheets = createSplitSheets({ config, tokens }, shared, groups);
    const outputPaths = [output, ...paths];
    for (const [index, path] of outputPaths.entries()) {
      const sheet = splitSheets[index];
      if (sheet === undefined) throw new Error(`Expected a stylesheet for ${path}`);
      const css = transform(sheet, { ...options, output: path });
      sheets.set(path, css);
    }
  } catch (error) {
    const css = errorSheet(error);
    sheets.set(output, css);
    for (const path of paths) sheets.set(path, '');
  }
  return sheets;
}

/* -------------------------------------------------------------------------------------------------
 * getOutputPaths
 * -----------------------------------------------------------------------------------------------*/

function getOutputPaths(cwd: string, config: Config) {
  const output = getOutputPath(cwd, config.output);
  const splits = config.split ?? [];
  const paths = splits.map((split) => getOutputPath(cwd, split.output));
  const outputs = new Set([output, ...paths]);
  if (outputs.size !== paths.length + 1) throw new Error('Stylesheet outputs must be unique');
  return outputs;
}

/* -------------------------------------------------------------------------------------------------
 * writeSheets
 * -----------------------------------------------------------------------------------------------*/

function writeSheets(sheets: Map<string, string>) {
  const changed = [];
  for (const [path, css] of sheets) {
    if (fs.existsSync(path) && fs.readFileSync(path, 'utf8') === css) continue;
    const directory = pathe.dirname(path);
    fs.mkdirSync(directory, { recursive: true });
    fs.writeFileSync(path, css);
    changed.push(path);
  }
  return changed;
}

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
  const code = Buffer.from(sheet);
  const transformed = lightning.transform({
    code,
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

export { generate, generateSheets, getOutputPaths, writeSheets };
