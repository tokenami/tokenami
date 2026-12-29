import { propertyClass, type Config } from '@tokenami/config';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { findUsedTokens } from './core';
import { generate, generateSheets, writeSheets } from './generate';

const config: Config = {
  include: ['*.ts'],
  output: 'base.css',
  split: [
    { include: ['a.ts', 'both.ts'], output: 'styles/a.css' },
    { include: ['b.ts', 'both.ts'], output: 'styles/b.css' },
  ],
  system: {
    themeSelector: () => ':root',
    theme: {
      size: { fluid: 'calc(var(--scale, 1) * 1rem)' },
      shadow: { inset: 'var(--edge, inset) 0 0 1px black' },
      motion: { show: 'var(--anim_enter)' },
      anim: { enter: 'fade 1s' },
      alpha: { start: '0.1' },
    },
    keyframes: { fade: { from: { opacity: 'var(--alpha_start)' } } },
    customProperties: { scale: ['number'], edge: [] },
    selectors: { hover: '&:hover' },
    globalStyles: { body: { margin: 0 } },
  },
};

it('partitions grouped classes before rendering and preserves scoped theme inputs', async () => {
  const cwd = await mkdtemp(join(tmpdir(), 'tokenami-'));
  const options = { cwd, config };
  try {
    const component = (scale: number) =>
      `css.compose({'--scale': ${scale}, '--edge': 'inset', '--font-size': 'var(--size_fluid)', '--box-shadow': 'var(--shadow_inset)', '--hover_color': 'red'})`;
    await writeFile(join(cwd, 'root.ts'), component(1) + ";css({'--display':'grid'})");
    await writeFile(
      join(cwd, 'a.ts'),
      component(2) +
        ';' +
        component(3) +
        ";css({'--display':'flex', '--animation':'var(--motion_show)'})"
    );
    await writeFile(join(cwd, 'both.ts'), "css({'--opacity': 1})");
    const sheets = await generateSheets(options);
    expect([...sheets.keys()]).toEqual(
      ['base.css', 'styles/a.css', 'styles/b.css'].map((file) => join(cwd, file))
    );
    const [baseSheet, a, b] = [...sheets.values()] as [string, string, string];
    expect(baseSheet).toContain('@layer global');
    expect(baseSheet).toContain('@layer l2');
    expect(baseSheet).not.toContain('opacity');
    expect(a).toContain(':is(');
    expect(a).toContain(':where(:hover)');
    expect(a).toContain('@keyframes fade');
    expect(a).toContain('--alpha_start: .1');
    expect(a).toContain('--anim_enter: fade 1s');
    expect(b).not.toContain('fade');
    for (const css of [a, b]) {
      expect(css).toContain('opacity: var(--opacity, revert-layer)');
      expect(css).not.toContain(propertyClass('--display'));
      expect(css).not.toContain('@layer global');
    }
    const tokens = await findUsedTokens(cwd, {
      ...config,
      include: ['a.ts'],
    });
    const classes = Object.keys(tokens.composeBlocks);
    expect(classes).toHaveLength(2);
    for (const selector of classes) {
      expect(baseSheet).not.toContain(selector);
      expect(b).not.toContain(selector);
      expect(a).toContain(selector);
    }
    const shared = await findUsedTokens(cwd, {
      ...config,
      include: ['root.ts'],
    });
    for (const selector of Object.keys(shared.composeBlocks)) expect(a).not.toContain(selector);
    expect(a).toMatch(/:root :where\([^{}]+\)\s*\{[^}]*--size_fluid: calc\(var\(--_scale/);
    expect(a).toMatch(/:root :where\([^{}]+\)\s*\{[^}]*--shadow_inset: var\(--_edge/);
    expect(a).not.toMatch(/:root\s*\{[^}]*--size_fluid/);
    expect(writeSheets(sheets)).toHaveLength(3);
    expect(writeSheets(await generateSheets(options))).toEqual([]);
    await writeFile(join(cwd, 'a.ts'), component(4));
    expect(writeSheets(await generateSheets(options))).toEqual([join(cwd, 'styles/a.css')]);
    await rm(join(cwd, 'a.ts'));
    const deleted = await generateSheets(options);
    expect([...deleted.values()][1]).toEqual([...deleted.values()][2]);
    expect([...deleted.values()][1]).not.toContain('--scale');
    const single = { ...options, config: { ...config, split: undefined } };
    const tokensAll = await findUsedTokens(cwd, config);
    expect([...(await generateSheets(single)).values()]).toEqual([
      generate({ ...single, output: 'base.css', tokens: tokensAll }),
    ]);
  } finally {
    await rm(cwd, { recursive: true, force: true });
  }
});

it('applies split globs only to sources that pass the project filters', async () => {
  const cwd = await mkdtemp(join(tmpdir(), 'tokenami-'));
  try {
    await writeFile(join(cwd, 'page.ts'), "css({'--display':'grid'})");
    await writeFile(join(cwd, 'shared.ts'), "css({'--color':'red'})");
    await writeFile(join(cwd, 'ignored.ts'), "css({'--padding':1})");
    await writeFile(join(cwd, 'outside.js'), "css({'--margin':1})");
    const sheets = await generateSheets({
      cwd,
      config: {
        ...config,
        exclude: ['ignored.ts'],
        split: [{ include: ['*.{js,ts}', '!shared.ts'], output: 'page.css' }],
      },
    });
    const baseSheet = sheets.get(join(cwd, 'base.css'));
    const splitSheet = sheets.get(join(cwd, 'page.css'));
    expect(baseSheet).toContain('var(--color,');
    expect(baseSheet).not.toContain('var(--display,');
    expect(splitSheet).toContain('var(--display,');
    expect(splitSheet).not.toContain('var(--color,');
    for (const css of sheets.values()) {
      expect(css).not.toContain('var(--padding,');
      expect(css).not.toContain('var(--margin,');
    }
  } finally {
    await rm(cwd, { recursive: true, force: true });
  }
});

it('keeps logical resets after split components and resolves inputs from another split', async () => {
  const cwd = await mkdtemp(join(tmpdir(), 'tokenami-'));
  try {
    await writeFile(join(cwd, 'root.ts'), "css.compose({'--padding-block':'7px'})");
    await writeFile(join(cwd, 'a.ts'), "css({'--scale':2})");
    await writeFile(
      join(cwd, 'b.ts'),
      "css.compose({'--padding-block':'3px','--padding-block-start':'2px','--font-size':'var(--size_fluid)'})"
    );
    for (const split of [config.split, [...config.split].reverse()]) {
      const sheets = await generateSheets({ cwd, config: { ...config, split }, minify: true });
      const child = sheets.get(join(cwd, 'styles/b.css'));
      expect(child).toMatch(
        /padding-block:var\(--padding-block,revert-layer\).*padding-block:revert-layer/
      );
      expect(child).toContain(`:root :where(.${propertyClass('--scale')})`);
      expect(child).not.toContain('--_scale:var(--scale');
    }
  } finally {
    await rm(cwd, { recursive: true, force: true });
  }
});

it('quotes backslashes and quotes in the generated error message', () => {
  const message = String.raw`C:\src\theme\\"; color: red; /*`;
  const css = generate({
    output: config.output,
    config: {
      ...config,
      system: {
        ...config.system,
        themeSelector() {
          throw new Error(message);
        },
      },
    },
    tokens: { properties: ['--color'], utilities: ['--color'], values: [], composeBlocks: {} },
  });
  expect(css).toContain(`content: ${JSON.stringify('Error generating stylesheet: ' + message)};`);
});
