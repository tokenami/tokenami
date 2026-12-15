import { describe, beforeEach, it, expect } from 'vitest';
import { generateClassName } from '@tokenami/config';
import { createCss, css } from './css';
import { hasStyles, hasSomeStyles } from './test-utils';

/* -------------------------------------------------------------------------------------------------
 * setup
 * -----------------------------------------------------------------------------------------------*/

// freeze configs to ensure tests fail if `css` mutates them
const baseStyles = Object.freeze({
  '--padding': '10px',
  '--md_padding': 2,
  '--border': '1px solid',
  '--margin-left': 2,
}) as {};

const baseStylesOutput = Object.freeze({
  ...baseStyles,
  '--md_padding': 'calc(2 * var(--padding__calc, 1))',
  '--margin-left': 'calc(2 * var(--margin-left__calc, 1))',
}) as {};

const disabledStyles = Object.freeze({
  '--font-weight': 'normal',
}) as {};

const enabledStyles = Object.freeze({
  '--font-weight': 'bold',
}) as {};

const primaryStyles = Object.freeze({
  '--color': 'violet',
  '--border-color': 'darkviolet',
}) as {};

const secondaryStyles = Object.freeze({
  '--color': 'gray',
  '--border-color': 'lightgray',
  '--font-family': 'serif',
}) as {};

const linkStyles = Object.freeze({
  '--border': '5px solid',
  '--border-color': 'red',
  '--margin': 4,
  '--text-decoration': 'none',
}) as {};

const button = css.compose({
  ...baseStyles,
  variants: {
    disabled: { true: disabledStyles, false: enabledStyles },
    type: { primary: primaryStyles, secondary: secondaryStyles },
  },
});

const link = css.compose({
  ...linkStyles,
  variants: {
    disabled: {
      true: { '--opacity': '0.5' } as {},
      false: { '--opacity': '1' } as {},
    },
  },
});

const buttonIncludes = css.compose({
  includes: [link, css({ '--color': 'red' } as {})],
  ...baseStyles,
  variants: {
    disabled: { true: disabledStyles, false: enabledStyles },
    type: { primary: primaryStyles, secondary: secondaryStyles },
  },
});

const icon = css.compose({
  '--size': 4,
  variants: {
    size: {
      sm: { '--size': 3 },
      lg: { '--size': 5 },
    },
  },
} as {});

/* -------------------------------------------------------------------------------------------------
 * tests
 * -----------------------------------------------------------------------------------------------*/

interface TestContext {
  className?: string;
  output: ReturnType<typeof button>['style'];
}

describe('css compose', () => {
  describe('when invoked without a config', () => {
    beforeEach<TestContext>((context) => {
      const { className, style } = button();
      context.output = style;
      context.className = className;
    });

    it<TestContext>('should create button class', (context) => {
      expect(context.className).toEqual(generateClassName(baseStyles));
    });

    it<TestContext>('should output no styles', (context) => {
      expect(context.output).toEqual({});
    });
  });

  describe('when invoked with a variant', () => {
    beforeEach<TestContext>((context) => {
      context.output = button({ type: 'primary' }).style;
    });

    it<TestContext>('should not include base styles', (context) => {
      expect(hasStyles(context.output, baseStylesOutput)).toBe(false);
    });

    it<TestContext>('should include variant styles', (context) => {
      expect(hasStyles(context.output, primaryStyles)).toBe(true);
    });

    it<TestContext>('should not include other variant styles', (context) => {
      expect(hasStyles(context.output, disabledStyles)).toBe(false);
    });
  });

  describe('when invoked with style overrides', () => {
    beforeEach<TestContext>((context) => {
      context.output = button(
        { type: 'secondary' },
        { style: css({ '--color': 'red' } as any, { '--border-color': 'red' } as any).style }
      ).style;
    });

    it<TestContext>('should not include base styles', (context) => {
      expect(hasStyles(context.output, baseStylesOutput)).toBe(false);
    });

    it<TestContext>('should include override styles', (context) => {
      const expected = { '--color': 'red', '--border-color': 'red', '--font-family': 'serif' };
      expect(hasStyles(context.output, expected)).toBe(true);
    });
  });

  describe('when invoked with shorthand override', () => {
    beforeEach<TestContext>((context) => {
      context.output = button(
        { type: 'secondary' },
        {
          style: css(
            { '--padding-left': 10, '--border': '1px dashed' } as any,
            { '--font': 'arial', '--padding': 30 } as any
          ).style,
        }
      ).style;
    });

    it<TestContext>('should remove longhand styles', (context) => {
      const unexpected = {
        '--border-color': 'lightgray',
        '--font-family': 'serif',
        '--padding-left': 'calc(10 * var(--padding-left__calc, 1))',
      };
      expect(hasSomeStyles(context.output, unexpected)).toBe(false);
    });

    it<TestContext>('should add shorthand styles', (context) => {
      const expected = {
        '--font': 'arial',
        '--padding': 'calc(30 * var(--padding__calc, 1))',
        '--border': '1px dashed',
      };
      expect(hasStyles(context.output, expected)).toBe(true);
    });
  });

  describe('when invoked with compose override', () => {
    beforeEach<TestContext>((context) => {
      const linked = link({}, { style: { '--border-color': 'green' } as {} });
      context.output = button(
        {},
        { style: css({ '--color': 'red' } as {}, linked.style).style }
      ).style;
      context.className = button({}, link()).className;
    });

    it<TestContext>('should chain classes', (context) => {
      const buttonClassName = generateClassName(baseStyles);
      const linkClassName = generateClassName(linkStyles);
      expect(context.className).toBe(`${buttonClassName} ${linkClassName}`);
    });

    it<TestContext>('should override longhands and base style', (context) => {
      expect(context.output).toEqual({
        '--color': 'red',
        '--border': '5px solid',
        '--border-color': 'green',
        '--margin-left': 'initial',
      });
    });

    it<TestContext>('should be serializable', (context) => {
      expect(isPlainSerializableObject(context.output)).toBe(true);
    });
  });

  describe('when providing includes', () => {
    beforeEach<TestContext>((context) => {
      const { className, style } = buttonIncludes({ disabled: true });
      context.output = style;
      context.className = className;
    });

    it<TestContext>('should chain classes', (context) => {
      const buttonClassName = generateClassName(baseStyles);
      const linkClassName = generateClassName(linkStyles);
      expect(context.className?.split(' ')).toEqual(
        expect.arrayContaining([linkClassName, buttonClassName])
      );
    });

    it<TestContext>('should compose includes', (context) => {
      expect(context.output).toEqual({
        '--opacity': '0.5', // inline because it's a link variant
        '--color': 'red', // inline because it's a css util include
        '--border': '1px solid', // inline because it overrides link base style
        '--border-color': 'initial', // inline because it overrides link base style
        '--font-weight': 'normal', // inline because it's a button variant
      });
    });
  });

  describe('when used as a css override', () => {
    it('should respect variant overrides when styles are cached', () => {
      const style1 = () => icon({ size: 'sm' }).style;
      const style2 = () => icon({ size: 'lg' }).style;
      // cache icon styles
      const output1 = css({}, style1()).style;
      // should not reuse icon cache
      const output2 = css({}, style2()).style;

      expect(output1).toEqual({ '--size': 'calc(3 * var(--size__calc, 1))' });
      expect(output2).toEqual({ '--size': 'calc(5 * var(--size__calc, 1))' });
    });
  });

  it('should use the app escape configuration for an existing library composition', () => {
    const localCss = createCss({}, { escapeSpecialChars: true });
    const component = localCss.compose({
      variants: {
        active: {
          true: { '--{&:hover}_color': 'red' } as any,
        },
      },
    } as {});
    const style = () => component({ active: true }).style;

    createCss({}, { escapeSpecialChars: false });
    expect(style()).toEqual({ '--{&;hover}_color': 'red' });

    createCss({}, { escapeSpecialChars: true });
  });

  it('should preserve composed inheritance caches when numeric values are evaluated', () => {
    const localCss = createCss({});
    const component = localCss.compose({
      variants: {
        inherited: {
          true: { '--padding': 'inherit' },
        },
      },
    });
    const style = () => component({ inherited: true }).style;

    const inherited = style();
    expect(inherited).toEqual({ '--padding': 'inherit' });
    localCss({ '--padding': 4 });
    expect(style()).toBe(inherited);
  });

  it('should reuse cached overrides after rendering different overrides', () => {
    const localCss = createCss({});
    const styleComponent = localCss.compose({ '--padding': 1 });
    const style = (style?: {}) => styleComponent({ style }).style;
    const first = style({ '--padding': 2 });
    const second = style({ '--padding': 4 });

    expect(first).toEqual({ '--padding': 'calc(2 * var(--padding__calc, 1))' });
    expect(second).toEqual({ '--padding': 'calc(4 * var(--padding__calc, 1))' });
    expect(style({ '--padding': 2 })).toBe(first);
    expect(style({ '--padding': 4 })).toBe(second);
  });

  it('should not mutate base composition metadata when merging another composition', () => {
    const localCss = createCss({});
    const baseStyleComponent = localCss.compose({ '--padding-left': 1 });
    const baseStyle = (style?: {}) => baseStyleComponent({ style }).style;
    const extraStyleComponent = localCss.compose({ '--padding-right': 2 });
    const extraStyle = (style?: {}) => extraStyleComponent({ style }).style;

    baseStyle(extraStyle());

    expect(baseStyle({ '--padding': 3 })).toEqual({
      '--padding-left': 'initial',
      '--padding': 'calc(3 * var(--padding__calc, 1))',
    });
  });

  it('should reset a composed numeric longhand when a shorthand takes over', () => {
    const localCss = createCss({});
    const component = localCss.compose({
      '--padding-left': '10px',
      variants: {
        size: {
          large: { '--padding-left': 2 },
        },
      },
    });
    const style = (style: {}) => component({ size: 'large' }, { style }).style;

    expect(style({ '--padding': 4 })).toEqual({
      '--padding-left': 'initial',
      '--padding': 'calc(4 * var(--padding__calc, 1))',
    });
  });
});

function isPlainSerializableObject(obj: any): boolean {
  try {
    if (obj === null || typeof obj !== 'object') return false;

    const hasSymbolKeys = Object.getOwnPropertySymbols(obj).length > 0;
    if (hasSymbolKeys) return false;

    for (const key of Object.keys(obj)) {
      const value = obj[key];

      if (typeof value === 'function') return false;
      if (typeof value === 'symbol') return false;
      if (typeof value === 'undefined') return false;
      if (typeof value === 'object' && value !== null) {
        if (!isPlainSerializableObject(value)) return false;
      }
    }

    JSON.stringify(obj);
    return true;
  } catch {
    return false;
  }
}
