import { afterEach, expect, it, vi } from 'vitest';
import type { Aliases } from '@tokenami/config';
import { createCss, css } from './css';

afterEach(() => {
  vi.unstubAllEnvs();
  createCss({ aliases: undefined }, { escapeSpecialChars: true });
});

it('uses the final app map across copies, including the default export and previously parsed keys', async () => {
  const dsConfig = { aliases: { pad: ['padding'], tone: ['color'] } } satisfies {
    aliases: Aliases;
  };
  const library = createCss(dsConfig);
  const input = { '--pad': 2, '--tone': 'red' } as any;
  const first = library(input).style;
  expect(first).toEqual({ '--padding': 'calc(2 * var(--padding__calc, 1))', '--color': 'red' });
  expect(css(input).style).toEqual(first);
  vi.resetModules();
  const app = await vi.importActual<typeof import('./css')>('./css');
  expect(app.createCss).not.toBe(createCss);
  expect(library(input).style).toBe(first);
  const appCss = app.createCss({
    ...dsConfig,
    aliases: { ...dsConfig.aliases, pad: ['padding-left', 'padding-right'] },
  });
  const expected = {
    '--padding-left': 'calc(2 * var(--padding-left__calc, 1))',
    '--padding-right': 'calc(2 * var(--padding-right__calc, 1))',
    '--color': 'red',
  };
  expect(library(input).style).toEqual(expected);
  expect(css(input).style).toEqual(expected);
  expect(appCss(input).style).toEqual(expected);
  expect(library({ '--pad': 5 } as any).style).toHaveProperty(
    '--padding-left',
    'calc(5 * var(--padding-left__calc, 1))'
  );
  app.createCss({ aliases: undefined });
  expect(library(input).style).toEqual({
    '--pad': 'calc(2 * var(--pad__calc, 1))',
    '--tone': 'red',
  });
});

it.each(['app first', 'library first'])(
  'keeps the composed aliases across copies (%s)',
  async (order) => {
    vi.resetModules();
    const library = await vi.importActual<typeof import('./css')>('./css');
    const appConfig = {
      aliases: { px: ['padding-left', 'padding-right'], ink: ['color'] },
    } satisfies { aliases: Aliases };
    const libraryConfig = { aliases: { px: ['padding-left'] } } satisfies {
      aliases: Aliases;
    };
    const input = { '--px': '4px', '--ink': 'red' } as {};
    const first = order === 'app first' ? createCss(appConfig) : library.createCss(libraryConfig);
    const warm = first(input);
    const second = order === 'app first' ? library.createCss(libraryConfig) : createCss(appConfig);
    const expected = { '--padding-left': '4px', '--padding-right': '4px', '--color': 'red' };
    expect(first(input).style).toEqual(expected);
    expect(second(input).style).toEqual(expected);
    if (order === 'app first') expect(first(input)).toBe(warm);
    expect(library.createCss({ aliases: {} })(input).style).toEqual(expected);
  }
);

it('keeps app-only aliases when a library lists targets in a different order', () => {
  const app = createCss({ aliases: { px: ['padding-left', 'padding-right'], ink: ['color'] } });
  createCss({ aliases: { px: ['padding-right', 'padding-left'] } });
  expect(app({ '--ink': 'red' } as {}).style).toEqual({ '--color': 'red' });
});

const incompatibleAliases: Aliases[] = [
  { tone: ['color'] },
  { px: ['padding-left'], tone: ['color'] },
  { px: ['padding-left'], tone: ['color'], py: ['padding-top'] },
];
it.each(incompatibleAliases)(
  'rejects incompatible alias names in development without replacing the active map (%j)',
  (aliases) => {
    vi.stubEnv('NODE_ENV', 'development');
    const app = createCss({ aliases: { px: ['padding-left'], ink: ['color'] } });
    expect(() => createCss({ aliases })).toThrow(/Incompatible aliases.*tone/);
    expect(app({ '--ink': 'red' } as {}).style).toEqual({ '--color': 'red' });
  }
);

it('keeps last-call behaviour for incompatible aliases in production', () => {
  vi.stubEnv('NODE_ENV', 'production');
  const app = createCss({ aliases: { px: ['padding-left'], ink: ['color'] } });
  createCss({ aliases: { tone: ['color'] } });
  expect(app({ '--tone': 'red' } as {}).style).toEqual({ '--color': 'red' });
});

it('updates warm variant, include, shorthand and override results, including retained functions', () => {
  const ds = createCss({
    aliases: { space: ['padding-left'], tone: ['color'], edge: ['margin-left'] },
  });
  const inner = ds.compose({
    '--space': 1,
    variants: { active: { true: { '--tone': 'blue' } } },
  } as any);
  const outer = ds.compose({ includes: [inner], variants: { active: { true: {} } } });
  const selected = { active: true };
  const sx = (style?: {}) => outer(selected, { style })[1];
  const override = { '--edge': 2 } as any;
  expect(sx()).toEqual({ '--color': 'blue' });
  expect(sx(override)).toHaveProperty('--margin-left');
  expect(sx({ '--padding': 3 })).toHaveProperty('--padding-left', 'initial');
  createCss({
    aliases: { space: ['margin-right'], tone: ['background-color'], edge: ['padding-right'] },
  });
  expect(sx()).toEqual({ '--background-color': 'blue' });
  expect(sx(override)).toEqual({
    '--background-color': 'blue',
    '--padding-right': 'calc(2 * var(--padding-right__calc, 1))',
  });
  expect(sx({ '--padding': 3 })).not.toHaveProperty('--padding-left');
  expect(sx({ '--margin': 3 })).toHaveProperty('--margin-right', 'initial');
  expect(outer(selected, { style: override })[1]).toBe(sx(override));
});

it('preserves shared aliases when configuring utility options with null', () => {
  createCss({ aliases: { pad: ['padding'] } });
  const css = createCss(null, { classProp: 'class' });
  const result = css({ '--pad': '1rem' } as any);
  expect(result.style).toEqual({ '--padding': '1rem' });
  expect(result.class).toBeTruthy();
});

it('updates escaping even when the same alias map and already rendered selectors are reused', () => {
  const config = { aliases: { ink: ['color'] } } satisfies { aliases: Aliases };
  const ds = createCss(config, { escapeSpecialChars: true });
  const input = { '--{&:hover}_ink': 'red' } as any;
  const component = ds.compose({ variants: { active: { true: input } } } as any);
  const sx = () => component({ active: true })[1];
  const escaped = { '--\\{\\&\\;hover\\}_color': 'red' };
  const unescaped = { '--{&;hover}_color': 'red' };
  expect(ds(input).style).toEqual(escaped);
  expect(sx()).toEqual(escaped);
  createCss({}, { escapeSpecialChars: false });
  expect(sx()).toEqual(unescaped);
  const result = ds(input).style;
  expect(result).toEqual(unescaped);
  createCss(config, { escapeSpecialChars: false });
  expect(ds(input).style).toBe(result);
  createCss({}, { escapeSpecialChars: true });
  expect(ds(input).style).toEqual(escaped);
  expect(sx()).toEqual(escaped);
});

it('retires both generations and leaves outputs already handed to the caller alone', () => {
  const ds = createCss({ aliases: { n: ['width'] } });
  const first = ds({ '--n': 0 } as any).style;
  for (let i = 1; i <= 750; i++) ds({ '--n': i } as any).style;
  createCss({ aliases: { n: ['height'] } });
  expect(ds({ '--n': 0 } as any).style).toEqual({ '--height': 'calc(0 * var(--height__calc, 1))' });
  expect(first).toEqual({ '--width': 'calc(0 * var(--width__calc, 1))' });
});

it('rejects unregistered function includes at definition time in development', () => {
  vi.stubEnv('NODE_ENV', 'development');
  const base = css.compose({ '--display': 'block' });
  const wrapped = () => base();
  expect(() => css.compose({ includes: [wrapped] })).toThrow(
    /direct css\.compose.*compatible @tokenami\/css/
  );
});

it('skips the function include check in production', () => {
  vi.stubEnv('NODE_ENV', 'production');
  const base = css.compose({ '--display': 'block' });
  expect(() => css.compose({ includes: [() => base()] })).not.toThrow();
});

it('resolves utility includes with the app config across copies, even before first use', async () => {
  const ds = createCss({ aliases: { pad: ['padding'] } });
  const source = { '--pad': '4px' };
  const utility = ds(source as {}, { '--display': 'block' } as {});
  const warm = ds.compose({ includes: [utility] });
  const nested = ds.compose({ includes: [ds(utility.style, { '--gap': '1px' } as {})] });
  const cold = ds.compose({ includes: [utility] });
  const before = warm();
  source['--pad'] = '9px';
  vi.resetModules();
  const app = await vi.importActual<typeof import('./css')>('./css');
  const css = app.createCss({ aliases: { pad: ['margin'] } });
  const expected = css({ '--pad': '4px' } as {}, { '--display': 'block' } as {});
  const expectedNested = css(expected.style, { '--gap': '1px' } as {});
  expect(warm()).toEqual([expected.className, expected.style]);
  expect(cold()).toEqual(warm());
  expect(nested()).toEqual([expectedNested.className, expectedNested.style]);
  expect(app.css.compose({ includes: [warm] })()).toEqual(warm());
  expect(before[1]).toHaveProperty('--padding', '4px');
  expect(utility.style).toHaveProperty('--padding', '4px');
});

it('does not retain a mutable selection when rebuilding nested includes', () => {
  const ds = createCss({});
  const inner = ds.compose({
    variants: { size: { sm: { '--width': '5px' }, lg: { '--width': '10px' } } },
  });
  const outer = ds.compose({ includes: [inner], variants: { size: { sm: {}, lg: {} } } });
  const selection: { size: 'sm' | 'lg' } = { size: 'sm' };
  expect(outer(selection)[1]).toEqual({ '--width': '5px' });
  selection.size = 'lg';
  expect(outer(selection)[1]).toEqual({ '--width': '10px' });
  createCss({ aliases: {} });
  expect(outer({ size: 'sm' })[1]).toEqual({ '--width': '5px' });
});
