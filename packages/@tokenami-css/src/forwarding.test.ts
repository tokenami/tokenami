import { expect, it } from 'vitest';
import { createCss } from './index';

interface CamelCaseStyle {
  backgroundColor?: string;
  lineHeight?: number | string;
}

interface HyphenatedStyle {
  'background-color'?: string;
  'line-height'?: number | string;
  [key: `-${string}`]: string | number | undefined;
}

it('forwards an optional native style through variants and one-off styles', () => {
  const css = createCss({});
  const alert = css.compose({ variants: { tone: { info: {} } } });
  const props: { className?: string; style?: CamelCaseStyle; id: string } = {
    id: 'notice',
    className: 'custom',
    style: { backgroundColor: 'red', lineHeight: 1.5 },
  };

  expect(alert({ tone: 'info' }, props)).toEqual(['custom', props.style]);
  expect(css({}, props.style).style).toEqual(props.style);
  expect(css({}, false, props.style).style).toEqual(props.style);
});

it('forwards hyphenated style objects after narrowing out CSS strings', () => {
  const css = createCss({}, { classProp: 'class' });
  const box = css.compose({});
  const props: { class?: string; style?: HyphenatedStyle | string } = {
    class: 'custom',
    style: { 'background-color': 'red', 'line-height': 1.5 },
  };

  const { style } = props;
  if (typeof style === 'string') throw new Error('Expected a style object');
  expect(box({ ...props, style })).toEqual(['custom', style]);
  expect(css({}, style).style).toEqual(style);
});

it('keeps authored styles and variant selections checked', () => {
  const css = createCss({});
  const button = css.compose({ variants: { size: { sm: {} } } });
  const style: CamelCaseStyle = { backgroundColor: 'red' };

  // @ts-expect-error A native style is only supported as a trailing override.
  css(style);
  // @ts-expect-error Authored properties must use Tokenami syntax.
  css({ backgroundColor: 'red' });
  // @ts-expect-error An inline override is still checked.
  css({}, { 'background-color': 'red' });
  // @ts-expect-error Forwarding cannot hide errors in earlier styles.
  css({}, { backgroundColor: 'red' }, style);
  // @ts-expect-error The final override must still use valid Tokenami values.
  css({}, { '--display': 123 });
  // @ts-expect-error Component definitions only accept Tokenami properties.
  css.compose({ backgroundColor: 'red' });
  // @ts-expect-error Forwarded props do not change variant selection.
  button({ size: 'lg' }, { style });
  // @ts-expect-error CSS strings cannot be merged as style objects.
  css({}, 'color: red');
  // @ts-expect-error Composed styles also require object styles.
  button({}, { style: 'color: red' });
});
