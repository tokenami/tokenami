import { afterEach, expect, it, vi } from 'vitest';
import type { Aliases } from '@tokenami/config';
import { createCss, css } from './css';

afterEach(() => {
  createCss({ aliases: undefined }, { escapeSpecialChars: true });
});

it('uses the final app map across copies, including the default export and previously parsed keys', async () => {
  const dsConfig = { aliases: { pad: ['padding'], tone: ['color'] } } satisfies {
    aliases: Aliases;
  };
  const library = createCss(dsConfig);
  const input = { '--pad': 2, '--tone': 'red' } as any;
  const first = library.style(input);
  expect(first).toEqual({ '--padding': 'calc(2 * var(--padding__calc, 1))', '--color': 'red' });
  expect(css.style(input)).toEqual(first);
  vi.resetModules();
  const app = await vi.importActual<typeof import('./css')>('./css');
  expect(app.createCss).not.toBe(createCss);
  expect(library.style(input)).toBe(first);
  const appCss = app.createCss({
    ...dsConfig,
    aliases: { ...dsConfig.aliases, pad: ['padding-left', 'padding-right'] },
  });
  const expected = {
    '--padding-left': 'calc(2 * var(--padding-left__calc, 1))',
    '--padding-right': 'calc(2 * var(--padding-right__calc, 1))',
    '--color': 'red',
  };
  expect(library.style(input)).toEqual(expected);
  expect(css.style(input)).toEqual(expected);
  expect(appCss.style(input)).toEqual(expected);
  expect(library.style({ '--pad': 5 } as any)).toHaveProperty(
    '--padding-left',
    'calc(5 * var(--padding-left__calc, 1))'
  );
  app.createCss({ aliases: {} });
  expect(library.style(input)).toEqual({
    '--pad': 'calc(2 * var(--pad__calc, 1))',
    '--tone': 'red',
  });
});

it('updates warm variant, include, shorthand and override results, including retained functions', () => {
  const ds = createCss({
    aliases: { space: ['padding-left'], tone: ['color'], edge: ['margin-left'] },
  });
  const inner = ds.compose({
    '--space': 1,
    variants: { active: { true: { '--tone': 'blue' } } },
  } as any);
  const outer = ds.compose({ includes: [inner] } as any);
  const selected = { active: true };
  const sx = outer.style.bind(null, selected);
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
  expect(outer.style(selected, override)).toBe(sx(override));
});

it('updates escaping even when the same alias map and already rendered selectors are reused', () => {
  const config = { aliases: { ink: ['color'] } } satisfies { aliases: Aliases };
  const ds = createCss(config, { escapeSpecialChars: true });
  const input = { '--{&:hover}_ink': 'red' } as any;
  const component = ds.compose({ variants: { active: { true: input } } } as any);
  const sx = () => component.style({ active: true });
  const escaped = { '--\\{\\&\\;hover\\}_color': 'red' };
  const unescaped = { '--{&;hover}_color': 'red' };
  expect(ds.style(input)).toEqual(escaped);
  expect(sx()).toEqual(escaped);
  createCss({}, { escapeSpecialChars: false });
  expect(sx()).toEqual(unescaped);
  const result = ds.style(input);
  expect(result).toEqual(unescaped);
  createCss(config, { escapeSpecialChars: false });
  expect(ds.style(input)).toBe(result);
  createCss({}, { escapeSpecialChars: true });
  expect(ds.style(input)).toEqual(escaped);
  expect(sx()).toEqual(escaped);
});

it('retires both generations and leaves outputs already handed to the caller alone', () => {
  const ds = createCss({ aliases: { n: ['width'] } });
  const first = ds.style({ '--n': 0 } as any);
  for (let i = 1; i <= 750; i++) ds.style({ '--n': i } as any);
  createCss({ aliases: { n: ['height'] } });
  expect(ds.style({ '--n': 0 } as any)).toEqual({ '--height': 'calc(0 * var(--height__calc, 1))' });
  expect(first).toEqual({ '--width': 'calc(0 * var(--width__calc, 1))' });
});

it('refreshes warm styles when an older package writes the shared escape setting directly', () => {
  const ds = createCss({}, { escapeSpecialChars: true });
  const input = { '--{&:hover}_color': 'red' } as any;
  const component = ds.compose({ variants: { active: { true: input } } } as any);
  const sx = () => component.style({ active: true });
  expect(ds.style(input)).toEqual({ '--\\{\\&\\;hover\\}_color': 'red' });
  expect(sx()).toEqual(ds.style(input));

  // Earlier versions of createCss used Object.assign on the runtime options.
  Object.assign((globalThis as any)[Symbol.for('@tokenami/css')], { escapeSpecialChars: false });
  const expected = { '--{&;hover}_color': 'red' };
  expect(sx()).toEqual(expected);
  expect(ds.style(input)).toEqual(expected);
  expect(createCss({}, { escapeSpecialChars: false }).style(input)).toEqual(expected);
});
