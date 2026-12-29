import { mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import ts from 'typescript/lib/tsserverlibrary.js';
import { createConfigLoader, findTokens, generateConfig, getConfigAtPath } from './utils';

it('loads a config function and rejects a plain object with migration guidance', () => {
  const dir = mkdtempSync(join(tmpdir(), 'tokenami-'));
  try {
    const path = join(dir, 'tokenami.config.ts');
    writeFileSync(
      path,
      `
      export const aliases = { p: ['padding'] };
      const config = { include: [], system: { theme: {}, themeSelector: () => ':root', aliases } };
      export default () => config;
    `
    );
    expect(getConfigAtPath(path).system.aliases).toEqual({ p: ['padding'] });
    const legacy = join(dir, 'legacy.ts');
    writeFileSync(legacy, 'export default { include: [], theme: {} };');
    expect(() => getConfigAtPath(legacy)).toThrow(
      'export a function returning the Tokenami config'
    );
  } finally {
    rmSync(dir, { recursive: true });
  }
});

it('reads ordinary selectors alongside escaped JS keys without skipping adjacent tokens', () => {
  const source = String.raw`css({
    '--{&:hover}_color': 'var(--color_primary)',
    "--md_{&[data-state=\"open\"]}_color": 'red',
    '--{&.\u{1F338}}_color': 'blue',
    '--{&:focus}_color': 'green',
    '--{&:active}_\u0063olor': 'orange',
    '--display': 'block',
  })`;
  expect([...findTokens(source)]).toEqual([
    '--{&:hover}_color',
    '--color_primary',
    '--md_{&[data-state="open"]}_color',
    '--{&.🌸}_color',
    '--{&:focus}_color',
    '--{&:active}_color',
    '--display',
  ]);
});

it.each(['deleted', 'invalid'])('keeps watching a previously loaded %s JSON import', (state) => {
  const cwd = realpathSync(mkdtempSync(join(tmpdir(), 'tokenami-')));
  const config = join(cwd, 'config.ts');
  const theme = join(cwd, 'theme.json');
  const watched = new Set<string>();
  const sys = {
    ...ts.sys,
    watchFile(file: string) {
      watched.add(file);
      return { close: () => watched.delete(file) };
    },
  };
  const loader = createConfigLoader({ sys, WatchFileKind: ts.WatchFileKind }, () => {});
  try {
    writeFileSync(
      config,
      "import theme from './theme.json'; export default () => ({ include: [], system: { theme } })"
    );
    writeFileSync(theme, '{}');
    loader.load(config);
    expect(watched.has(theme)).toBe(true);
    if (state === 'deleted') rmSync(theme);
    else writeFileSync(theme, '{');
    expect(() => loader.load(config)).toThrow();
    expect(watched.has(theme)).toBe(true);
    writeFileSync(theme, '{"color":{"accent":"red"}}');
    expect(loader.load(config).system.theme).toEqual({ color: { accent: 'red' } });
  } finally {
    loader.dispose();
    rmSync(cwd, { recursive: true });
  }
});

it.each(['ts', 'js', 'cjs', 'mjs'])('sets output defaults in the %s stub', (ext) => {
  const config = generateConfig("'src/**/*'", `tokenami.config.${ext}`);
  expect(config).toContain('exclude: []');
  expect(config).toContain("output: 'tokenami.css'");
  expect(config).toContain('split: []');
});

it('names a missing include or system when loading a config', () => {
  const dir = mkdtempSync(join(tmpdir(), 'tokenami-'));
  try {
    const path = join(dir, 'tokenami.config.ts');
    writeFileSync(path, 'export default () => ({ theme: {} })');
    expect(() => getConfigAtPath(path)).toThrow('`include` must be an array');
    writeFileSync(path, "export default () => ({ include: ['*.ts'], theme: {} })");
    expect(() => getConfigAtPath(path, { cache: false })).toThrow('`system` is missing');
  } finally {
    rmSync(dir, { recursive: true });
  }
});
