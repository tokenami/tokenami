import { expect, it } from 'vitest';
import { createCss } from './css';

it('can cache a prefix, a longer style and a different branch independently', () => {
  const css = createCss({});
  const base = { '--width': 1 };
  const small = css(base).style;
  const tall = css(base, { '--height': 2 }).style;
  const wide = css({ '--width': 2 }).style;
  expect(css({ '--width': 1 }, { '--height': 2 }).style).toBe(tall);
  // Argument boundaries keep a variant selection apart from its override.
  const combined = css({ '--width': 1, '--height': 2 }).style;
  expect(combined).toEqual(tall);
  expect(combined).not.toBe(tall);
  expect(css(false, base, undefined).style).toBe(small);
  expect(css({ '--width': 2 }).style).toBe(wide);
  expect(css({ '--height': 1 }).style).toEqual({ '--height': 'calc(1 * var(--height__calc, 1))' });
});

it('keeps delimiter text and different value types distinct', () => {
  const css = createCss({});
  css({ '--color': 'red;}--display:block' } as any);
  const split = { '--color': 'red', '--display': 'block' };
  expect(css(split as any).style).toEqual(split);
  css({ '--width': undefined } as any);
  expect(css({ '--width': 'undefined' } as any).style).toEqual({ '--width': 'undefined' });
});

it('replays order after keys are deleted and reinserted on the same input', () => {
  const css = createCss({});
  const input: { '--padding-left'?: number; '--padding': number } = {
    '--padding-left': 1,
    '--padding': 2,
  };
  const first = css(input).style;
  delete input['--padding-left'];
  input['--padding-left'] = 1;
  expect(css(input).style).toEqual({
    ...first,
    '--padding-left': 'calc(1 * var(--padding-left__calc, 1))',
  });
});

it('reuses every style in a full cache and starts again on the next new one', () => {
  const css = createCss({});
  const styles = Array.from({ length: 1500 }, (_, i) => css({ '--width': i }).style);
  const [first] = styles;
  expect(styles.every((style, i) => css({ '--width': i }).style === style)).toBe(true);
  css({ '--width': 1500 });
  expect(css({ '--width': 0 }).style).not.toBe(first);
  expect(css({ '--width': 0 }).style).toEqual(first);
});

it('distinguishes private composition data even for empty public outputs', () => {
  const css = createCss({});
  const a = css.compose({ '--padding-left': 1 })()[1];
  const b = css.compose({ '--margin-left': 1 })()[1];
  const padding = css(a, { '--padding': 2 }).style;
  expect(padding).toHaveProperty('--padding-left', 'initial');
  expect(css(b, { '--padding': 2 }).style).not.toHaveProperty('--padding-left');
  expect(css(a, { '--padding': 2 }).style).toBe(padding);
});

it('supports empty overrides and mutated selections and overrides', () => {
  const css = createCss({});
  const component = css.compose({
    variants: { active: { true: { '--width': 1 }, false: { '--width': 2 } } },
  });
  const selected = { active: true };
  const sx = (style?: { '--width'?: number } | false) => component({ active: true }, { style })[1];
  expect(sx(false)).toBe(sx());
  selected.active = false;
  expect(component(selected)[1]).toEqual(css({ '--width': 2 }).style);
  const values = { '--width': 3 };
  const before = sx(values);
  values['--width'] = 4;
  expect(sx(values)).toEqual(css({ '--width': 4 }).style);
  expect(sx({ '--width': 3 })).toBe(before);
});

it('scopes nested longhands to their own selector and handles mixed aliases', () => {
  const css = createCss({ aliases: { combo: ['padding-left', 'padding'] } });
  const style = css({
    '--border-top-width': 1,
    '--md_border-top-width': 2,
    '--md_border': 'solid',
    '--combo': 3,
  } as any).style;
  expect(style).toEqual({
    '--border-top-width': 'calc(1 * var(--border-top-width__calc, 1))',
    '--md_border': 'solid',
    '--padding': 'calc(3 * var(--padding__calc, 1))',
  });
});

it('applies conflicting variants in definition order regardless of prop order', () => {
  const css = createCss({});
  const button = css.compose({
    variants: {
      active: { true: { '--color': 'red' } },
      disabled: { true: { '--color': 'blue' } },
    },
  });
  expect(button({ active: true, disabled: true })[1]).toEqual({ '--color': 'blue' });
  expect(button({ disabled: true, active: true })[1]).toEqual({ '--color': 'blue' });
});

it('reuses a selection when callers forward fresh props on every render', () => {
  const css = createCss({});
  const icon = css.compose({ variants: { size: { sm: { '--width': 1 }, lg: { '--width': 2 } } } });
  const card = css.compose({
    includes: [icon],
    variants: { active: { true: { '--display': 'block' } } },
  });
  const render = (size: string, style?: {}) => {
    const props = { active: true, size, onClick: () => {}, children: [], style };
    return card(props, props);
  };
  const first = render('sm');
  const override = render('sm', { '--color': 'red' });
  for (let i = 0; i < 2000; i++) render('sm', i % 2 ? { '--color': 'red' } : undefined);
  expect(render('sm')).toBe(first);
  expect(render('sm', { '--color': 'red' })).toBe(override);
  // The outer component doesn't declare size, but its include reads it.
  expect(render('lg')[1]).toEqual({
    '--width': 'calc(2 * var(--width__calc, 1))',
    '--display': 'block',
  });
});

it('retires old component results once its overrides go over the limit', () => {
  const css = createCss({});
  const card = css.compose({ variants: { active: { true: { '--display': 'block' } } } });
  const render = (width: number) => card({ active: true }, { style: { '--width': width } });
  // The selection takes one of the 1500 places that it shares with its overrides.
  const results = Array.from({ length: 1499 }, (_, i) => render(i));
  const [first] = results;
  expect(results.every((result, i) => render(i) === result)).toBe(true);
  render(1499);
  expect(render(0)).not.toBe(first);
  expect(render(0)).toEqual(first);
});

it('masks longhands in the same order however they were first used', () => {
  const css = createCss({});
  css({ '--rtl_border-top-width': 1 } as {}, { '--ltr_border': 1 } as {});
  css({ '--rtl_border-top': 1 } as {}, { '--rtl_border-width': 1 } as {});
  css(
    { '--ltr_border-width': 1 } as {},
    { '--ltr_border-top': 1, '--ltr_border-top-width': 1 } as {}
  );
  const masks = (scope: string) => {
    const defaults = { 'border-width': 1, 'border-top-width': 1, 'border-top': 1 };
    const scoped = Object.entries(defaults).map(([name, value]) => [`--${scope}_${name}`, value]);
    // Each include keeps its own default, because nothing in it overrides another.
    const includes = scoped.map(([name, value]) => css.compose({ [name!]: value } as {}));
    const [, style] = css.compose({ includes })({ style: { [`--${scope}_border`]: 0 } as {} });
    return Object.keys(style).map((key) => key.replace(`--${scope}_`, ''));
  };
  expect(masks('ltr')).toEqual(masks('rtl'));
  expect(masks('ltr')).toEqual(['border-top', 'border-top-width', 'border-width', 'border']);
});

it('keeps the defaults of a selection when an override forwards more of them', () => {
  const css = createCss({});
  const card = css.compose({ '--padding-left': 1 });
  const forwarded = css.compose({ '--margin-left': 1 })()[1];
  card({ style: forwarded });
  expect(card({ style: { '--margin': 2 } })[1]).not.toHaveProperty('--margin-left');
  expect(card({ style: css(forwarded, { '--margin': 2 }).style })[1]).toHaveProperty(
    '--margin-left',
    'initial'
  );
});

it('links styles to their defaults without exposing or copying the link', () => {
  const css = createCss({});
  const style = css.compose({ '--padding-left': 1 })()[1];
  expect(Reflect.ownKeys(style)).toEqual([]);
  expect(css({ ...style }, { '--padding': 2 }).style).not.toHaveProperty('--padding-left');
  expect(css(style, { '--padding': 2 }).style).toHaveProperty('--padding-left', 'initial');
});

it('does not cache prototype accessors as the empty variant selection', () => {
  const css = createCss({});
  const card = css.compose({ variants: { active: { true: { '--color': 'red' } } } });
  class Element {
    get active() {
      return true;
    }
  }

  expect(card(new Element())[1]).toEqual({});
  expect(card()[1]).toEqual({});
  expect(card({ active: true })[1]).toEqual({ '--color': 'red' });
});

it('reuses selections with NaN values', () => {
  const card = createCss({}).compose({ variants: { active: { true: { '--width': 1 } } } });
  const props: {} = { active: NaN };
  expect(card({ ...props })).toBe(card(props));
});

it('keeps inherited object names distinct on cache branches', () => {
  const card = createCss({}).compose({
    variants: { other: { a: {} }, constructor: { a: {} }, toString: { a: {}, b: {} } },
  } as {}) as (props: object) => unknown;
  card({ other: 'a' });
  const first = card({ constructor: 'a' });
  const second = card({ toString: 'a' });
  expect(second).not.toBe(first);
  expect(card({ toString: 'b' })).not.toBe(second);
  expect(card({ constructor: 'a' })).toBe(first);
});
