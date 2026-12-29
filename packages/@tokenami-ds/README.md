# @tokenami/ds

The official design system for Tokenami. You can use it as a starting point for your project or as a reference for building your own.

## Getting started

Install using your package manager of choice:

```sh
npm install @tokenami/ds
```

Call `dsConfig()` inside your `tokenami.config.js` function to inherit the design system defaults:

```tsx
import dsConfig from '@tokenami/ds';
import { createConfig } from '@tokenami/css';

export default () =>
  createConfig({
    include: ['./app/**/*.{ts,tsx}'],
    output: 'tokenami.css',
    system: dsConfig().system,
  });
```

Import the aliases separately to use shortcuts like `--p` and `--px`.

```ts
import { aliases } from '@tokenami/ds';
import { createCss } from '@tokenami/css';

export const css = createCss({ aliases });
```

If you add your own aliases, spread the design system’s aliases last so they take precedence, as in the [design system example](../../examples/design-system/src/aliases.ts). Pass the merged map to both `createConfig` and `createCss`.

## Theme selector

Use a `data-theme` attribute to apply the appropriate light or dark theme to your elements. Otherwise, it will apply the `light` theme by default to the `:root` selector.

## Grid

Spacing is based on a 4px grid using `rem` units. The `rem` value is calculated based on a `16px` base font size.

Using numeric values for grid properties such as `padding` and `margin` will result in multiples of this grid being applied. For instance, `--padding: 2` will add `8px` (`0.5rem`) padding to your element.

## Fluid spacing and font sizes

Use the fluid spacing and font size tokens to create responsive designs without micromanaging breakpoints. The [utopia guide](https://utopia.fyi/) is a great resource for understanding the concepts behind these tokens.

### Spacing

Use the `--fluid-<property-type>-clamp_<breakpoint-range>` toggle token to apply fluid spacing.

The following example will apply `8px` (`0.5rem`) padding to your element at the smallest breakpoint, and `16px` (`1rem`) padding at the largest breakpoint.

```tsx
css({
  '--padding': 'var(--fluid-p-clamp_min-max)',
  '--fluid-p-min': 2,
  '--fluid-p-max': 4,
});
```

Adjust the breakpoints for fluid spacings by updating the breakpoint range:

```diff
css({
- '--padding': 'var(--fluid-p-clamp_min-max)',
+ '--padding': 'var(--fluid-p-clamp_sm-md)',
  '--fluid-p-min': 2,
  '--fluid-p-max': 4,
});
```

This will clamp the minimum padding at the small breakpoint, and the maximum padding at the medium breakpoint.

### Font sizes

Fluid font sizes accept fluid tokens:

```tsx
css({
  '--font-size': 'var(--fluid-text-size-clamp_min-max)',
  '--fluid-text-size-min': 'var(--fluid-text-size_xs)',
  '--fluid-text-size-max': 'var(--fluid-text-size_lg)',
});
```

This will mean a font size that scales between `12px` (`0.75rem`) and `18px` (`1.125rem`) from smallest to largest breakpoints.

## Radix UI Colours

The design system uses [Radix UI P3 colours](https://www.radix-ui.com/colors) and includes fallbacks for browsers/displays that don't support P3 colours.

A powerful feature of this palette is dark mode by default when applying the appropriate steps in the scale to each use case. Find out more about [how to use the Radix palette](https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale) on their website.

### Colour space

Use the `--color-space` property to change the colour space for the colours in your application. It defaults to `srgb`.

```tsx
<body {...css({ '--color-space': 'oklch' })}></body>
```

### Gradients

Use the `--gradient_to-[t|r|b|l|tr|tl|br|bl]` tokens along with the `--gradient-from` and `--gradient-to` custom properties to apply gradients.

```tsx
css({
  '--background-image': 'var(--gradient_to-b)',
  '--gradient-from': 'var(--color_crimson9)',
  '--gradient-to': 'var(--color_green10)',
});
```

The gradients respect the colour space set by the `--color-space` property.

### Opacity, tint, and shade

Use the `--mix-<property-type>-[tint|shade|opacity]` toggle tokens along with the `--mix-<property-type>-color` and `--mix-<property-type>-percent` custom properties to add opacity, tint or shade to your colours.

```tsx
css({
  '--background-color': 'var(--mix-bg_opacity)',
  '--mix-bg-color': 'var(--color_violet11)', // the colour to apply the opacity, tint or shade to
  '--mix-bg-percent': 50, // bg will be 50% opacity
});
```

## Right-to-left support

The design system includes right-to-left support out of the box. This means that directional properties like `padding-left` become `padding-inline-start`, and `padding-right` becomes `padding-inline-end`. If you'd like to disable this, remove the respective aliases from your config.
