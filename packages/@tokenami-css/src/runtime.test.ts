import { afterEach, expect, it, vi } from 'vitest';
import type { Aliases } from '@tokenami/config';
import { createCss, css } from './css';

afterEach(() => {
  createCss({ aliases: undefined }, { escapeSpecialChars: true });
});

it('applies app aliases to the default utility and existing includes', () => {
  const input = { '--pad': '4px', '--tone': 'red' } as {};
  const before = css(input);
  const library = css.compose({ includes: [before] });
  const aliases = { pad: ['padding'] } satisfies Aliases;
  const app = createCss({ aliases: { ...aliases, tone: ['color'] } });
  const expected = app({ '--padding': '4px', '--color': 'red' } as {});
  expect(css(input)).toEqual(expected);
  expect(library()).toEqual([expected.className, expected.style]);
});

it('isolates aliases between independently loaded apps', async () => {
  const first = createCss({ aliases: { pad: ['padding'] } });
  vi.resetModules();
  const other = await vi.importActual<typeof import('./css')>('./css');
  const second = other.createCss({ aliases: { pad: ['margin'] } });
  const input = { '--pad': '4px' } as {};
  expect(first(input).style).toEqual({ '--padding': '4px' });
  expect(second(input).style).toEqual({ '--margin': '4px' });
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
  const base = css.compose({ '--display': 'block' });
  const wrapped = () => base();
  expect(() => css.compose({ includes: [wrapped] })).toThrow(
    /direct css\.compose.*same @tokenami\/css/
  );
});

it('resolves utility includes with the app config even before first use', () => {
  const ds = createCss({ aliases: { pad: ['padding'] } });
  const source = { '--pad': '4px' };
  const utility = ds(source as {}, { '--display': 'block' } as {});
  const warm = ds.compose({ includes: [utility] });
  const nested = ds.compose({ includes: [ds(utility.style, { '--gap': '1px' } as {})] });
  const cold = ds.compose({ includes: [utility] });
  const before = warm();
  source['--pad'] = '9px';
  createCss({ aliases: { pad: ['margin'] } });
  const expected = css({ '--pad': '4px' } as {}, { '--display': 'block' } as {});
  const expectedNested = css(expected.style, { '--gap': '1px' } as {});
  expect(warm()).toEqual([expected.className, expected.style]);
  expect(cold()).toEqual(warm());
  expect(nested()).toEqual([expectedNested.className, expectedNested.style]);
  expect(css.compose({ includes: [warm] })()).toEqual(warm());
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
