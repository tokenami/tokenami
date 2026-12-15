import { generateClassName, hash, propertyClass } from '@tokenami/config';
import { afterEach, expect, expectTypeOf, it } from 'vitest';
import { createCss, type Variants } from './index';

afterEach(() => {
  createCss({ aliases: undefined }, { escapeSpecialChars: true });
});

it('shares property IDs across inline values and property order, caching equal renders', () => {
  const css = createCss({});
  const first = css({ '--background-color': 'red', '--padding': 2 } as {});
  expect(first).toEqual({
    className: [propertyClass('--background-color'), propertyClass('--padding')].join(' '),
    style: { '--background-color': 'red', '--padding': 'calc(2 * var(--padding__calc, 1))' },
  });
  expect(css({ '--background-color': 'red', '--padding': 2 } as {})).toBe(first);
  expect(css({ '--padding': 3, '--background-color': 'blue' } as {}).className).toBe(
    [propertyClass('--padding'), propertyClass('--background-color')].join(' ')
  );
});

it('spreads props directly and accepts style-only overrides without nesting props', () => {
  const css = createCss({});
  const override = css({ '--background-color': 'blue' } as {}).style;
  const props = css({ '--background-color': 'red' } as {}, override);
  expect(props).toEqual({
    className: propertyClass('--background-color'),
    style: { '--background-color': 'blue' },
  });
});

it('drops overridden longhand classes without mutating inputs', () => {
  const css = createCss({});
  const base = { '--padding-left': '10px', '--background-color': 'red' } as {};
  const override = { '--padding': '5px', '--background-color': 'blue' } as {};
  expect(css(base, override)).toEqual({
    className: [propertyClass('--background-color'), propertyClass('--padding')].join(' '),
    style: { '--background-color': 'blue', '--padding': '5px' },
  });
  expect(base).toEqual({ '--padding-left': '10px', '--background-color': 'red' });
  expect(override).toEqual({ '--padding': '5px', '--background-color': 'blue' });
});

it('includes utility props across class keys and applies caller overrides last', () => {
  const css = createCss({});
  const app = createCss({}, { classProp: 'class' });
  const focusable = css({ '--focus_outline': 'solid' } as {}, { '--outline-offset': '2px' } as {});
  const base = css.compose({ '--display': 'flex' } as {});
  const button = app.compose({ includes: [base, focusable] });
  expect(css).not.toHaveProperty('style');
  expect(button({ id: 'submit', class: 'extra' })).toEqual({
    id: 'submit',
    class: [base().className, focusable.className, 'extra'].join(' '),
    style: focusable.style,
  });
  expect(button({ style: { '--outline-offset': '5px' } as {} }).style).toEqual({
    ...focusable.style,
    '--outline-offset': '5px',
  });
});

it('emits just the extracted component class for static defaults', () => {
  const css = createCss({});
  const input = { '--padding': 4, '--hover_background-color': 'red' };
  const button = css.compose(input as {});
  expect(button()).toEqual({ className: generateClassName(input), style: {} });
  expect(button()).toBe(button());
  expect(
    css.compose({ '--hover_background-color': 'red', '--padding': 5 } as {})().className
  ).not.toBe(button().className);
});

it('accepts props directly when no variants are declared', () => {
  const css = createCss({});
  const props = { id: 'demo', size: 42, className: 'custom' };
  const button = css.compose({ variants: {} });
  expect(button(props)).toEqual({ ...props, style: {} });
  expect(button).not.toHaveProperty('style');
  expectTypeOf<Parameters<typeof button>['length']>().toEqualTypeOf<0 | 1>();
  expectTypeOf(button(props).size).toEqualTypeOf<number>();
  expectTypeOf<Variants<typeof button>>().toEqualTypeOf<{}>();
});

it('keeps variant selection separate from forwarded native props', () => {
  const button = createCss({}).compose({
    variants: { size: { sm: { '--padding': '2px' } as {} } },
  });
  const props = { size: 42, id: 'demo' };
  expect(button({ size: 'sm' })).not.toHaveProperty('size');
  expect(button({ size: 'sm' }, props)).toMatchObject({ ...props, style: { '--padding': '2px' } });
  expect(button({}, props)).toEqual({ ...props, style: {} });
  expectTypeOf<Variants<typeof button>>().toEqualTypeOf<{ size?: 'sm' }>();
  expectTypeOf<Parameters<typeof button>[0]>().toEqualTypeOf<Variants<typeof button> | undefined>();
});

it('passes selected variants to includes and forwards only the caller props', () => {
  const css = createCss({});
  const base = css.compose({
    variants: { active: { true: { '--background-color': 'red' } as {} } },
  });
  const button = css.compose({
    includes: [base],
    variants: { active: { true: { '--opacity': '1' } as {} } },
  });
  const props = button({ active: true }, { id: 'demo' });
  expect(props).toMatchObject({
    id: 'demo',
    style: { '--background-color': 'red', '--opacity': '1' },
  });
  expect(props).not.toHaveProperty('active');
});

it('keeps the class stable and recomputes shorthand masks when aliases change', () => {
  const css = createCss({ aliases: { pad: ['padding'] } });
  const defaults = { '--pad': '2px' };
  const button = css.compose(defaults as {});
  const props = { style: { '--padding': '4px' } as {} };
  expect(button(props).style).toEqual({ '--padding': '4px' });
  createCss({ aliases: { pad: ['padding-left'] } });
  expect(button(props).style).toEqual({
    '--padding': '4px',
    '--padding-left': 'initial',
  });
  expect(button()).toEqual({ className: generateClassName(defaults), style: {} });
});

it('extracts included defaults and leaves selected variants and final overrides inline', () => {
  const css = createCss({});
  const defaults = { '--padding': '4px' };
  const base = css.compose(defaults as {});
  const button = css.compose({
    includes: [base],
    variants: { active: { true: { '--focus_background-color': 'red' } as {} } },
  });
  const { className, style } = button(
    { active: true },
    { style: { '--background-color': 'blue' } as {} }
  );
  expect(style).toEqual({ '--focus_background-color': 'red', '--background-color': 'blue' });
  expect(className?.split(' ').sort()).toEqual(
    [
      generateClassName(defaults),
      propertyClass('--focus_background-color'),
      propertyClass('--background-color'),
    ].sort()
  );
});

it('forwards extracted classes and masks longhands between instances', () => {
  const library = createCss({});
  const defaults = { '--padding-left': '3px' };
  const button = library.compose(defaults as {});
  const app = createCss({});
  const composed = app.compose({ includes: [button] });
  const props = composed({ style: { '--padding': '5px' } as {} });
  expect(props.style).toEqual({ '--padding': '5px', '--padding-left': 'initial' });
  expect(props.className).toContain(generateClassName(defaults));
  expect(app(button().style)).toEqual(button());
});

it('uses the same classes for merged, separate and forwarded styles', () => {
  const css = createCss({});
  const base = { '--background-color': 'red' } as {};
  const override = { '--padding': '5px' } as {};
  const individual = [propertyClass('--background-color'), propertyClass('--padding')].join(' ');
  expect(css({ '--background-color': 'red', '--padding': '5px' } as {}).className).toBe(individual);
  expect(css(base, override).className).toBe(individual);
  const forwarded = css(base, override).style;
  expect(css(forwarded).className).toBe(individual);
  const component = css.compose({});
  expect(component({ style: forwarded }).className).toBe(individual);
});

it('keeps hashes stable across escaping modes and native inline styles', () => {
  const css = createCss({});
  const input = { '--{&:hover}_background-color': 'red', opacity: 0.5 } as {};
  const expected = propertyClass('--{&:hover}_background-color');
  expect(css(input).className).toBe(expected);
  createCss({}, { escapeSpecialChars: false });
  expect(css(input).className).toBe(expected);
  expect(css({ opacity: 0.5 } as {})).toEqual({ style: { opacity: 0.5 } });
});

it('activates inherited utilities only for the properties supplied by the element', () => {
  const ds = createCss({});
  const defaults = { '--padding': '5px' };
  const button = ds.compose({
    '--padding': '5px',
    variants: { active: { true: { '--hover_color': 'red' } as {} } },
  });
  const selected = { active: true };
  const base = generateClassName(defaults);
  const app = createCss({});
  expect(button(selected).className).toBe(base + ' ' + propertyClass('--hover_color'));
  expect(app({ '--color': 'blue' } as {})).toEqual({
    className: propertyClass('--color'),
    style: { '--color': 'blue' },
  });
  const forwarded = app({ '--margin': '3px' } as {}, { '--display': 'block' } as {}).style;
  expect(button(selected, { style: forwarded }).className).toBe(
    [
      base,
      propertyClass('--hover_color'),
      propertyClass('--margin'),
      propertyClass('--display'),
    ].join(' ')
  );
});

it('returns the framework attribute chosen by each instance and infers just that key', () => {
  const react = createCss({});
  const html = createCss({}, { classProp: 'class' });
  const input = { '--display': 'grid' } as {};
  const value = propertyClass('--display');
  expect(react(input)).toEqual({ className: value, style: input });
  expect(html(input)).toEqual({ class: value, style: input });
  expectTypeOf<keyof ReturnType<typeof react>>().toEqualTypeOf<'style' | 'className'>();
  expectTypeOf<keyof ReturnType<typeof html>>().toEqualTypeOf<'style' | 'class'>();
  const button = html.compose(input);
  expect(button({ class: 'extra' })).toEqual({
    class: generateClassName(input) + ' extra',
    style: {},
  });
  expectTypeOf<keyof ReturnType<typeof button>>().toEqualTypeOf<'style' | 'class'>();
});

it('forwards all props and merges only the selected class and style', () => {
  const css = createCss({});
  const button = css.compose({
    '--padding': '1px',
    variants: { size: { sm: { '--padding': '2px' } as {} } },
  });
  const props = {
    id: 'demo',
    disabled: true,
    className: 'hello world',
    style: { '--padding': '3px' } as {},
  };
  const id = generateClassName({ '--padding': '1px' });
  const base = button({ size: 'sm' });
  expect(base).toEqual({ className: id, style: { '--padding': '2px' } });
  expect(button({ size: 'sm' }, props)).toEqual({
    id: 'demo',
    disabled: true,
    className: id + ' hello world',
    style: { '--padding': '3px' },
  });
  expect(button({ size: 'sm' }, { className: 'other' }).className).toBe(id + ' other');
  expect(button({ size: 'sm' }, { className: '' })).toEqual(base);
  expect(button({ size: 'sm' }).className).toBe(id);
  expect(css.compose({})({ className: 'external' })).toEqual({
    className: 'external',
    style: {},
  });
});

it('does not duplicate generated classes when the caller passes the output of css()', () => {
  const css = createCss({});
  const button = css.compose({ '--display': 'block' } as {});
  const props = css({ '--margin': '2px' } as {});
  expect(button(props)).toEqual({
    className: [generateClassName({ '--display': 'block' }), propertyClass('--margin')].join(' '),
    style: { '--margin': '2px' },
  });
});

it('preserves prop types and references, without mutating or caching caller props', () => {
  const button = createCss({}).compose({ '--display': 'flex' } as {});
  const onClick = (event: { count: number }) => event.count;
  const ref = { current: null };
  const children = ['Save'];
  const input = Object.freeze({
    onClick,
    ref,
    children,
    'aria-label': 'save',
    type: 'button' as const,
  });
  const first = button(input);
  expect(first).toMatchObject(input);
  expect(first.ref).toBe(ref);
  expect(first.onClick).toBe(onClick);
  expect(first.children).toBe(children);
  expectTypeOf(first.type).toEqualTypeOf<'button'>();
  expectTypeOf(first.onClick).toEqualTypeOf<typeof onClick>();
  const next = button({ id: 'other', disabled: true });
  expect(next).toEqual({ id: 'other', disabled: true, className: first.className, style: {} });
  expect(next.style).toBe(first.style);
  expect(button()).toEqual({ className: first.className, style: {} });
  expect(input).not.toHaveProperty('style');
});

it('only manages the configured class key and keeps unrelated props when forwarding a result', () => {
  const css = createCss({}, { classProp: 'class' });
  const outer = css.compose({ '--display': 'flex' } as {});
  const inner = css.compose({ '--gap': 2 } as {});
  const input = {
    class: 'extra',
    className: 'untouched',
    title: 'Test',
    style: { '--color': 'red' } as {},
  };
  const props = inner(outer(input));
  expect(props.class).toBe(
    [inner().class, outer().class, propertyClass('--color'), 'extra'].join(' ')
  );
  expect(props.className).toBe('untouched');
  expect(props.title).toBe('Test');
  expect(props.style).toEqual(input.style);
  expect(input.class).toBe('extra');
});

it('reuses styles across fresh inline variants and overrides without caching element props', () => {
  const button = createCss({}).compose({
    variants: { size: { sm: { '--padding': 2 } } },
  });
  const render = (id: string, margin: number) =>
    button({ size: 'sm' }, { id, style: { '--margin': margin } });
  const first = render('first', 1);
  const next = render('next', 1);
  expect(next.style).toBe(first.style);
  expect(next.id).toBe('next');
  expect(render('changed', 2).style).not.toBe(first.style);
});

it('removes redundant longhand classes across multiple overrides', () => {
  const css = createCss({});
  const first = { '--padding-left': '1px', '--display': 'flex' } as {};
  const last = { '--padding': '3px' } as {};
  expect(css(first, { '--padding-left': '2px' } as {}, last)).toEqual(css(first, last));
});

it('suppresses masked logical shorthands only while the physical override wins', () => {
  const css = createCss({});
  const defaults = {
    '--padding-block': '3px',
    '--padding-block-start': '2px',
    '--display': 'flex',
  };
  const button = css.compose(defaults as {});
  const style = { '--padding': '20px' } as {};
  const marker = 'tkx-' + hash('--padding-block');
  expect(button({ style }).className).toContain(marker);
  expect(css(defaults as {}, style).className).not.toContain(marker);
  expect(css(defaults as {}, style).className).not.toContain(propertyClass('--padding-block'));
  expect(css(defaults as {}, style, { '--padding-block': '5px' } as {}).className).not.toContain(
    marker
  );
  expect(button().className).not.toContain(marker);
});

it('uses a utility class when overriding native component keywords', () => {
  const css = createCss({});
  const button = css.compose({ '--height': 'inherit' } as {});
  expect(button({ style: { '--height': '3px' } as {} }).className).toBe(
    button().className + ' ' + propertyClass('--height')
  );
});

it('preserves expanded alias IDs while forwarding and resets them for direct overrides', () => {
  const css = createCss({ aliases: { pad: ['padding'] }, customProperties: { sep: ['number'] } });
  const alias = css({ '--pad': 2 } as {});
  expect(alias.className).toBe(propertyClass('--padding', true));
  expect(css(alias.style).className).toBe(alias.className);
  expect(css(alias.style, { '--padding': 3 } as {}).className).toBe(propertyClass('--padding'));
  expect(css({ '--sep': 2 } as {}).className).toBe(propertyClass('--sep', true));
});
