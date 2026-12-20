import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { findTokens, getConfigAtPath } from './utils';

it('loads a config function and rejects a plain object with migration guidance', () => {
  const dir = mkdtempSync(join(tmpdir(), 'tokenami-'));
  try {
    const path = join(dir, 'tokenami.config.ts');
    writeFileSync(path, `
      export const aliases = { p: ['padding'] };
      const config = { include: [], theme: {}, themeSelector: () => ':root', aliases };
      export default () => config;
    `);
    expect(getConfigAtPath(path).aliases).toEqual({ p: ['padding'] });
    const legacy = join(dir, 'legacy.ts');
    writeFileSync(legacy, 'export default { include: [], theme: {} };');
    expect(() => getConfigAtPath(legacy)).toThrow('export a function returning the Tokenami config');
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
