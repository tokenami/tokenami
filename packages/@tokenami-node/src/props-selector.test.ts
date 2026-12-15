import { generate } from './generate';
import { expect, it } from 'vitest';
import { generateClassName, hash, type Config } from '@tokenami/config';
import { TokenStore } from './core';
import { createSheet } from './sheet';

const config: Config = {
  include: [],
  theme: {},
  themeSelector: () => ':root',
  aliases: { pad: ['padding'] },
  selectors: {
    hover: '&:not(:disabled):hover',
    focus: '&:focus',
    child: '.group:hover > &::before',
  },
  responsive: { md: '@media (min-width: 30rem)' },
};

function compile(source: string) {
  const store = new TokenStore(config);
  store.updateFile('component.tsx', source);
  return createSheet({ tokens: store.getTokens(), config });
}

it('inverts distinct sets into one shared property rule, regardless of key order or values', () => {
  const sheet = compile(`
    const first = css({ '--pad': n, '--background-color': 'red' })
    const second = css({ '--background-color': 'blue', '--padding': 4 })
    const third = { '--padding': '2em', '--margin': '1em' }
  `);
  const first = hash('--background-color --padding');
  const third = hash('--margin --padding');
  const padding = sheet.match(/[^{}]+\{ padding: var\(--padding, revert-layer\); \}/g);
  expect(padding).toHaveLength(1);
  expect(padding?.[0]?.match(/\.tk-/g)).toHaveLength(2);
  expect(padding?.[0]).not.toContain(`.tk-${hash('--padding')}`);
  expect(padding?.[0]).toContain(`.tk-${first}`);
  expect(padding?.[0]).toContain(`.tk-${third}`);
  expect(sheet).not.toMatch(/\[style|--background-color:|--padding:|data-tk/);
});

it('flattens conditions in config order and keeps pseudo-elements outside :where()', () => {
  const sheet = compile(`css({
    '--focus_background-color': 'plum', '--hover_background-color': 'coral', '--md_child_background-color': 'red'
  })`);
  expect(sheet).toContain(':where(:not(:disabled):hover)');
  expect(sheet).toContain(':where(:focus)');
  expect(sheet.indexOf(':where(:focus)')).toBeGreaterThan(
    sheet.indexOf(':where(:not(:disabled):hover)')
  );
  expect(sheet).toContain('@media (min-width: 30rem)');
  expect(sheet).toMatch(/:where\(\.group:hover\)>\.tk-\w+::before/);
  expect(sheet).not.toContain('--focus:');
});

it('keeps selectors stable when other sets are added and reports hash collisions', () => {
  const group = "css({ '--background-color': 'red', '--padding': 4 })";
  const selector = `.tk-${hash('--background-color --padding')}`;
  expect(compile(group)).toContain(selector);
  expect(compile("css({ '--display': 'grid', '--top': 0 });" + group)).toContain(selector);
  // The legacy hash uses the low byte of each character.
  expect(() =>
    compile(
      "css({ '--background-color': 'red', '--ā': 0 }); css({ '--background-color': 'red', '--ȁ': 0 })"
    )
  ).toThrow(/Conflicting class hash/);
});

it('emits a hover condition once per declaration and shares matching media queries', () => {
  const sheet = compile(`
    css({ '--hover_background-color': 'coral', '--md_color': 'plum' })
    css({ '--hover_background-color': 'red', '--md_display': 'grid' })
  `);
  expect(sheet.match(/:where\(:not\(:disabled\):hover\)/g)).toHaveLength(1);
  expect(sheet.match(/@media \(min-width: 30rem\)/g)).toHaveLength(1);
  expect(sheet).toMatch(/:is\(\.tk-[^)]+\):where\(:not\(:disabled\):hover\)/);
});

it('only activates a singleton when it occurs as a standalone input', () => {
  const source = "const base = {'--pad': amount, '--display': 'grid'};";
  const id = hash('--padding');
  expect(compile(source)).not.toContain(id);
  expect(compile(source + "css(base, {'--padding': other})")).toContain(id);
});

it('shares mixed sets after alias expansion and keeps inherited conditions in their layers', () => {
  const source = `
    css({ '--pad': amount, '--hover_color': tint })
    css({ '--padding': 3, '--md_color': theme })
    css({ '--color': fg })
  `;
  const sheet = compile(source);
  expect(sheet.match(/\.tk-/g)).toHaveLength(1);
  expect(sheet).toContain(`.tk-${hash('--padding')} { padding:`);
  expect(sheet).toContain(
    '[style]:where(:not(:disabled):hover) { color: var(--hover_color, revert-layer)'
  );
  expect(sheet).toContain(
    '@media (min-width: 30rem) { [style] { color: var(--md_color, revert-layer)'
  );
  expect(sheet).not.toContain(`.tk-${hash('--color')}`);
});

it('isolates the font shorthand from longhand fallbacks in distinct named layers', () => {
  const sheet = compile(
    `
    css({ '--font': '14px/20px system-ui' })
    css({ '--font-size': '2rem', '--line-height': '1' })
  `
  );
  const layers = sheet.split(/@layer (l\d+) \{/);
  expect(layers[1]).toBe('l0');
  expect(layers[2]).toContain('font: var(--font, revert-layer)');
  expect(layers[3]).toBe('l1');
  expect(layers[4]).toContain('font-size: var(--font-size, revert-layer)');
  expect(layers[4]).toContain('line-height: var(--line-height, revert-layer)');
});

it('extracts compose defaults into tkc and activates rules without a style attribute', () => {
  const sheet = compile(
    `
    const button = css.compose({
      '--pad': 4, '--hover_color': 'red',
      variants: { size: { small: { '--padding': 2, '--display': 'grid' } } }
    })
    css({ '--color': dynamic })
  `
  );
  const cls = generateClassName({ '--pad': 4, '--hover_color': 'red' });
  expect(sheet).toContain(`@layer tkc { .${cls} {`);
  expect(sheet).toContain('--padding: calc(4 * var(--padding__calc, 1))');
  expect(sheet).toContain('--hover_color: red;');
  expect(sheet).toContain(
    `.${cls}:where(:not(:disabled):hover) { color: var(--hover_color, revert-layer);`
  );
  expect(sheet).not.toContain('--display: grid');
  expect(sheet).toContain(`.tk-${hash('--display --padding')},.${cls} { padding:`);
  expect(sheet).not.toContain(`.tk-${hash('--padding')}`);
});

it('keeps distinct defaults under distinct classes while sharing one declaration', () => {
  const sheet = compile(
    "css.compose({ '--color': 'red' }); css.compose({ '--color': 'blue' }); css({ '--color': fg })"
  );
  const red = generateClassName({ '--color': 'red' });
  const blue = generateClassName({ '--color': 'blue' });
  expect(sheet).toContain(`[style],.${red},.${blue} { color:`);
  expect(sheet).toContain(`.${red} { --color: red; }`);
  expect(sheet).toContain(`.${blue} { --color: blue; }`);
  expect(sheet.match(/color: var\(--color/g)).toHaveLength(1);
});

it.each([true, false])(
  'rebuilds published utility groups, variants and native keywords (minify=%s)',
  (minify) => {
    const source = new TokenStore(config);
    source.updateFile(
      'library.tsx',
      `
    const button = css.compose({
      '--display': 'block', '--height': 'inherit',
      variants: {size: {lg: {'--pad': 18, '--font-size':'24px', '--hover_background-color':'red'}}}
    });
    css({'--md_display':'flex','--hover_background-color':'blue'});
  `
    );
    const published = generate({
      tokens: source.getTokens(),
      config,
      output: 'library.css',
      minify,
    });
    const app = new TokenStore(config);
    app.updateFile('library.css', published);
    const sheet = createSheet({ tokens: app.getTokens(), config });
    const variant = '.tk-' + hash('--hover_background-color --padding');
    const utility = '.tk-' + hash('--hover_background-color --md_display');
    expect(sheet).toContain(variant + ' { padding:');
    expect(sheet).toContain(utility + ' { display:');
    expect(sheet).toContain('[style] { font-size:');
    expect(sheet).toContain(':where(:not(:disabled):hover)');
    expect(sheet).toContain('height: inherit; --height: initial;');
    expect(sheet).toContain('--display: block;');
  }
);

it('recovers utilities from a stylesheet without a component layer', () => {
  const store = new TokenStore(config);
  store.updateFile('lib.css', compile("css({'--padding':'5px'})"));
  expect(store.getTokens().propertySets).toEqual([['--padding']]);
});

it('scans raw Vue script blocks and multiline template bindings', () => {
  const store = new TokenStore(config);
  store.updateFile(
    'App.vue',
    `
    <script setup lang="ts">
      const style = css({ '--pad': 2 });
      const button = css.compose({ '--height':'auto' });
    </script>
    <template>
      <div v-bind="css({
        '--display': 'flex', '--color': tone
      })" />
      <span :style='css({ "--margin": 2 }).style' />
    </template>
  `
  );
  expect(store.getTokens().propertySets).toEqual([
    ['--pad'],
    ['--display', '--color'],
    ['--margin'],
  ]);
  expect(Object.keys(store.getTokens().composeBlocks)).toEqual([
    '.' + generateClassName({ '--height': 'auto' }),
  ]);
});

it('preserves script literals and reads only Vue bindings, even with a malformed end tag', () => {
  const store = new TokenStore(config);
  store.updateFile(
    'App.vue',
    `
    <script setup lang="ts">
      const example = '<!--';
      const template = " v-bind=\\"css({ '--left': 2 })\\"";
      const button = css.compose({ '--display': 'flex' });
    </script\t\n ignored>
    <template>
      <!-- <span v-bind="css({ '--right': 1 })" /> -->
      <button v-bind="css({ &quot;--margin&quot;: 3 })" />
    </template>
  `
  );
  const tokens = store.getTokens();
  expect(tokens.propertySets).toEqual([['--margin']]);
  expect(Object.keys(tokens.composeBlocks)).toEqual([
    '.' + generateClassName({ '--display': 'flex' }),
  ]);
});

it('ignores bindings inside an unterminated Vue comment', () => {
  const store = new TokenStore(config);
  store.updateFile(
    'App.vue',
    '<template>' + '<!--'.repeat(500) + `<div v-bind="css({ '--gap': 2 })" />`
  );
  expect(store.getTokens().propertySets).toEqual([]);
});
