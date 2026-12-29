import { createSourceMatcher, findSourceFiles } from './source-files';
import type { Config } from '@tokenami/config';
import * as fs from 'fs';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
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
    output: 'tokenami.css',
    system: {
      theme: {},
      themeSelector: () => ':root',
      queries: { small: '@media (max-width: 640px)', touch: '@media (pointer: coarse)' },
    },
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
      output: 'tokenami.css',
      system: {
        theme: {},
        themeSelector: () => ':root',
      },
    });
    expect(tokens.properties).toEqual(['--width', '--height', '--color', '--padding', '--margin']);
  } finally {
    await rm(cwd, { recursive: true, force: true });
  }
});

it.each([
  {
    include: ['./src/**/*.{ts,tsx}', '!src/generated/', 'single.js'],
    exclude: ['**/*.test.ts', 'src/private', 'dist/'],
    accepted: ['single.js', 'src/a.ts', 'src/b.tsx'],
    rejected: [
      'src/.hidden.ts',
      'src/a.test.ts',
      'src/generated/a.ts',
      'src/private/b.ts',
      'other.js',
    ],
  },
  {
    include: ['**/*.ts', '**/*.tsx'],
    exclude: ['dist/', 'src/\\[id\\].tsx', 'src/\\(app\\)/generated'],
    accepted: ['src/(app)/a.ts', 'src/index.tsx'],
    rejected: ['dist/a.ts', 'src/[id].tsx', 'src/(app)/generated/a.ts'],
  },
  {
    include: ['../../packages/**/*.ts'],
    exclude: [],
    accepted: ['src/a.ts', '../shared/b.ts'],
    rejected: ['other.js'],
  },
  {
    include: ['src/../lib/*.ts'],
    exclude: [],
    accepted: ['lib/a.ts'],
    rejected: ['src/a.ts'],
  },
  {
    include: ['./src/**/*.ts', 'node_modules/@acme/ds/*.css'],
    exclude: ['node_modules', '**/ignored.css'],
    accepted: ['src/app.ts', 'node_modules/@acme/ds/tokenami.css'],
    rejected: ['node_modules/@acme/ds/ignored.css', 'node_modules/other/a.css'],
  },
  {
    include: ['**/*.css', 'node_modules/@acme/ds/tokenami.css', 'ignored.css'],
    exclude: ['node_modules', 'ignored.css'],
    accepted: ['node_modules/@acme/ds/tokenami.css'],
    rejected: ['node_modules/@acme/ds/other.css', 'ignored.css'],
  },
])(
  'matches editor and filesystem sources for $include and $exclude',
  async ({ include, exclude, accepted, rejected }) => {
    const root = await mkdtemp(join(tmpdir(), 'tokenami-'));
    const cwd = join(root, 'packages/app');
    const config: Config = {
      include,
      exclude,
      system: { theme: {}, themeSelector: () => ':root' },
    };
    const absolute = (path: string) => join(cwd, path);
    try {
      const paths = [...accepted, ...rejected].map(absolute);
      for (const path of paths) {
        await mkdir(dirname(path), { recursive: true });
        await writeFile(path, '');
      }
      const matches = createSourceMatcher(cwd, config);
      const files = await findSourceFiles(cwd, config);
      const expected = accepted.map(absolute).sort();
      expect(paths.filter(matches).sort()).toEqual(expected);
      expect(files.map(absolute).sort()).toEqual(expected);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }
);
