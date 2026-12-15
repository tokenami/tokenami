import { expect, it } from 'vitest';
import { createCss } from './css';

it('can cache a prefix, a longer style and a different branch independently', () => {
  const css = createCss({});
  const base = { '--width': 1 };
  const small = css.style(base);
  const tall = css.style(base, { '--height': 2 });
  const wide = css.style({ '--width': 2 });
  expect(css.style({ '--width': 1 }, { '--height': 2 })).toBe(tall);
  // A single object activates a different class from two independent groups.
  const combined = css.style({ '--width': 1, '--height': 2 });
  expect(combined).toEqual(tall);
  expect(combined).not.toBe(tall);
  expect(css.style(false, base, undefined)).toBe(small);
  expect(css.style({ '--width': 2 })).toBe(wide);
  expect(css.style({ '--height': 1 })).toEqual({ '--height': 'calc(1 * var(--height__calc, 1))' });
});

it('keeps delimiter text and different value types distinct', () => {
  const css = createCss({});
  css.style({ '--color': 'red;}--display:block' } as any);
  const split = { '--color': 'red', '--display': 'block' };
  expect(css.style(split as any)).toEqual(split);
  css.style({ '--width': undefined } as any);
  expect(css.style({ '--width': 'undefined' } as any)).toEqual({ '--width': 'undefined' });
});

it('replays order after keys are deleted and reinserted on the same input', () => {
  const css = createCss({});
  const input: { '--padding-left'?: number; '--padding': number } = {
    '--padding-left': 1,
    '--padding': 2,
  };
  const first = css.style(input);
  delete input['--padding-left'];
  input['--padding-left'] = 1;
  expect(css.style(input)).toEqual({
    ...first,
    '--padding-left': 'calc(1 * var(--padding-left__calc, 1))',
  });
});

it('promotes hits across both generations and retires unused entries', () => {
  const css = createCss({});
  const first = css.style({ '--width': 0 });
  const stale = css.style({ '--width': 1 });
  for (let i = 2; i <= 750; i++) css.style({ '--width': i });
  expect(css.style({ '--width': 0 })).toBe(first);
  for (let i = 751; i <= 1500; i++) css.style({ '--width': i });
  expect(css.style({ '--width': 0 })).toBe(first);
  expect(css.style({ '--width': 1 })).not.toBe(stale);
});

it('distinguishes private composition data even for empty public outputs', () => {
  const css = createCss({});
  const a = css.compose({ '--padding-left': 1 }).style();
  const b = css.compose({ '--margin-left': 1 }).style();
  const padding = css.style(a, { '--padding': 2 });
  expect(padding).toHaveProperty('--padding-left', 'initial');
  expect(css.style(b, { '--padding': 2 })).not.toHaveProperty('--padding-left');
  expect(css.style(a, { '--padding': 2 })).toBe(padding);
});

it('supports empty overrides and mutated selections and overrides', () => {
  const css = createCss({});
  const component = css.compose({
    variants: { active: { true: { '--width': 1 }, false: { '--width': 2 } } },
  });
  const selected = { active: true };
  const sx = component.style.bind(null, { ...selected });
  expect(sx(false, undefined, {})).toBe(sx());
  selected.active = false;
  expect(component.style(selected)).toEqual(css.style({ '--width': 2 }));
  const values = { '--width': 3 };
  const before = sx(values);
  values['--width'] = 4;
  expect(sx(values)).toEqual(css.style({ '--width': 4 }));
  expect(sx({ '--width': 3 })).toBe(before);
});

it('scopes nested longhands to their own selector and handles mixed aliases', () => {
  const css = createCss({ aliases: { combo: ['padding-left', 'padding'] } });
  const style = css.style({
    '--border-top-width': 1,
    '--md_border-top-width': 2,
    '--md_border': 'solid',
    '--combo': 3,
  } as any);
  expect(style).toEqual({
    '--border-top-width': 'calc(1 * var(--border-top-width__calc, 1))',
    '--md_border': 'solid',
    '--padding': 'calc(3 * var(--padding__calc, 1))',
  });
});
