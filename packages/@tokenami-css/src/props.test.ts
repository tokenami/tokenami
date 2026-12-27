import { generateClassName, parseProperty, propertyClass, resetClass } from '@tokenami/config';
import { afterEach, expect, expectTypeOf, it } from 'vitest';
import { createCss, type TokenamiCSS, type Variants } from './index';

afterEach(() => {
  createCss({ aliases: undefined });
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
  expect(button({ id: 'submit', class: 'extra' })).toEqual([
    [base()[0], focusable.className, 'extra'].join(' '),
    focusable.style,
  ]);
  expect(button({ style: { '--outline-offset': '5px' } as {} })[1]).toEqual({
    ...focusable.style,
    '--outline-offset': '5px',
  });
});

it('emits just the extracted component class for static defaults', () => {
  const css = createCss({});
  const input = { '--padding': 4, '--hover_background-color': 'red' };
  const button = css.compose(input as {});
  expect(button()).toEqual([generateClassName(input), {}]);
  expect(button()).toBe(button());
  expect(css.compose({ '--hover_background-color': 'red', '--padding': 5 } as {})()[0]).not.toBe(
    button()[0]
  );
});

it('accepts props directly when no variants are declared', () => {
  const css = createCss({});
  const props = { id: 'demo', size: 42, className: 'custom' };
  const button = css.compose({ variants: {} });
  expect(button(props)).toEqual(['custom', {}]);
  expect(button).not.toHaveProperty('style');
  expectTypeOf<Parameters<typeof button>['length']>().toEqualTypeOf<0 | 1>();
  expectTypeOf(button(props)).toEqualTypeOf<readonly [string | undefined, TokenamiCSS]>();
  expectTypeOf<Variants<typeof button>>().toEqualTypeOf<{}>();
});

it('keeps variant selection separate from native props', () => {
  const button = createCss({}).compose({
    variants: { size: { sm: { '--padding': '2px' } as {} } },
  });
  const props = { size: 42, id: 'demo' };
  expect(button({ size: 'sm' }, props)).toEqual([
    propertyClass('--padding'),
    { '--padding': '2px' },
  ]);
  expect(button({}, props)).toEqual([undefined, {}]);
  expectTypeOf<Variants<typeof button>>().toEqualTypeOf<{ size?: 'sm' }>();
  expectTypeOf<Parameters<typeof button>[0]>().toEqualTypeOf<Variants<typeof button> | undefined>();
});

it('passes selected variants to includes', () => {
  const css = createCss({});
  const base = css.compose({
    variants: { active: { true: { '--background-color': 'red' } as {} } },
  });
  const button = css.compose({
    includes: [base],
    variants: { active: { true: { '--opacity': '1' } as {} } },
  });
  const [, style] = button({ active: true }, { id: 'demo' });
  expect(style).toEqual({ '--background-color': 'red', '--opacity': '1' });
});

it('keeps the class stable and recomputes shorthand masks when aliases change', () => {
  const css = createCss({ aliases: { pad: ['padding'] } });
  const defaults = { '--pad': '2px' };
  const button = css.compose(defaults as {});
  const props = { style: { '--padding': '4px' } as {} };
  expect(button(props)[1]).toEqual({ '--padding': '4px' });
  createCss({ aliases: { pad: ['padding-left'] } });
  expect(button(props)[1]).toEqual({
    '--padding': '4px',
    '--padding-left': 'initial',
  });
  expect(button()).toEqual([generateClassName(defaults), {}]);
});

it('extracts included defaults and leaves selected variants and final overrides inline', () => {
  const css = createCss({});
  const defaults = { '--padding': '4px' };
  const base = css.compose(defaults as {});
  const button = css.compose({
    includes: [base],
    variants: { active: { true: { '--focus_background-color': 'red' } as {} } },
  });
  const [className, style] = button(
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
  const [className, style] = composed({ style: { '--padding': '5px' } as {} });
  expect(style).toEqual({ '--padding': '5px', '--padding-left': 'initial' });
  expect(className).toContain(generateClassName(defaults));
  expect(app(button()[1])).toEqual({ className: button()[0], style: {} });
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
  expect(component({ style: forwarded })[0]).toBe(individual);
});

it('keeps arbitrary selector hashes stable alongside native inline styles', () => {
  const css = createCss({});
  const input = { '--{&:hover}_background-color': 'red', opacity: 0.5 } as {};
  const expected = propertyClass('--{&:hover}_background-color');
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
  expect(button(selected)[0]).toBe(base + ' ' + propertyClass('--hover_color'));
  expect(app({ '--color': 'blue' } as {})).toEqual({
    className: propertyClass('--color'),
    style: { '--color': 'blue' },
  });
  const forwarded = app({ '--margin': '3px' } as {}, { '--display': 'block' } as {}).style;
  expect(button(selected, { style: forwarded })[0]).toBe(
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
  expect(button({ class: 'extra' })).toEqual([generateClassName(input) + ' extra', {}]);
  expectTypeOf<ReturnType<typeof button>>().toEqualTypeOf<
    readonly [string | undefined, TokenamiCSS]
  >();
});

it('returns only the merged class and style, with caller overrides last', () => {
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
  expect(base).toEqual([id, { '--padding': '2px' }]);
  expect(button({ size: 'sm' }, props)).toEqual([id + ' hello world', { '--padding': '3px' }]);
  expect(button({ size: 'sm' }, { className: 'other' })[0]).toBe(id + ' other');
  expect(button({ size: 'sm' }, { className: '' })).toBe(base);
  expect(button({ size: 'sm' })[0]).toBe(id);
  expect(css.compose({})({ className: 'external' })).toEqual(['external', {}]);
});

it('does not duplicate generated classes when the caller passes the output of css()', () => {
  const css = createCss({});
  const button = css.compose({ '--display': 'block' } as {});
  const props = css({ '--margin': '2px' } as {});
  const generated = [generateClassName({ '--display': 'block' }), propertyClass('--margin')];
  expect(button(props)).toEqual([generated.join(' '), { '--margin': '2px' }]);
  expect(button({ ...props })).toBe(button(props));
  // The caller can add its own class on either side.
  expect(button({ ...props, className: 'before ' + props.className })[0]).toBe(
    [...generated, 'before'].join(' ')
  );
});

it('does not read unrelated props or mutate the input', () => {
  const button = createCss({}).compose({ '--display': 'flex' } as {});
  const props = Object.freeze({
    get children(): never {
      throw new Error('Unexpected access to children');
    },
  });
  expect(button(props)).toBe(button());
  expect(button({ id: 'other', disabled: true })).toBe(button());
});

it('uses the configured class key when chaining components', () => {
  const css = createCss({}, { classProp: 'class' });
  const outer = css.compose({ '--display': 'flex' } as {});
  const inner = css.compose({ '--gap': 2 } as {});
  const input = {
    class: 'extra',
    className: 'untouched',
    title: 'Test',
    style: { '--color': 'red' } as {},
  };
  const [outerClass, outerStyle] = outer(input);
  const [className, style] = inner({ class: outerClass, style: outerStyle });
  expect(className).toBe([inner()[0], outer()[0], propertyClass('--color'), 'extra'].join(' '));
  expect(style).toEqual(input.style);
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
  expect(next[1]).toBe(first[1]);
  expect(render('changed', 2)[1]).not.toBe(first[1]);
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
  const marker = resetClass('--padding-block');
  expect(button({ style })[0]).toContain(marker);
  expect(css(defaults as {}, style).className).not.toContain(marker);
  expect(css(defaults as {}, style).className).not.toContain(propertyClass('--padding-block'));
  expect(css(defaults as {}, style, { '--padding-block': '5px' } as {}).className).not.toContain(
    marker
  );
  expect(button()[0]).not.toContain(marker);
});

it.each(['inherit', 'initial', 'unset', 'revert', 'revert-layer'])(
  'overrides %s through the existing component class',
  (keyword) => {
    const button = createCss({}).compose({ '--height': keyword } as {});
    const style = { '--height': '3px' } as {};
    expect(button({ style })).toEqual([button()[0], style]);
  }
);

it('shares alias and longhand IDs and handles custom properties without runtime configuration', () => {
  const css = createCss({ aliases: { pad: ['padding'] } });
  const alias = css({ '--pad': 2 } as {});
  expect(alias.className).toBe(propertyClass('--padding'));
  expect(css(alias.style).className).toBe(alias.className);
  expect(css(alias.style, { '--padding': 3 } as {}).className).toBe(propertyClass('--padding'));
  expect(css({ '--sep': 2 } as {}).className).toBe(propertyClass('--sep'));
});

it('resolves aliases inside responsive arbitrary selectors', () => {
  const css = createCss({ aliases: { pad: ['padding'] } });
  const key = '--md_{&:has(>_span)}_padding';
  const props = css({ '--md_{&:has(>_span)}_pad': '4px' } as {});
  expect(props.className).toBe(propertyClass(key));
  expect(props.style).toEqual({ [parseProperty(key)]: '4px' });
  expect(css(props.style)).toEqual(props);
  expect(css.compose({})(props)).toEqual([props.className, props.style]);
});

it('expands a responsive alias without splitting underscores in the selector or alias', () => {
  const css = createCss({ aliases: { pad_x: ['padding-left', 'padding-right'] } });
  const props = css({ '--md_{&_span[data-label="a_b"]}_pad_x': 2 } as {});
  const left = '--md_{&_span[data-label="a_b"]}_padding-left';
  const right = '--md_{&_span[data-label="a_b"]}_padding-right';
  expect(props.style).toEqual({
    [parseProperty(left)]: 'calc(2 * var(--padding-left__calc, 1))',
    [parseProperty(right)]: 'calc(2 * var(--padding-right__calc, 1))',
  });
  expect(props.className).toBe([propertyClass(left), propertyClass(right)].join(' '));
  expect(css(props.style)).toEqual(props);
});

it('uses the same utility IDs for an expanded alias and its forwarded encoded keys', () => {
  const css = createCss({ aliases: { px: ['padding-left', 'padding-right'] } });
  const props = css({ '--{&.foo\\:bar}_px': '4px' } as {});
  const left = '--{&.foo\\:bar}_padding-left';
  const right = '--{&.foo\\:bar}_padding-right';
  expect(props.className).toBe([propertyClass(left), propertyClass(right)].join(' '));
  expect(css({ [parseProperty(left)]: '4px', [parseProperty(right)]: '4px' } as {})).toEqual(props);
});

it('lets extracted defaults replace inline includes before variants and caller overrides', () => {
  const css = createCss({});
  const red = css({ '--color': 'red', '--display': 'flex' } as {});
  const button = css.compose({
    includes: [red],
    '--color': 'blue',
    variants: { active: { true: { '--color': 'green' } as {} } },
  } as { variants: { active: { true: {} } } });
  const defaults = button();
  expect(defaults[0]).toContain(generateClassName({ '--color': 'blue' }));
  expect(defaults[1]).toEqual({ '--display': 'flex' });
  expect(button({ active: true })[1]).toHaveProperty('--color', 'green');
  expect(button({ active: true }, { style: { '--color': 'pink' } as {} })[1]).toHaveProperty(
    '--color',
    'pink'
  );
  expect(button()).toBe(defaults);
  expect(red.style).toHaveProperty('--color', 'red');
});

it('respects include order across utility and component aliases', () => {
  const css = createCss({ aliases: { tone: ['color'] } });
  const red = css({ '--tone': 'red' } as {});
  const blue = css.compose({ '--color': 'blue' } as {});
  expect(css.compose({ includes: [red, blue] })()).toEqual(blue());
  expect(css.compose({ includes: [blue, red] })()[1]).toEqual({ '--color': 'red' });
});

it('extracts custom variable defaults but keeps variants and overrides inline', () => {
  const css = createCss({});
  const button = css.compose({
    '---icon-size': '1rem',
    '---scale': 2,
    variants: { size: { lg: { '---icon-size': '2rem' } } },
  });
  const name = generateClassName({ '---icon-size': '1rem', '---scale': 2 });
  expect(button()).toEqual([name, {}]);
  expect(button({ size: 'lg' })).toEqual([name, { '---icon-size': '2rem' }]);
  expect(button({ size: 'lg' }, { style: { '---icon-size': '3rem', '---scale': 0 } })).toEqual([
    name,
    { '---icon-size': '3rem', '---scale': 0 },
  ]);
  expect(button()).toEqual([name, {}]);
});

it('preserves custom variable precedence across utility and composed includes', () => {
  const css = createCss({});
  const utility = css({ '---scale': 1 });
  const base = css.compose({ '---scale': 2 });
  expect(css.compose({ includes: [utility, base] })()).toEqual([base()[0], {}]);
  expect(css.compose({ includes: [base, utility] })()[1]).toEqual({ '---scale': 1 });
  const extended = css.compose({ includes: [base], '---scale': 3 });
  expect(extended()[1]).toEqual({ '---scale': 3 });
  expect(css.compose({ includes: [extended] })()[1]).toEqual({ '---scale': 3 });
  expect(utility.style).toEqual({ '---scale': 1 });
});

it('keeps extracted and inline longhands when an optional shorthand is undefined', () => {
  const css = createCss({});
  const box = css.compose({ '--padding-left': '10px' });
  const optional = { '--padding': undefined };
  expect(box({ style: optional })[1]).not.toHaveProperty('--padding-left');
  expect(css({ '--padding-left': '5px' }, optional).style).toHaveProperty('--padding-left', '5px');
});

it('keeps a longhand following its shorthand through includes and forwarded styles', () => {
  const css = createCss({});
  const base = css.compose({
    '--padding-left': '1px',
    variants: { size: { lg: { '--padding': '2px', '--padding-left': '5px' } } },
  });
  const box = css.compose({ includes: [base], variants: { size: { lg: {} } } });
  const direct = base({ size: 'lg' });
  expect(direct[1]).toEqual({ '--padding': '2px', '--padding-left': '5px' });
  expect(box({ size: 'lg' })).toEqual(direct);
  expect(css(direct[1]).style).toEqual(direct[1]);
});
