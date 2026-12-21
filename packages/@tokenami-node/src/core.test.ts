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

it('keeps responsive and composed defaults in the same order across directory listings', async () => {
  const cwd = await mkdtemp(join(tmpdir(), 'tokenami-'));
  const config: Config = {
    include: ['src/**/*.ts'],
    theme: {},
    themeSelector: () => ':root',
    responsive: { small: '@media (max-width: 640px)', touch: '@media (pointer: coarse)' },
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
    expect(original).toMatch(/var\(--touch_display,[\s\S]*var\(--small_display,/);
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
