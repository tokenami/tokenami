# Tokenami guide

- [Setup](#setup): [Vite](#vite), [CLI](#cli), [TypeScript and editor](#typescript-and-editor)
- [Styling](#styling): [Syntax](#syntax), [Why CSS variables?](#why-css-variables), [One-off styles](#one-off-styles), [Components](#components), [Variants](#variants), [Overrides](#overrides), [Extending styles](#extending-styles)
- [Theming](#theming): [Multiple themes](#multiple-themes), [Grid values](#grid-values), [Arbitrary values](#arbitrary-values), [Animation](#animation), [Global styles](#global-styles)
- [Selectors and queries](#selectors-and-queries): [Named selectors](#named-selectors), [Arbitrary selectors](#arbitrary-selectors), [Breakpoints and queries](#breakpoints-and-queries)
- [Design systems](#design-systems): [Official system](#official-system), [Build your own](#build-your-own)
- [Advanced](#advanced): [Aliases](#aliases), [createCss](#createcss), [Property mappings](#property-mappings), [Custom properties](#custom-properties), [Renaming compose](#renaming-compose), [Splitting CSS](#splitting-css)
- [TypeScript](#typescript): [Utility types](#utility-types), [CI setup](#ci-setup), [Custom config path](#custom-config-path)
- [Support](#support): [Browsers](#browsers), [Frameworks](#frameworks), [Editors](#editors)

## Setup

Start from the [Vite starter](https://github.com/tokenami/tokenami-vite), or add Tokenami to an existing project with [Vite](#vite) or the [CLI](#cli).

`@tokenami/css` includes a [~2.8kB](https://bundlephobia.com/package/@tokenami/css) helper for composing styles and overrides. It doesn't generate or inject CSS.

### Vite

1. Install the packages and create your config.

   ```sh
   npm install -D tokenami @tokenami/unplugin && npm install @tokenami/css
   npx tokenami init
   ```

2. Set up [TypeScript and your editor](#typescript-and-editor).

3. Add the plugin.

   ```ts
   // vite.config.ts
   import * as tokenami from '@tokenami/unplugin';
   import { defineConfig } from 'vite';

   export default defineConfig({
     plugins: [tokenami.vite()],
   });
   ```

4. Import the stylesheet set by `output` in your Tokenami config.

   ```ts
   // src/main.ts
   import '../tokenami.css';
   ```

The plugin only supports Vite for now. Use the CLI with other bundlers, or [open an issue](https://github.com/tokenami/tokenami/issues) if you need a plugin for yours.

### CLI

1. Install the packages and create your config.

   ```sh
   npm install -D tokenami && npm install @tokenami/css
   npx tokenami init
   ```

2. Set up [TypeScript and your editor](#typescript-and-editor).

3. Set `output` in your Tokenami config to a file your app can serve, such as `'public/styles.css'`, then start the watcher.

   ```sh
   npx tokenami --watch
   ```

4. Add the stylesheet to your document's `<head>`.

   ```html
   <link rel="stylesheet" href="/styles.css" />
   ```

### TypeScript and editor

Add the types and plugin to your `tsconfig.json` or `jsconfig.json`:

```json
{
  "include": [".tokenami/tokenami.env.d.ts", "src"],
  "compilerOptions": {
    "plugins": [{ "name": "tokenami" }]
  }
}
```

Make sure your editor uses the [workspace version of TypeScript](https://code.visualstudio.com/docs/typescript/typescript-compiling#_using-the-workspace-version-of-typescript).

#### String completions

VS Code doesn't suggest completions inside strings by default, so Tokenami can't update its suggestions as you type. Turn them on in `.vscode/settings.json`:

```json
{
  "editor.quickSuggestions": {
    "strings": true
  }
}
```

| Before                                                                                                                     | After                                                                                                                   |
| -------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| ![Suggestions without string completions](https://github.com/user-attachments/assets/9b99edb4-dec0-402e-99c9-671525332ccf) | ![Suggestions with string completions](https://github.com/user-attachments/assets/ad2ed719-c2ca-4929-902d-5fdf5142468b) |

## Styling

Use `css` for one-off styles and utilities, and `css.compose` for reusable components.

### Syntax

| Style                                          | Write                |
| ---------------------------------------------- | -------------------- |
| A CSS property                                 | `--padding`          |
| With a selector                                | `--hover_padding`    |
| With a breakpoint                              | `--md_padding`       |
| With both                                      | `--md_hover_padding` |
| A [custom property](#custom-properties)        | `--gradient-from`    |
| A plain CSS variable that Tokenami won't touch | `---my-variable`     |

You don't have to type the whole name. Start with `bord` and your editor will suggest the property.

### Why CSS variables?

Inline styles can take any value, but they can't handle hover states or breakpoints. Utility classes can, but the build has to see every value up front.

CSS variables give you both. The value stays on the element, and the stylesheet decides when it applies.

```tsx
<a {...css({ '--hover_color': accent })}>Read the docs</a>
```

Tokenami generates something like this:

```html
<a class="t34ni" style="--hover_color: tomato">Read the docs</a>
```

```css
.t34ni:hover {
  color: var(--hover_color);
}
```

- **Values can come from anywhere.** Use props, state or data from an API. The build only needs to know the property, not the value.
- **New values don't add CSS.** `'--gap': 2` and `'--gap': 4` share one `gap: var(--gap)` rule, so your stylesheet doesn't grow with every new value.
- **Overrides just work.** Styles are objects, so later values replace earlier ones. A later `--padding` replaces an earlier `--padding-left` too, with no class names to untangle.
- **DevTools stays readable.** You see the same property names you wrote, and can edit their values on the element.

Setting every value inline would bloat your markup, so `css.compose` moves a component's default values into a shared class. Only variants and overrides stay inline.

### One-off styles

```tsx
<div {...css({ '--display': 'flex', '--justify-content': 'flex-end', '--gap': 2 })}>
  <Button>Cancel</Button>
  <Button>Save</Button>
</div>
```

To combine styles, pass them as separate arguments. Later values win.

```tsx
const layout = { '--display': 'grid', '--gap': 2 } as const;
<div {...css(layout, { '--gap': 4 })} />;
```

Use literal property names. Computed keys and object spreads inside style objects aren't supported.

### Components

Pass props to your composed function to merge the caller's classes and styles.

```tsx
const button = css.compose({
  '--padding': 4,
  '--background': 'var(--color_primary)',
  '--hover_background': 'var(--color_primary-dark)',
});

function Button(props) {
  const [className, style] = button(props);
  return <button {...props} className={className} style={style} />;
}
```

### Variants

Use `variants` for recurring choices like size, colour or emphasis.

```tsx
const card = css.compose({
  '--border-radius': 'var(--radii_rounded)',

  variants: {
    tone: {
      blue: { '--background-color': 'var(--color_blue)' },
      green: { '--background-color': 'var(--color_green)' },
    },
    emphasised: {
      true: { '--outline': '2px solid', '--outline-offset': '2px' },
    },
  },
});
```

Pass your variants first, then the remaining props.

```tsx
function Card({ tone = 'blue', emphasised = false, ...props }) {
  const [className, style] = card({ tone, emphasised }, props);
  return <div {...props} className={className} style={style} />;
}
```

See [`Variants`](#variants-type) to type these props.

### Overrides

Use the `style` prop to override a single instance. See [`TokenamiStyle`](#tokenamistyle) to type it.

```tsx
<Button style={{ '--margin-left': 'auto', '--padding-inline': 6 }}>Save playlist</Button>
```

### Extending styles

Use `includes` to reuse component styles and utilities.

```tsx
const focusable = css({
  '--focus_outline': 'var(--line_ring)',
  '--outline-offset': 'var(--offset_ring)',
});

const tomatoButton = css.compose({
  includes: [button, focusable],
  '--background': 'tomato',
});
```

## Theming

`npx tokenami init` creates `.tokenami/tokenami.config` with a default grid, breakpoints, selectors and property mappings. Add your theme to it. Name the groups and tokens however you like. These names become CSS variables, such as `var(--color_sky-500)`.

```ts
import { createConfig } from '@tokenami/css';

export default () =>
  createConfig({
    include: ['./src/**/*.{ts,tsx}'],
    output: 'tokenami.css',
    system: {
      themeSelector: (mode) => (mode === 'root' ? ':root' : `.theme-${mode}`),
      theme: {
        color: {
          'slate-100': '#f1f5f9',
          'slate-700': '#334155',
          'sky-500': '#0ea5e9',
        },
        radii: {
          rounded: '10px',
          circle: '9999px',
        },
      },
    },
  });
```

Want to skip this step? Use the [official design system](#official-system).

The remaining config examples only show the relevant options.

### Multiple themes

Add each theme to `modes`, and shared tokens to `root`.

```ts
createConfig({
  system: {
    theme: {
      modes: {
        light: { color: { primary: '#f1f5f9' } },
        dark: { color: { primary: '#0ea5e9' } },
      },
      root: {
        radii: { rounded: '10px' },
      },
    },
  },
});
```

With the `themeSelector` above, this creates `.theme-light` and `.theme-dark` classes. Add one to your page to set its theme, or use a different selector:

```ts
createConfig({
  system: {
    themeSelector: (mode) => (mode === 'root' ? ':root' : `[data-theme=${mode}]`),
  },
});
```

### Grid values

Numbers passed to properties like padding and margin are multiplied by your grid. The generated config uses `0.25rem`, so `'--padding': 2` gives `0.5rem`.

```ts
createConfig({
  system: { grid: '10px' },
});
```

### Arbitrary values

Use any CSS value when you need to step outside your theme.

```tsx
<div {...css({ '--padding': '20px' })} />
```

Enable strict mode to prevent this for properties configured in your design system.

```ts
createConfig({ strict: true });
```

### Animation

Add keyframes to your config and reference them in your theme.

```ts
createConfig({
  system: {
    keyframes: {
      wiggle: {
        '0%, 100%': { transform: 'rotate(-3deg)' },
        '50%': { transform: 'rotate(3deg)' },
      },
    },
    theme: {
      anim: { wiggle: 'wiggle 1s ease-in-out infinite' },
    },
  },
});
```

```tsx
const notification = css.compose({ '--animation': 'var(--anim_wiggle)' });
```

### Global styles

```ts
createConfig({
  system: {
    globalStyles: {
      '*, *::before, *::after': { boxSizing: 'border-box' },
      body: { fontFamily: 'system-ui, sans-serif', margin: 0 },
    },
  },
});
```

## Selectors and queries

### Named selectors

Name reusable selectors in your config, using `&` for the current element. The generated config includes [common selectors](./packages/@tokenami-node/stubs/tokenami.config.ts) to get you started.

```ts
createConfig({
  system: {
    selectors: {
      'parent-hover': ['@media (hover: hover) and (pointer: fine)', '.parent:hover > &'],
      hover: ['@media (hover: hover) and (pointer: fine)', '&:not(:disabled):hover'],
      focus: '&:focus',
    },
  },
});
```

```tsx
<button
  {...css({ '--hover_color': 'var(--color_slate-700)', '--focus_color': 'var(--color_sky-500)' })}
>
  Preview
</button>
```

Tokenami flattens the specificity of named selectors. When two set the same property at the same breakpoint, the one defined later in your config wins. Here, a focused button keeps its focus colour when you hover over it.

For styles that depend on another element, name the relationship and state. With `parent-hover`, any direct child can respond to a parent with the `parent` class, so you don't need a selector for each component.

```tsx
<article className="card parent">
  <span {...css({ '--parent-hover_color': 'var(--color_sky-500)' })}>Edit</span>
</article>
```

Keep separate selectors when the class changes the meaning of the rule, such as `.dark:hover &` and `.light:hover &`.

### Arbitrary selectors

Write one-off selectors directly in a property name. Wrap them in braces, using `&` for the current element and `_` for a space.

```tsx
<article {...css({ '--{&_em}_color': 'var(--color_sky-500)' })} />
```

If a matching named selector exists, the TypeScript plugin will show an error and suggest a quick fix. If you find yourself repeating an arbitrary selector, consider naming it in your config.

At the same breakpoint, arbitrary selectors take priority over named ones. Among arbitrary selectors, the most specific wins. Ties go to the last in alphabetical order.

### Breakpoints and queries

Use `queries` for breakpoints, container sizes, motion preferences and other media features.

```ts
createConfig({
  system: {
    queries: {
      md: '@media (min-width: 700px)',
      'md-self': '@container (min-width: 400px)',
      'motion-safe': '@media (prefers-reduced-motion: no-preference)',
    },
  },
});
```

Put the query first, followed by an optional selector and the property.

```tsx
<div
  {...css({
    '--padding': 2,
    '--md_padding': 4, // Medium viewport
    '--md-self_padding': 8, // Medium container
    '--motion-safe_hover_transform': 'scale(1.05)', // Hover, unless reduced motion is preferred
  })}
/>
```

A property accepts at most one query and one selector. If a name is in both `queries` and `selectors`, it's a query on its own or in the first position, and a selector in the second. For example, `@tokenami/ds` defines `motion-safe` in both:

- `--motion-safe_animation` uses the query.
- `--motion-safe_hover_animation` uses the query with the hover selector.
- `--md_motion-safe_animation` uses the `md` query with the `motion-safe` selector.

## Design systems

### Official system

[`@tokenami/ds`](./packages/@tokenami-ds/README.md) includes:

- A global reset based on [Tailwind's Preflight](https://github.com/tailwindlabs/tailwindcss/blob/next/packages/tailwindcss/preflight.css)
- [Radix UI colours](https://www.radix-ui.com/colors) with automatic dark mode
- [Fluid spacing and font sizes](https://utopia.fyi/)
- Right-to-left support, so `padding-left` becomes `padding-inline-start`
- Short aliases, such as `--p` for padding

### Build your own

Everything in `system` can be shared between projects. Other settings only apply to the project that defines them.

```ts
// .tokenami/tokenami.config.ts
import { createConfig } from '@tokenami/css';
import { aliases } from '../src/aliases';

export default () =>
  createConfig({
    include: ['./src/**/*.{ts,tsx}'],
    output: 'dist/tokenami.css',
    system: {
      themeSelector: () => ':root',
      theme: { color: { accent: 'rebeccapurple' } },
      aliases,
    },
  });
```

Export the config and its [aliases](#aliases) from your package.

```ts
// src/index.ts
export { aliases } from './aliases';
export { default as designSystem } from '../.tokenami/tokenami.config';
```

In your app, pass the design system's `system` to your own config, or spread it to make changes. Add the published stylesheet to `include`.

```ts
import { designSystem, aliases as dsAliases } from '@acme/design-system';
import { createConfig, type Aliases } from '@tokenami/css';

export const aliases = {
  gutter: ['column-gap'],
  ...dsAliases,
} satisfies Aliases;

export default () =>
  createConfig({
    include: ['./app/**/*.{ts,tsx}', 'node_modules/@acme/design-system/tokenami.css'],
    output: 'tokenami.css',
    system: { ...designSystem().system, aliases },
  });
```

Import only the app's generated stylesheet. If the app doesn't use Tokenami, load the design system's stylesheet before the app's CSS.

## Advanced

### Aliases

Aliases give one or more properties a shorter name.

```ts
// .tokenami/tokenami.config.ts
import { createConfig, type Aliases } from '@tokenami/css';

export const aliases = {
  p: ['padding'],
  px: ['padding-inline'],
  size: ['width', 'height'],
} satisfies Aliases;

export default () =>
  createConfig({
    // ...
    system: {
      // ...
      aliases,
    },
  });
```

Pass the same aliases to [`createCss`](#createcss), then use them like any other property.

```tsx
<div {...css({ '--p': 4, '--px': 2, '--size': '100%' })} />
```

### createCss

Create your own `css` utility to use aliases. Pass only the aliases, not your whole config.

```ts
// css.ts
import { createCss } from '@tokenami/css';
import { aliases } from '../.tokenami/tokenami.config';

export const css = createCss({ aliases });
```

Always import `css` from this file. Styles created before `createCss` runs won't use your aliases.

If your framework uses `class` instead of `className`, set `classProp`. To set options without changing existing aliases, pass `null` as the first argument.

```ts
export const css = createCss({ aliases }, { classProp: 'class' });
```

### Property mappings

The generated config maps properties to [theme keys](./packages/@tokenami-node/stubs/tokenami.config.ts). For example, `--border-color` accepts `color` tokens and `--padding` accepts grid values. Use `properties` to change these mappings.

```ts
createConfig({
  system: {
    theme: {
      container: { half: '50%', full: '100%' },
      pet: { cat: '"🐱"', dog: '"🐶"' },
    },
    properties: {
      width: ['grid', 'container'],
      content: ['pet'],
    },
  },
});
```

```tsx
css({ '--width': 'var(--container_half)' }); // Works ✅
css({ '--content': 'var(--pet_cat)' }); // Works ✅
css({ '--content': 'var(--container_half)' }); // Error ❌
```

### Custom properties

Use `customProperties` to create your own properties and choose which tokens they accept. Here, components can set both ends of a gradient with colour tokens.

```ts
createConfig({
  system: {
    queries: { md: '@media (min-width: 700px)' },
    theme: {
      color: { primary: '#f1f5f9', secondary: '#334155', accent: '#0ea5e9' },
      gradient: {
        radial: 'radial-gradient(circle at top, var(--gradient-from), var(--gradient-to) 80%)',
      },
    },
    properties: { 'background-image': ['gradient'] },
    customProperties: {
      'gradient-from': ['color'],
      'gradient-to': ['color'],
    },
  },
});
```

```tsx
<h1
  {...css({
    '--background-image': 'var(--gradient_radial)',
    '--gradient-from': 'var(--color_primary)',
    '--gradient-to': 'var(--color_secondary)',
    '--md_gradient-from': 'var(--color_accent)', // Changes the first colour at 700px
  })}
>
  Welcome
</h1>
```

### Renaming compose

If you alias `css.compose`, add the new name to `composeFunctions` so Tokenami can extract its styles. Each regex matches the full function name.

```ts
createConfig({
  composeFunctions: ['styled', 'tokenami\\.compose'],
});
```

### Splitting CSS

Use `split` when part of your app has many styles that other pages don't need. For small apps, one stylesheet is usually smaller.

Keep all source files in `include` and choose a subset for each additional stylesheet. Paths are relative to the project root.

```ts
createConfig({
  include: ['src/**/*.{ts,tsx}'],
  output: 'styles/base.css',
  split: [{ include: ['src/dashboard/**'], output: 'styles/dashboard.css' }],
});
```

Import `base.css` in your app's entry file and `dashboard.css` in the dashboard's.

## TypeScript

### Utility types

#### `Variants` type

Adds a composed function's variants to your component props.

```tsx
import { type Variants } from '@tokenami/css';

interface CardProps extends React.ComponentProps<'div'>, Variants<typeof card> {}
```

#### `TokenamiStyle`

Lets a component's `style` prop accept Tokenami properties.

```tsx
import { type TokenamiStyle } from '@tokenami/css';

interface ButtonProps extends TokenamiStyle<React.ComponentProps<'button'>> {}
```

#### `TokenValue`

Checks theme references in places that accept any string, such as SVG attributes.

```tsx
import { type TokenValue } from '@tokenami/css';

function Dot({ fill = 'var(--color_slate-700)' }: { fill?: TokenValue<'color'> }) {
  return <circle cx="8" cy="8" r="6" fill={fill} />;
}
```

### CI setup

Tokenami widens its types during development for better performance, so `tsc` alone can miss styling errors. Run both commands from the project root:

```sh
tokenami check && tsc --noEmit
```

`tokenami check` validates your config and the source files matched by its `include` and `exclude` patterns, relative to the working directory. Passing `--config` selects a config file without changing that directory.

For an intentional exception, put `// tokenami-ignore-next-line` immediately above the line. This suppresses Tokenami's own errors and warnings, but not TypeScript's.

### Custom config path

The TypeScript plugin looks for `.tokenami/tokenami.config.{js,ts,cjs,mjs}` in your project directory. To use a different path, set `configPath` relative to your `tsconfig.json` or `jsconfig.json`.

```json
{
  "include": ["../../.tokenami/tokenami.env.d.ts", "src"],
  "compilerOptions": {
    "plugins": [{ "name": "tokenami", "configPath": "../../.tokenami/tokenami.config.ts" }]
  }
}
```

The plugin still resolves `include` and `exclude` from the TypeScript project directory.

## Support

### Browsers

Tokenami needs [cascade layers](https://developer.mozilla.org/en-US/docs/Learn/CSS/Building_blocks/Cascade_layers), so it supports:

| Chrome | Edge | Firefox | Safari | iOS Safari | Opera |
| ------ | ---- | ------- | ------ | ---------- | ----- |
| 99+    | 99+  | 97+     | 15.4+  | 15.4+      | 86+   |

You can use [Browserslist](https://browsersl.ist/) to add vendor prefixes to properties, but [not yet to values](https://github.com/tokenami/tokenami/issues/103). It won't add support for older browsers. If you're unsure what to target, use `"browserslist": ["supports css-cascade-layers"]`.

### Frameworks

React, Preact, Vue, SolidJS and Qwik, with more planned.

### Editors

[VS Code](https://code.visualstudio.com/), [Cursor](https://www.cursor.com/), [Windsurf](https://windsurf.com/) and [Zed](https://zed.dev/).

Need help? Join us on [Discord](https://discord.gg/CAU4HNR4XK).
