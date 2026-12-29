import { supportedProperties } from './supports';
import { generate } from './generate';
import { expect, it } from 'vitest';
import {
  generateClassName,
  hash,
  parseProperty,
  propertyClass,
  resetClass,
  splitPropertyAlias,
  splitPropertyName,
  stringifyProperty,
  type Config,
} from '@tokenami/config';
import { TokenStore } from './core';
import { createSheet } from './sheet';

const config: Config = {
  include: [],
  output: 'tokenami.css',
  system: {
    theme: {},
    themeSelector: () => ':root',
    aliases: { pad: ['padding'] },
    selectors: {
      hover: '&:not(:disabled):hover',
      focus: '&:focus',
      child: '.group:hover > &::before',
    },
    queries: { md: '@media (min-width: 30rem)' },
  },
};

function compile(source: string) {
  const store = new TokenStore(config);
  store.updateFile('component.tsx', source);
  return createSheet({ tokens: store.getTokens(), config });
}

it('generates one class and rule per property, regardless of key order or values', () => {
  const sheet = compile(`
    const first = css({ '--pad': n, '--background-color': 'red' })
    const second = css({ '--background-color': 'blue', '--padding': 4 })
    const third = { '--padding': '2em', '--margin': '1em' }
  `);
  const padding = sheet.match(/[^{}]+\{ padding: var\(--padding, revert-layer\); \}/g);
  expect(padding).toHaveLength(1);
  expect(padding?.[0]?.trim()).toBe(
    `.${propertyClass('--padding')} { padding: var(--padding, revert-layer); }`
  );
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
  expect(sheet).toMatch(/:where\(\.group:hover\)>\.t[a-z0-9]{4}::before/);
  expect(sheet).not.toContain('--focus:');
});

it('orders arbitrary conditions by specificity, then selector text, in either source order', () => {
  const keys = [
    '--hover_color',
    '--focus_color',
    '--{&:where(#id)}_color',
    '--{&_span}_color',
    '--{&:focus}_color',
    '--{&:hover}_color',
    '--{&:hover:focus}_color',
    '--{&#id}_color',
    '--md_hover_color',
    '--md_{&:focus}_color',
    '--md_{&:focus:hover}_color',
  ] as const;
  for (const order of [keys, [...keys].reverse()]) {
    const styles = Object.fromEntries(order.map((key) => [key, 'red']));
    const sheet = compile(`css(${JSON.stringify(styles)})`);
    const declarations = Array.from(
      sheet.matchAll(/color: var\((.+?), revert-layer\)/g),
      (m) => m[1]
    );
    expect(declarations).toEqual(keys.map((key) => parseProperty(key)));
  }
});

it('ranks each selector in a list independently, keeping nested lists intact', () => {
  const sheet = compile(`css({
    '--{&:hover,&#id}_color': 'red',
    '--{&:is(:focus,:hover):active}_color': 'blue',
  })`);
  const layers = sheet.split(/@layer l\d+ \{/).slice(1);
  expect(layers).toHaveLength(3);
  expect(layers[0]).toContain(':where(:hover)');
  expect(layers[1]).toContain(':where(:is(:focus,:hover):active)');
  expect(layers[2]).toContain(':where(#id)');
});

it('keeps both branches of a named selector together before Lightning CSS merges declarations', () => {
  const heading = '& .text, &:where(article) :is(h2, h3)';
  const project = { ...config, system: { ...config.system, selectors: { heading } } };
  const styles = {
    '--heading_font-weight': '700',
    '--heading_line-height': '1',
    '--heading_font-family': 'serif',
    '--heading_margin-top': '37px',
  };
  const store = new TokenStore(project);
  store.updateFile('heading.ts', `css.compose(${JSON.stringify(styles)})`);
  const params = { config: project, tokens: store.getTokens() };
  const cls = '.' + generateClassName(styles);
  const list = `${cls} :where(.text),${cls}:where(:where(article)) :where(:is(h2,h3))`;
  const sheet = createSheet(params);
  const css = generate({ ...params, output: 'heading.css', minify: true });
  const merged = css.split(`${list}{`)[1]?.split('}')[0];
  for (const property of ['font-weight', 'line-height', 'font-family', 'margin-top']) {
    expect(sheet).toContain(`${list} { ${property}: var(--heading_${property}, revert-layer); }`);
    expect(merged).toContain(`${property}:var(--heading_${property},revert-layer)`);
  }
});

it('keeps grouped theme inputs inside their queries and resolves each child independently', () => {
  const project: Config = {
    ...config,
    system: {
      ...config.system,
      selectors: { items: ['@media (hover: hover)', '& > span, & > strong'] },
      customProperties: { tone: ['color'] },
      theme: { color: { mixed: 'var(--tone)' } },
    },
  };
  const store = new TokenStore(project);
  store.updateFile(
    'items.ts',
    "css({ '--md_items_tone': 'red', '--color': 'var(--color_mixed)' })"
  );
  const sheet = createSheet({ config: project, tokens: store.getTokens() });
  const cls = '.' + propertyClass('--md_items_tone');
  const list = `${cls}>:where(span),${cls}>:where(strong)`;
  expect(sheet).toContain(`:root :where(${list})`);
  expect(sheet).toContain(
    `@media (min-width: 30rem) { @media (hover: hover) { ${list} { --_tone: var(--md_items_tone, revert-layer);`
  );
});

it('groups standard pseudo-elements without coupling a fallback to a vendor selector', () => {
  const project = {
    ...config,
    system: {
      ...config.system,
      selectors: { mixed: '& .label, &::-webkit-scrollbar', edges: '&::before, &::after' },
    },
  };
  const store = new TokenStore(project);
  store.updateFile('box.ts', "css({ '--mixed_color': 'red', '--edges_color': 'blue' })");
  const sheet = createSheet({ config: project, tokens: store.getTokens() });
  const cls = '.' + propertyClass('--edges_color');
  expect(sheet).toContain(
    `${cls}::before,${cls}::after { color: var(--edges_color, revert-layer); }`
  );
  expect(sheet).toContain(':where(.label) { color: var(--mixed_color, revert-layer); }');
  expect(sheet).toContain('::-webkit-scrollbar { color: var(--mixed_color, revert-layer); }');
});

it('keeps a parent reset before a nested component’s own logical declaration', () => {
  const project = { ...config, system: { ...config.system, selectors: { pair: '& > div, &' } } };
  const store = new TokenStore(project);
  const defaults = { '--pair_padding-inline': '8px' };
  store.updateFile('box.ts', `css.compose(${JSON.stringify(defaults)})`);
  const sheet = createSheet({ config: project, tokens: store.getTokens() });
  const reset = '.' + resetClass('--pair_padding-inline');
  const component = '.' + generateClassName(defaults);
  // Both branches can match the same child. Moving the parent's reset
  // after the child's own rule rolls back its 8px padding.
  expect(sheet).toContain(
    `${reset}>:where(div) { padding-inline: revert-layer; } ` +
      `${component} { padding-inline: var(--pair_padding-inline, revert-layer); }`
  );
});

it('groups adjacent branches only within the same wrapper', () => {
  const project: Config = {
    ...config,
    system: {
      ...config.system,
      selectors: { items: ['&:hover, &:focus', '& > span, & > strong'] },
    },
  };
  const store = new TokenStore(project);
  store.updateFile('items.ts', "css({ '--items_color': 'red' })");
  const sheet = createSheet({ config: project, tokens: store.getTokens() });
  const cls = '.' + propertyClass('--items_color');
  for (const state of ['hover', 'focus']) {
    expect(sheet).toContain(
      `${cls}:where(:${state}) { ${cls}>:where(span),${cls}>:where(strong) { color: var(--items_color, revert-layer); }`
    );
  }
});

it('keeps short CSS identifiers stable when other properties are added', () => {
  const group = "css({ '--background-color': 'red', '--padding': 4 })";
  const id = propertyClass('--padding');
  expect(id).toMatch(/^t[a-z0-9]{3}$/);
  expect(compile(group)).toContain('.' + id);
  expect(compile("css({ '--display': 'grid', '--top': 0 });" + group)).toContain('.' + id);
});

it('emits a hover condition once per declaration and shares matching media queries', () => {
  const sheet = compile(`
    css({ '--hover_background-color': 'coral', '--md_color': 'plum' })
    css({ '--hover_background-color': 'red', '--md_display': 'grid' })
  `);
  expect(sheet.match(/:where\(:not\(:disabled\):hover\)/g)).toHaveLength(1);
  expect(sheet.match(/@media \(min-width: 30rem\)/g)).toHaveLength(1);
  expect(sheet).toMatch(/\.t[a-z0-9]{4}:where\(:not\(:disabled\):hover\)/);
});

it('uses the same class for standalone and grouped properties', () => {
  const source = "const base = {'--padding': amount, '--display': 'grid'};";
  const id = propertyClass('--padding');
  expect(compile(source)).toContain(id);
  expect(compile(source + "css(base, {'--padding': other})")).toContain(id);
});

it('shares mixed sets after alias expansion and keeps inherited conditions in their layers', () => {
  const source = `
    css({ '--pad': amount, '--hover_color': tint })
    css({ '--padding': 3, '--md_color': theme })
    css({ '--color': fg })
  `;
  const sheet = compile(source);
  expect(sheet.split(propertyClass('--padding'))).toHaveLength(2);
  expect(sheet).toContain(`.${propertyClass('--padding')} { padding:`);
  expect(sheet).toContain(
    `.${propertyClass(
      '--hover_color'
    )}:where(:not(:disabled):hover) { color: var(--hover_color, revert-layer)`
  );
  expect(sheet).toContain(
    `@media (min-width: 30rem) { .${propertyClass(
      '--md_color'
    )} { color: var(--md_color, revert-layer)`
  );
  expect(sheet).toContain(`.${propertyClass('--color')}`);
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
  expect(sheet).toContain(`.${propertyClass('--padding')},.${cls} { padding:`);
});

it.each(['inherit', 'initial', 'unset', 'revert', 'revert-layer'])(
  'keeps %s on the component variable above the utility layers',
  (keyword) => {
    const sheet = compile(`css.compose({ '--color': '${keyword}' })`);
    const name = generateClassName({ '--color': keyword });
    expect(sheet).toContain(`@layer tkc { .${name} { --color: ${keyword}; } }`);
    expect(sheet).toContain(`.${name} { color: var(--color, revert-layer);`);
    expect(sheet.indexOf('@layer tk {')).toBeLessThan(sheet.indexOf('@layer tkc {'));
    expect(sheet).not.toContain('@layer tkk');
  }
);

it('imports only component variables from the component layer', () => {
  const store = new TokenStore(config);
  store.updateFile(
    'library.css',
    `@layer tkc {
    .card { color: inherit; --color: initial; --padding: calc(2 * var(--grid, 1)); }
    .other { height: var(--height, inherit); }
  }`
  );
  expect(store.getTokens().composeBlocks).toEqual({
    '.card': { '--color': 'initial', '--padding': 'calc(2 * var(--grid, 1))' },
  });
});

it('distinguishes utility classes from selector text and nested fallbacks', () => {
  const store = new TokenStore(config);
  const color = propertyClass('--color');
  const gap = propertyClass('--gap');
  store.updateFile(
    'library.css',
    `@layer tk { @layer l0 {
    .card[data-label=".${color}"] { color: var(--color, revert-layer); }
    .${color}-extra { color: var(--color, revert-layer); }
    .${color} { color: var(--color, var(--other, revert-layer)); }
    :is(.${gap}, .card):where(:hover) { gap: var(--gap, revert-layer); }
  } }`
  );
  expect(store.getTokens().publishedUtilities).toEqual(['--gap']);
});

it.each([true, false])('recovers published custom property utilities (minify=%s)', (minify) => {
  const custom = {
    ...config,
    system: { ...config.system, customProperties: { tone: ['color'] } },
  } satisfies Config;
  const source = new TokenStore(custom);
  source.updateFile('lib.ts', "css({ '--tone': 'blue' })");
  const sheet = generate({ tokens: source.getTokens(), config: custom, output: 'lib.css', minify });
  const app = new TokenStore(custom);
  app.updateFile('lib.css', sheet);
  expect(app.getTokens().publishedUtilities).toEqual(['--tone']);
});

it('keeps distinct defaults under distinct classes while sharing one declaration', () => {
  const sheet = compile(
    "css.compose({ '--color': 'red' }); css.compose({ '--color': 'blue' }); css({ '--color': fg })"
  );
  const red = generateClassName({ '--color': 'red' });
  const blue = generateClassName({ '--color': 'blue' });
  expect(sheet).toContain(`.${propertyClass('--color')},.${red},.${blue} { color:`);
  expect(sheet).toContain(`.${red} { --color: red; }`);
  expect(sheet).toContain(`.${blue} { --color: blue; }`);
  expect(sheet.match(/color: var\(--color/g)).toHaveLength(1);
});

it.each([true, false])(
  'rebuilds published utility classes, variants and keyword variables (minify=%s)',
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
    const variant = '.' + propertyClass('--padding');
    const utility = '.' + propertyClass('--md_display');
    expect(sheet).toContain(variant + ' { padding:');
    expect(sheet).toContain(utility + ' { display:');
    expect(sheet).toContain(`.${propertyClass('--font-size')} { font-size:`);
    expect(sheet).toContain(':where(:not(:disabled):hover)');
    expect(sheet).toContain('--height: inherit;');
    expect(app.getTokens().composeBlocks).toEqual(source.getTokens().composeBlocks);
    expect(sheet).toContain('--display: block;');
  }
);

it('orders published shorthands and app longhands in separate layers of the app sheet', () => {
  const library = new TokenStore(config);
  library.updateFile('library.ts', "css.compose({ '--padding': '12px' })");
  const published = generate({
    config,
    tokens: library.getTokens(),
    output: 'library.css',
    minify: true,
  });
  const app = new TokenStore(config);
  app.updateFile('library.css', published);
  app.updateFile('app.ts', "css({ '--padding-top': 'initial' })");

  const sheet = createSheet({ config, tokens: app.getTokens() });
  const layers = sheet.split(/@layer l\d+ \{/);
  expect(layers[1]).toContain('padding: var(--padding, revert-layer)');
  expect(layers[2]).toContain('padding-top: var(--padding-top, revert-layer)');
  expect(sheet).toContain('--padding: 12px;');
});

it('recovers utilities from a stylesheet without a component layer', () => {
  const store = new TokenStore(config);
  const published = compile("css({'--padding':'5px'})");
  store.updateFile('lib.css', published);
  store.updateFile('another.css', published);
  const tokens = store.getTokens();
  expect(tokens.publishedUtilities).toEqual(['--padding']);
  expect(createSheet({ tokens, config })).toContain(`.${propertyClass('--padding')} { padding:`);
});

it('keeps a published property distinct from an app alias with the same name', () => {
  const app = {
    ...config,
    system: { ...config.system, aliases: { height: ['block-size'] } },
  } satisfies Config;
  const store = new TokenStore(app);
  store.updateFile('lib.css', compile("css({'--height':'5px'})"));
  store.updateFile('app.tsx', "css({'--height':'10px'})");
  const sheet = createSheet({ tokens: store.getTokens(), config: app });
  expect(sheet).toContain(`.${propertyClass('--height')} { height: var(--height, revert-layer)`);
  expect(sheet).toContain(
    `.${propertyClass('--block-size')} { block-size: var(--block-size, revert-layer)`
  );
});

it('keeps first-seen property order when multiple files use the same conditions', () => {
  const app = {
    ...config,
    system: {
      ...config.system,
      queries: { md: '@media (min-width: 30rem)', lg: '@media (min-width: 45rem)' },
    },
  };
  const store = new TokenStore(app);
  store.updateFile('a.ts', "css({ '--lg_color': 'red', '--md_color': 'green' })");
  const first = createSheet({ tokens: store.getTokens(), config: app });
  store.updateFile('b.ts', "css({ '--md_color': 'red', '--lg_color': 'green' })");
  expect(store.getTokens().properties).toEqual(['--lg_color', '--md_color']);
  expect(createSheet({ tokens: store.getTokens(), config: app })).toBe(first);
});

it('extracts configured compose names alongside css.compose and matches the whole name', () => {
  const store = new TokenStore({
    ...config,
    composeFunctions: ['tokenami\\.compose', 'ui\\.button[A-Z]\\w*', 'styled'],
  });
  store.updateFile(
    'component.tsx',
    `
    css.compose({ '--display': 'grid' })
    tokenami.compose({ '--color': 'red' })
    ui.buttonPrimary({ '--padding': 2 } satisfies Styles)
    styled({ '--opacity': 1 })
    other.styled({ '--left': 1 })
    tokenamiXcompose({ '--top': 2 })
    styledExtra({ '--right': 3 })
  `
  );
  const { composeBlocks, utilities } = store.getTokens();
  expect(Object.values(composeBlocks)).toEqual([
    { '--display': 'grid' },
    { '--color': 'red' },
    { '--padding': 2 },
    { '--opacity': 1 },
  ]);
  expect(utilities).toEqual(expect.arrayContaining(['--left', '--top', '--right']));
});

it('picks up standalone aliases after config changes in scripts and template bindings', () => {
  const store = new TokenStore(config);
  const code = "styled({ '--color': 'red' })";
  store.updateFile('button.ts', code);
  expect(store.getTokens().composeBlocks).toEqual({});
  store.updateConfig({ ...config, composeFunctions: ['styled'] });
  store.updateFile('button.ts', code);
  store.updateFile(
    'App.vue',
    `<template><div :class="styled({ '--margin': 2 })()[0]" /></template>`
  );
  expect(Object.values(store.getTokens().composeBlocks)).toEqual([
    { '--color': 'red' },
    { '--margin': 2 },
  ]);
  expect(store.getTokens().utilities).toEqual([]);
});

it('identifies invalid compose function patterns in the config', () => {
  expect(
    () =>
      new TokenStore({
        ...config,
        composeFunctions: ['styled', '['],
      })
  ).toThrow('Invalid composeFunctions[1]');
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
  expect(store.getTokens().properties).toEqual(
    expect.arrayContaining(['--pad', '--display', '--color', '--margin'])
  );
  expect(Object.keys(store.getTokens().composeBlocks)).toEqual([
    '.' + generateClassName({ '--height': 'auto' }),
  ]);
});

it('preserves script literals and reads encoded Vue bindings, even with a malformed end tag', () => {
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
      <!-- <span :class="css.compose({ '--right': 1 })()[0]" /> -->
      <button :class="css.compose({ &quot;--margin&quot;: 3 })()[0]" />
    </template>
  `
  );
  const tokens = store.getTokens();
  expect(tokens.utilities).not.toContain('--margin');
  expect(Object.keys(tokens.composeBlocks)).toEqual([
    '.' + generateClassName({ '--display': 'flex' }),
    '.' + generateClassName({ '--margin': 3 }),
  ]);
});

it('ignores component calls inside an unterminated markup comment', () => {
  const store = new TokenStore(config);
  store.updateFile(
    'App.vue',
    '<template>' + '<!--'.repeat(500) + `<div v-bind="css.compose({ '--gap': 2 })" />`
  );
  expect(store.getTokens().composeBlocks).toEqual({});
});

it.each([
  [
    'Card.svelte',
    '<script lang="ts">const card = css.compose({ "--display": "flex" })</script>{#if show}<div {...css({ "--gap": n, "--color": tone })} />{/if}',
  ],
  [
    'Card.astro',
    '---\nconst card = css.compose({ "--display": "flex" })\n---\n<div {...css({ "--gap": n, "--color": tone })} />',
  ],
  [
    'Card.html',
    '<script>const card = css.compose({ "--display": "flex" })</script><div bind="css({ &quot;--gap&quot;: n, &quot;--color&quot;: tone })"></div>',
  ],
  [
    'Card.tsx',
    'const card = css.compose({ "--display": "flex" }); const el = <div {...css({ "--gap": n, "--color": tone })} />',
  ],
])('extracts the same styles from %s', (file, source) => {
  const store = new TokenStore(config);
  store.updateFile(file, source);
  const tokens = store.getTokens();
  expect(tokens.utilities).toEqual(expect.arrayContaining(['--gap', '--color']));
  expect(tokens.utilities).not.toContain('--display');
  expect(Object.keys(tokens.composeBlocks)).toEqual([
    '.' + generateClassName({ '--display': 'flex' }),
  ]);
});

it('extracts only component calls from frontmatter, skipping comments and stylesheet text', () => {
  const store = new TokenStore(config);
  store.updateFile(
    'card.custom',
    `---
const example = "css.compose({ '--left': 1 })";
const id = <T>(x: T) => x;
const card = css.compose({ '--display': 'grid' });
---
<!-- <script>css.compose({ '--top': 2 })</script> -->
<style>div::before { content: "css.compose({ '--right': 3 })" }</style>
<div {...css({ '--gap': id(2) })} />`
  );
  const tokens = store.getTokens();
  expect(tokens.properties).toContain('--gap');
  expect(Object.keys(tokens.composeBlocks)).toEqual([
    '.' + generateClassName({ '--display': 'grid' }),
  ]);
});

it('keeps markup regions separate and recognises encoded quotes in bindings', () => {
  const store = new TokenStore(config);
  store.updateFile(
    'card.custom',
    `<section>
    <div {...css({ '--top': 1 })} />
    <!-- <span bind="css.compose({ '--right': 4 })"></span> -->
    <span bind="css.compose({ &#x27;--gap&#x27;: 2 })"></span>
    <div {...css({ '--left': 3 })} />
  </section>`
  );
  const tokens = store.getTokens();
  expect(tokens.composeBlocks).toEqual({
    ['.' + generateClassName({ '--gap': 2 })]: { '--gap': 2 },
  });
  expect(tokens.utilities).toEqual(expect.arrayContaining(['--top', '--left']));
  expect(tokens.utilities).not.toContain('--gap');
});

it('keeps comparisons in brace expressions and angle brackets in script attributes', () => {
  const store = new TokenStore(config);
  store.updateFile(
    'card.custom',
    `<script lang="ts" generic="T extends Array<string>">
      const card = css.compose({ '--display': 'flex' })
    </script>
    <div title="card" {...css({ '--color': theme === "dark" ? "white" : "black", '--gap': 2 })} />`
  );
  const tokens = store.getTokens();
  expect(tokens.properties).toEqual(expect.arrayContaining(['--color', '--gap']));
  expect(Object.keys(tokens.composeBlocks)).toEqual([
    '.' + generateClassName({ '--display': 'flex' }),
  ]);
});

it('disambiguates encoded arbitrary selectors even when their full hashes collide', () => {
  const id = propertyClass('--{&.c15dk}_padding');
  expect(id.length).toBeGreaterThan(5);
  expect(id).toBe(propertyClass('--{&.cz8r}_padding'));
  const sheet = compile("css({ '--{&.c15dk}_padding': 1, '--{&.cz8r}_padding': 2 })");
  expect(sheet).not.toContain('[style*=');
  expect(sheet).toContain(`.${id} { `);
  expect(sheet.match(/_padding: initial;/g)).toHaveLength(2);
});

it('omits utility selectors for repeated extracted keys until an inline style uses one', () => {
  const components = "css.compose({ '--display': 'grid' }); css.compose({ '--display': 'flex' })";
  const id = '.' + propertyClass('--display');
  expect(compile(components)).not.toContain(id);
  expect(compile(components + "; css({ '--display': display })")).toContain(id);
});

it('assigns unique t-prefixed four-character IDs to every supported property', () => {
  const ids = [...supportedProperties].map((name) => propertyClass('--' + name));
  expect(new Set(ids).size).toBe(supportedProperties.size);
  expect(ids.every((id) => /^t[a-z0-9]{3}$/.test(id))).toBe(true);
});

it('never replays a parent font size on unrelated inline styles', () => {
  const sheet = compile(
    "css({ '--font-size': '0.5em', '--md_font-size': '30px' }); css({ '--display': 'block' })"
  );
  expect(sheet).not.toContain('[style]');
  expect(sheet).toContain(`.${propertyClass('--md_font-size')} { font-size:`);
});

it('shares identical composed declarations across classes and preserves published defaults', () => {
  const first = { '--display': 'flex', '--color': 'inherit' };
  const second = { '--display': 'flex', '--color': 'red' };
  const sheet = compile(
    `css.compose(${JSON.stringify(first)}); css.compose(${JSON.stringify(second)})`
  );
  const a = '.' + generateClassName(first);
  const b = '.' + generateClassName(second);
  expect(sheet).toContain(`${a},${b} { --display: flex; }`);
  expect(sheet.match(/--display: flex;/g)).toHaveLength(1);
  const store = new TokenStore(config);
  store.updateFile('library.css', sheet);
  expect(store.getTokens().composeBlocks).toEqual({ [a]: first, [b]: second });
});

it('uses a separate rollback rule only for composed logical shorthands', () => {
  const sheet = compile(`
    css({ '--padding-inline': '4px' })
    css.compose({ '--md_padding-block': '4px', '--md_padding-block-start': '8px' })
  `);
  expect(sheet).not.toContain(':where(:not(.tkx-');
  expect(sheet).not.toContain('padding-inline: revert-layer;');
  expect(sheet).toContain(`.${resetClass('--md_padding-block')} { padding-block: revert-layer; }`);
});

it('hashes the full condition and property independently of configuration', () => {
  const first = propertyClass('--state1_color');
  const second = propertyClass('--state84_color');
  expect(first).not.toBe(second);
  expect(first).toMatch(/^t[a-z0-9]{4}$/);
  expect(second).toMatch(/^t[a-z0-9]{4}$/);
});

it('hashes the encoded CSS name for arbitrary conditions', () => {
  for (const key of ['--{&:hover}_color', '--{&:hover}_background-color'] as const) {
    expect(propertyClass(key)).toBe('t' + hash(parseProperty(key)));
    expect(propertyClass(key)).toMatch(/^t[a-z0-9]{5,7}$/);
  }
  // This key has a four-digit hash, which would otherwise overlap named variants.
  expect(propertyClass('--{&.a231}_padding')).toBe('t0ofor');
});

it.each([true, false])('disambiguates only colliding inline keys (minify=%s)', (minify) => {
  const custom = {
    ...config,
    system: { ...config.system, selectors: { state2279: '&:hover', state2604: '&:focus' } },
  };
  const store = new TokenStore(custom);
  const a = '--state2279_color';
  const b = '--state2604_background-color';
  const id = propertyClass(a);
  expect(id).toBe(propertyClass(b));
  store.updateFile('app.tsx', `css({ '${a}': 'red', '--display': 'flex' })`);
  expect(createSheet({ tokens: store.getTokens(), config: custom })).not.toContain('[style*=');
  store.updateFile('second.tsx', `css({ '${b}': 'blue' })`);
  const published = generate({
    tokens: store.getTokens(),
    config: custom,
    output: 'lib.css',
    minify,
  });
  const app = new TokenStore(custom);
  app.updateFile('lib.css', published);
  const sheet = createSheet({ tokens: app.getTokens(), config: custom });
  expect(sheet).not.toContain('[style*=');
  for (const key of [a, b]) expect(sheet).toContain(`${key}: initial;`);
  expect(sheet).not.toContain('--display: initial;');
  expect(sheet).toContain(`.${propertyClass('--display')} { display:`);
  store.removeFile('second.tsx');
  expect(createSheet({ tokens: store.getTokens(), config: custom })).not.toContain(
    `${a}: initial;`
  );
});

it.each([
  ['& > span', true],
  ['&:is(:hover, :focus) span', true],
  ['&:focus, & > span', true],
  ['&:has(> span)', false],
  ['.group > &::before', false],
  ['&[data-size="a b"]', false],
] as const)('isolates the colliding key for %s', (selector, descendant) => {
  const custom = {
    ...config,
    system: { ...config.system, selectors: { state2279: selector, state2604: '&:focus' } },
  };
  const store = new TokenStore(custom);
  const a = '--state2279_color';
  const b = '--state2604_background-color';
  const id = propertyClass(a);
  expect(propertyClass(b)).toBe(id);
  store.updateFile('app.tsx', `css({ '${a}': 'red', '${b}': 'blue' })`);
  const tokens = store.getTokens();
  const published = generate({ config: custom, tokens, output: 'lib.css', minify: true });
  const app = new TokenStore(custom);
  app.updateFile('lib.css', published);
  for (const source of [tokens, app.getTokens()]) {
    const sheet = createSheet({ tokens: source, config: custom });
    expect(sheet.includes(`.${id}:where([style*="${a}:"])`)).toBe(descendant);
    expect(sheet.includes(`${a}: initial;`)).toBe(!descendant);
    expect(sheet).toContain(`${b}: initial;`);
    expect(sheet).not.toContain(`[style*="${b}:"]`);
  }
});

it('matches encoded names for colliding arbitrary child selectors', () => {
  const a = '--{&>span.c2sfi}_color';
  const b = '--{&>span.c3kh}_color';
  const id = propertyClass(a);
  expect(propertyClass(b)).toBe(id);
  const sheet = compile(`css({ '${a}': 'red', '${b}': 'blue' })`);
  for (const key of [a, b]) {
    const encoded = JSON.stringify(parseProperty(key) + ':');
    expect(sheet).toContain(`.${id}:where([style*=${encoded}])`);
  }
});

it('keeps condition hashes separate from base IDs and other conditions', () => {
  const ids = [
    '--padding-block',
    '--sm_rtl_padding-block',
    '--line-height',
    '--md_dark_font',
    '--focus_font-family',
    '--xl_object-fit',
    '--color',
    '--xl_checked_line-height',
  ].map((key) => propertyClass(key));
  expect(new Set(ids).size).toBe(ids.length);
  expect(ids[0]).toHaveLength(4);
  expect(ids[1]!.length).toBeGreaterThan(4);
});

it.each([
  '--{&:hover}_color',
  '--md_{&_em}_color',
  '--2xl-wide_{.parent_&}_color',
  '--{@media_(hover:hover)}_color',
  '--{&[data-label="a;b"]:hover}_color',
  '--{&.foo\\:bar}_color',
  '--{&[data-id="a-b"]:has(>span.🌸)}_color',
] as const)('round-trips %s through a CSS-safe identifier', (key) => {
  const encoded = parseProperty(key);
  expect(encoded).toMatch(/^--[a-zA-Z0-9_-]+$/);
  expect(parseProperty(encoded)).toBe(encoded);
  expect(stringifyProperty(encoded)).toBe(key);
  expect(propertyClass(encoded)).toBe(propertyClass(key));
  expect(resetClass(encoded)).toBe(resetClass(key));
});

it.each([
  ['--{&.foo\\:bar}_color', '.foo\\:bar'],
  ['--{&[data-label="a;b"]:hover}_color', '[data-label="a;b"]:hover'],
] as const)('keeps %s intact from JS source to the generated sheet', (key, selector) => {
  const encoded = parseProperty(key);
  const source = new TokenStore(config);
  source.updateFile('a.tsx', 'css(' + JSON.stringify({ [key]: 'red' }) + ')');
  const tokens = source.getTokens();
  expect(tokens.utilities).toEqual([key]);
  expect(encoded).toMatch(/^--[\w-]+$/);
  expect(stringifyProperty(encoded)).toBe(key);
  const sheet = createSheet({ tokens, config });
  expect(sheet).toContain('.' + propertyClass(encoded));
  expect(sheet).toContain('var(' + encoded + ',');
  expect(sheet).toContain(selector);
});

it.each([
  '{&:hover}',
  '{&:hover}color',
  'md{&:hover}_color',
  '_{&:hover}_color',
  'md_hover_{&:hover}_color',
])('keeps the original segments for incomplete or malformed %s', (name) => {
  expect(splitPropertyName(name)).toEqual(name.split('_'));
});

it.each([
  'color',
  'hover_color',
  'md_hover_color',
  '{&_span[data-label="a_b"]}_color',
  'md_{&:hover}_custom_alias',
  'md_{&:hover}_',
  'md_{&_span',
  'md__a-0026-003ahover_color',
])('uses the same alias for %s in the runtime and compiler', (name) => {
  const [scope, alias] = splitPropertyAlias(`--${name}`);
  expect(alias).toBe(splitPropertyName(name).pop());
  expect(scope + alias).toBe(parseProperty(`--${name}`));
});

it('preserves underscores inside arbitrary selectors', () => {
  const selector = '{&_span[data-label="a_b"]}';
  expect(splitPropertyName(selector + '_color')).toEqual([selector, 'color']);
  expect(splitPropertyName('md_' + selector + '_')).toEqual(['md', selector, '']);
  expect(splitPropertyName('md_{&:hover')).toEqual(['md', '{&:hover']);
  expect(splitPropertyName('md_hover_color')).toEqual(['md', 'hover', 'color']);
});

it.each([
  '---my__app_x',
  '---my__a-0026_color',
  '--md_a-0026_color',
  '--md__app_x',
  '--_apple_color',
  '--foo_bar__a-0026_color',
  '--_a-0026-zzzz_color',
])('leaves %s intact when scanning source', (key) => {
  const source = new TokenStore(config);
  source.updateFile('app.tsx', `css({ '${key}': 'red' })`);
  expect(source.getTokens().properties).toContain(key);
  expect(stringifyProperty(key)).toBe(key);
});

it.each([true, false])('reimports encoded arbitrary conditions (minify=%s)', (minify) => {
  const source = new TokenStore(config);
  source.updateFile('lib.tsx', "css({'--{&:hover}_background-color':'red'})");
  const key = '--{&[data-label="a;b"]:hover}_color';
  source.updateFile('label.tsx', `css({ '${key}': 'red' })`);
  const defaults = { '--md_{&_em[data-label="x"]}_color': 'blue' };
  source.updateFile('card.tsx', 'css.compose(' + JSON.stringify(defaults) + ')');
  const sheet = generate({ tokens: source.getTokens(), config, output: 'lib.css', minify });
  const app = new TokenStore(config);
  app.updateFile('lib.css', sheet);
  const tokens = app.getTokens();
  expect(tokens.composeBlocks).toEqual({ ['.' + generateClassName(defaults)]: defaults });
  const rebuilt = createSheet({ tokens, config });
  expect(rebuilt).toContain(':where(:hover)');
  expect(rebuilt).toContain('[data-label="a;b"]:hover');
  expect(rebuilt).toContain(parseProperty(key));
});

it('extracts raw custom variables independently of grid values and aliases', () => {
  const sheet = compile("css.compose({ '---scale': 2, '---icon_pad': -1, '--padding': 4 })");
  expect(sheet).toContain('---scale: 2;');
  expect(sheet).toContain('---icon_pad: -1;');
  expect(sheet).not.toContain('---scale__calc');
  expect(sheet).toContain('--padding: calc(4 * var(--padding__calc, 1));');
});

it('extracts and reimports a component containing only custom variables', () => {
  const sheet = compile("css.compose({ '---size': `1rem` })");
  const name = generateClassName({ '---size': '1rem' });
  expect(sheet).toContain(`.${name} { ---size: 1rem; }`);
  const app = new TokenStore(config);
  app.updateFile('library.css', sheet);
  expect(app.getTokens().composeBlocks).toEqual({ ['.' + name]: { '---size': '1rem' } });
});

it('applies viewport, container and motion queries with optional selectors', () => {
  const queries = {
    md: '@media (width >= 40rem)',
    card: '@container (width > 20rem)',
    motion: '@media (prefers-reduced-motion: no-preference)',
  };
  const input = { ...config, system: { ...config.system, queries } };
  const store = new TokenStore(input);
  store.updateFile(
    'component.tsx',
    `css({
    '--md_padding': 2,
    '--card_hover_color': 'red',
    '--motion_hover_transform': 'scale(1.05)',
  })`
  );
  const sheet = createSheet({ tokens: store.getTokens(), config: input });
  for (const rule of Object.values(queries)) expect(sheet).toContain(rule);
  expect(sheet).toContain(':hover');
  expect(sheet).toContain('--motion_hover_transform');
});

it('resolves shared names as queries first and selectors second', () => {
  const motion = '@media (prefers-reduced-motion: no-preference)';
  const md = '@media (min-width: 48rem)';
  const input = {
    ...config,
    system: {
      ...config.system,
      queries: { md, 'motion-safe': motion },
      selectors: { ...config.system.selectors, 'motion-safe': [motion, '&'] },
    },
  };
  const store = new TokenStore(input);
  store.updateFile(
    'component.tsx',
    `css({
    '--motion-safe_animation': 'none',
    '--motion-safe_hover_animation': 'none',
    '--md_motion-safe_animation': 'none',
    '--md_motion-safe_hover_animation': 'none',
  })`
  );
  const sheet = createSheet({ tokens: store.getTokens(), config: input });
  expect(sheet).toContain('var(--motion-safe_animation,');
  expect(sheet).toContain(':hover) { animation: var(--motion-safe_hover_animation,');
  expect(sheet).toContain(`${md} { ${motion} {`);
  expect(sheet).toContain('var(--md_motion-safe_animation,');
  expect(sheet).not.toContain('--md_motion-safe_hover_animation');
});

it.each(['', 'hover_'])('orders competing queries by config for %sanimation', (selector) => {
  const md = '@media (min-width: 48rem)';
  const reduce = '@media (prefers-reduced-motion: reduce)';
  const selectors = { ...config.system.selectors, 'motion-reduce': [reduce, '&'] };
  const orders = [
    { md, 'motion-reduce': reduce },
    { 'motion-reduce': reduce, md },
  ];

  for (const queries of orders) {
    const input = { ...config, system: { ...config.system, queries, selectors } };
    const keys = Object.keys(queries).map((name) => `--${name}_${selector}animation`);
    for (const source of [keys, [...keys].reverse()]) {
      const store = new TokenStore(input);
      const styles = source.map((key) => `'${key}': 'none'`).join(', ');
      store.updateFile('component.tsx', `css({ ${styles} })`);
      const sheet = createSheet({ tokens: store.getTokens(), config: input });
      const first = sheet.indexOf(`var(${keys[0]},`);
      expect(first).toBeGreaterThan(-1);
      expect(sheet.indexOf(`var(${keys[1]},`)).toBeGreaterThan(first);
    }
  }
});

it('uses selector order for shared names in second position', () => {
  const dark = '@media (prefers-color-scheme: dark)';
  const print = '@media print';
  const input = {
    ...config,
    system: {
      ...config.system,
      queries: { ...config.system.queries, dark, print },
      selectors: { print: [print, '&'], dark: [dark, '&'] },
    },
  };
  const store = new TokenStore(input);
  store.updateFile('app.ts', "css({ '--md_dark_color': 'red', '--md_print_color': 'blue' })");
  const sheet = createSheet({ tokens: store.getTokens(), config: input });
  const first = sheet.indexOf('var(--md_print_color,');
  expect(first).toBeGreaterThan(-1);
  expect(sheet.indexOf('var(--md_dark_color,')).toBeGreaterThan(first);
});

it('extracts separate component rules for numeric and literal line heights', () => {
  const sheet = compile(
    "css.compose({ '--line-height': 2 }); css.compose({ '--line-height': '2' })"
  );
  const numeric = generateClassName({ '--line-height': 2 });
  const literal = generateClassName({ '--line-height': '2' });
  expect(sheet).toContain(`.${numeric} { --line-height: calc(2 * var(--line-height__calc, 1)); }`);
  expect(sheet).toContain(`.${literal} { --line-height: 2; }`);
});
