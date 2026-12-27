import { createSourceMatcher, findSourceFiles } from './source-files';
import type { Config } from '@tokenami/config';
import * as fs from 'fs';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { findUsedTokens } from './core';
import { generate } from './generate';

vi.mock('fs', async (importOriginal) => {
  const original = await importOriginal<typeof fs>();
  return { ...original, readdirSync: vi.fn(original.readdirSync) };
});

it('orders queries by config and composed defaults by file across directory listings', async () => {
  const cwd = await mkdtemp(join(tmpdir(), 'tokenami-'));
  const config: Config = {
    include: ['src/**/*.ts'],
    theme: {},
    themeSelector: () => ':root',
    queries: { small: '@media (max-width: 640px)', touch: '@media (pointer: coarse)' },
  };

  try {
    await mkdir(join(cwd, 'src/a'), { recursive: true });
    await mkdir(join(cwd, 'src/b'));
    await writeFile(join(cwd, 'src/z.ts'), "css({ '--touch_display': 'none' })");
    await writeFile(join(cwd, 'src/a/z.ts'), "css.compose({ '--color': 'red' })");
    await writeFile(join(cwd, 'src/a/a.ts'), "css({ '--small_display': 'flex' })");
    await writeFile(join(cwd, 'src/b/b.ts'), "css.compose({ '--color': 'blue' })");

    const scan = async () => {
      const tokens = await findUsedTokens(cwd, config);
      return generate({ tokens, config, output: 'tokenami.css' });
    };
    const original = await scan();
    const actual = await vi.importActual<typeof fs>('fs');
    const listing = vi.mocked(fs.readdirSync).mockClear();
    listing.mockImplementation((...args) => actual.readdirSync(...args).reverse());
    expect(await scan()).toBe(original);
    expect(listing).toHaveBeenCalled();
    expect(original).toMatch(/var\(--small_display,[\s\S]*var\(--touch_display,/);
    expect(original).toMatch(/--color: red;[\s\S]*--color: blue;/);
  } finally {
    vi.mocked(fs.readdirSync).mockReset();
    await rm(cwd, { recursive: true, force: true });
  }
});

it('preserves explicit file order, glob root order, exclusions and order within a file', async () => {
  const cwd = await mkdtemp(join(tmpdir(), 'tokenami-'));
  try {
    await mkdir(join(cwd, 'lib'));
    await mkdir(join(cwd, 'app'));
    await writeFile(join(cwd, 'z.ts'), "css({ '--width': 1, '--height': 2 })");
    await writeFile(join(cwd, 'a.ts'), "css({ '--color': 'red' })");
    await writeFile(join(cwd, 'lib/base.ts'), "css({ '--padding': 1 })");
    await writeFile(join(cwd, 'app/main.ts'), "css({ '--margin': 2 })");
    await writeFile(join(cwd, 'app/ignored.ts'), "css({ '--display': 'none' })");

    const tokens = await findUsedTokens(cwd, {
      include: ['z.ts', 'a.ts', 'lib/*.ts', 'app/*.ts'],
      exclude: ['app/ignored.ts'],
      theme: {},
      themeSelector: () => ':root',
    });
    expect(tokens.properties).toEqual(['--width', '--height', '--color', '--padding', '--margin']);
  } finally {
    await rm(cwd, { recursive: true, force: true });
  }
});

it('matches editor paths against the files selected for generation and check', async () => {
  const cwd = await mkdtemp(join(tmpdir(), 'tokenami-'));
  const config: Config = {
    include: ['./src/**/*.{ts,tsx}', '!src/generated/**', 'single.js', 'src/private/a.ts'],
    exclude: ['**/*.test.ts', 'src/private'],
    theme: {},
    themeSelector: () => ':root',
  };
  const paths = [
    'src/a.ts',
    'src/b.tsx',
    'src/.hidden.ts',
    'src/a.test.ts',
    'src/generated/a.ts',
    'src/private/a.ts',
    'single.js',
    'other.js',
  ];
  try {
    await mkdir(join(cwd, 'src/private'), { recursive: true });
    await mkdir(join(cwd, 'src/generated'), { recursive: true });
    for (const path of paths) await writeFile(join(cwd, path), '');
    const matches = createSourceMatcher(cwd, config);
    const files = await findSourceFiles(cwd, config);
    const absolute = (path: string) => join(cwd, path);
    const expected = ['single.js', 'src/a.ts', 'src/b.tsx'].map(absolute);
    expect(paths.map(absolute).filter(matches).sort()).toEqual(expected);
    expect(files.map(absolute).sort()).toEqual(expected);
  } finally {
    await rm(cwd, { recursive: true, force: true });
  }
});
