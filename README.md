![image](https://github.com/user-attachments/assets/73712e13-2af9-46c4-a3df-48590cbb4c8a)

<div align="center">
  <h3>CSS-in-JS Reinvented for Portable, Type-Safe Design Systems</h3>
  <p>
    A modern approach to <a href="https://css-tricks.com/just-in-time-css/">just-in-time</a> CSS using atomic CSS variables—<strong>no bundler required</strong>.
  </p>

  <img src="https://github.com/tokenami/tokenami/assets/175330/8cdfcdf8-05da-4096-8e0b-5645e1b329e5" alt="React support" width="40" />
  <img src="https://github.com/preactjs.png" alt="Preact support" width="40" />
  <img src="https://github.com/vuejs.png" alt="Vue support" width="40" />
  <img src="https://github.com/solidjs.png" alt="SolidJS support" width="40" />
  <img src="https://github.com/qwikdev.png" alt="Qwik support" width="40" />

</div>

> [!Warning]
> Tokenami is still in early development. You might find bugs or missing features. Before reporting issues, please check our [existing issues](https://github.com/tokenami/tokenami/issues) first.

## Contents

- [Installation](#user-content-installation)
- [Get started](#user-content-get-started)
- [Introduction](#user-content-introduction)
  - [Why Tokenami?](#user-content-why-tokenami)
  - [Why CSS variables?](#user-content-why-css-variables)
- [Core concepts](#user-content-core-concepts)
  - [Theming](#user-content-theming)
  - [Grid values](#user-content-grid-values)
  - [Named selectors](#user-content-named-selectors)
  - [Arbitrary selectors](#user-content-arbitrary-selectors)
  - [Arbitrary values](#user-content-arbitrary-values)
- [Styling](#user-content-styling)
  - [Components](#user-content-components)
    - [Variants](#user-content-variants)
    - [Overrides](#user-content-overrides)
    - [Extending styles](#user-content-extending-styles)
  - [One-off styles](#user-content-one-off-styles)
  - [createCss](#user-content-createcss)
- [Design systems](#user-content-design-systems)
  - [Using the official system](#user-content-using-the-official-system)
  - [Building your own system](#user-content-building-your-own-system)
  - [Global styles](#user-content-global-styles)
  - [Breakpoints and queries](#user-content-breakpoints-and-queries)
  - [Animation](#user-content-animation)
- [Advanced usage](#user-content-advanced-usage)
  - [Property aliases](#user-content-property-aliases)
  - [Theming properties](#user-content-theming-properties)
  - [Custom properties](#user-content-custom-properties)
  - [Custom compose functions](#user-content-custom-compose-functions)
  - [Splitting stylesheets](#user-content-splitting-stylesheets)
- [TypeScript integration](#user-content-typescript-integration)
  - [Utility types](#user-content-utility-types)
  - [CI setup](#user-content-ci-setup)
- [Troubleshooting](#user-content-troubleshooting)
  - [Enable string completions](#user-content-enable-string-completions)
  - [Supported libraries](#user-content-supported-libraries)
  - [Supported browsers](#user-content-supported-browsers)
  - [Supported editors](#user-content-supported-editors)
  - [Browserslist](#user-content-browserslist)
- [Community](#user-content-community)
  - [Contributing](#user-content-contributing)
  - [Contributors](#user-content-contributors)
  - [Credits](#user-content-credits)

## Installation

Jump right in with our [Vite starter](https://github.com/tokenami/tokenami-vite), or configure your own project. Tokenami generates static styles, provides a lightweight [~2.8kB](https://bundlephobia.com/package/@tokenami/css) utility for specificity-safe style composition, and includes a TypeScript plugin to enhance the developer experience.

<details>
<summary>Using Vite</summary>

#### 1. Install packages

```sh
npm install -D tokenami @tokenami/unplugin && npm install @tokenami/css
```

#### 2. Initialise your project

```sh
npx tokenami init
```

#### 3. Configure TypeScript (`tsconfig.json` or `jsconfig.json`)

```json
{
  "include": [".tokenami/tokenami.env.d.ts", "src"],
  "compilerOptions": {
    "plugins": [{ "name": "tokenami" }]
  }
}
```

- Make sure your editor uses the workspace TypeScript version (see [VS Code docs](https://code.visualstudio.com/docs/typescript/typescript-compiling#_using-the-workspace-version-of-typescript)).
- For VS Code–based editors, [enable string suggestions](#user-content-enable-string-completions).

#### 4. Add the Vite plugin

```ts
import * as tokenami from '@tokenami/unplugin';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [tokenami.vite()],
});
```

#### 5. Import the generated stylesheet

Import the stylesheet specified by `output` in your app’s entry file.

```ts
// src/main.ts
import '../tokenami.css';
```

Only Vite is supported for now. For other bundlers and frameworks, use the CLI setup instead, or feel free to open a GitHub issue if plugin support for another tool is something you need.

</details>

<details>
<summary>Using CLI</summary>

#### 1. Install packages

```sh
npm install -D tokenami && npm install @tokenami/css
```

#### 2. Initialise your project

```sh
npx tokenami init
```

#### 3. Configure TypeScript (`tsconfig.json` or `jsconfig.json`)

```json
{
  "include": [".tokenami/tokenami.env.d.ts", "src"],
  "compilerOptions": {
    "plugins": [{ "name": "tokenami" }]
  }
}
```

- Make sure your editor uses the workspace TypeScript version (see [VS Code docs](https://code.visualstudio.com/docs/typescript/typescript-compiling#_using-the-workspace-version-of-typescript)).
- For VS Code–based editors, [enable string suggestions](#user-content-enable-string-completions).

#### 4. Start the Tokenami CLI build process

If your app serves static files from `public`, set `output` to
`'public/styles.css'` in your Tokenami config before starting the watcher.

```sh
npx tokenami --watch
```

#### 5. Reference the generated CSS file

Add the generated CSS file to the `<head>` of your document:

```html
<link rel="stylesheet" href="/styles.css" />
```

</details>

## Get started

```tsx
import { css, type Variants } from '@tokenami/css';

type ButtonVariants = Variants<typeof button>;
type ButtonElementProps = React.ComponentProps<'button'>;
interface ButtonProps extends ButtonElementProps, ButtonVariants {}

function Button({ size = 'default', ...props }: ButtonProps) {
  const [className, style] = button({ size }, props);
  return <button {...props} className={className} style={style} />;
}

const button = css.compose({
  '--display': 'flex',
  '--align-items': 'center',
  '--justify-content': 'center',
  '--background-color': 'var(--color_gray5)',
  '--color': 'var(--color_gray12)',
  '--gap': 0.5,

  '--hover_background-color': 'var(--color_gray6)',
  '--hover_color': 'var(--color_gray12)',

  variants: {
    size: {
      default: { '--padding-block': 1, '--padding-inline': 3 },
      medium: { '--padding-block': 2, '--padding-inline': 5 },
    },
  },
});
```

## Introduction

Tokenami isn't another design system. It's a toolkit for building your own that bridges the gap between utility-first CSS frameworks like Tailwind, and CSS-in-JS libraries.

Benefits include:

- 🏷️ **Familiar CSS syntax** — turn any CSS property into a variable (`padding` → `--padding`)
- 🎯 **Token-first workflow** — define and enforce design decisions from one config
- 💡 **Smart authoring** — autocomplete and type safety built into your editor
- ☮️ **Specificity-safe primitives** — compose styles and complex selectors without fighting the cascade
- 📦 **Streamlined output** — one variable-driven rule instead of lots of utility classes
- ⚡ **Dynamic by default** — pass token values through props, inline styles, and variants

### Why Tokenami?

Utility-first solutions (like Tailwind) and CSS-in-JS both eventually run into the same challenge: composition. As reusable styles, variants, overrides, and composition across component boundaries accumulate, ensuring styles compose predictably without cascade or specificity issues becomes increasingly difficult.

Tokenami is a styling toolkit for teams building design systems that need to scale without specificity creep. It provides first-class primitives for [component styles](#user-content-components), [utilities](#user-content-one-off-styles), [variants](#user-content-variants), [selectors](#user-content-named-selectors), and [overrides](#user-content-overrides), while keeping styles colocated with the components that use them.

It extracts what can live in the stylesheet, leaves dynamic values inline when needed, and _manages the cascade for you_. Name complex selectors in your config, then compose styles without having to think about the cascade or specificity again.

### Why CSS variables?

Tokenami uses CSS variables because they let inline styles do more than inline styles normally can.

A variable like `--padding` maps directly to the CSS property you already know. Prefixes like `--hover_color` and `--md_padding` add pseudo-classes and breakpoints. Tokenami can pass those values inline, then let the generated stylesheet handle when they apply.

Tokenami [flattens the specificity of named selectors](#user-content-named-selectors), so selector complexity does not translate into higher specificity.

And you do not have to type the whole var. Start writing `bord` and Tokenami will autocomplete the property for you.

## Core concepts

Tokenami styles follow a small naming pattern:

- Add `--` to any CSS property (`padding` → `--padding`)
- Prefix selectors with underscores (`--hover_padding`)
- Prefix breakpoints the same way (`--md_padding`)
- Combine them when needed (`--md_hover_padding`)
- Use `---` for plain CSS variables and `--` for [custom properties](#user-content-custom-properties)

### Theming

> [!Tip]
> Want to skip theme setup? Use our [official design system](https://github.com/tokenami/tokenami/blob/main/packages/@tokenami-ds/README.md) which comes with dark mode, fluid typography, RTL support, and more.

Tokenami relies on your theme to provide design system constraints. Create one in `.tokenami/tokenami.config`:

```ts
export default () =>
  createConfig({
    include: ['./src/**/*.{ts,tsx}'],
    output: 'tokenami.css',
    system: {
      theme: {
        color: {
          'slate-100': '#f1f5f9',
          'slate-700': '#334155',
          'sky-500': '#0ea5e9',
        },
        radii: {
          rounded: '10px',
          circle: '9999px',
          none: 'none',
        },
      },
    },
  });
```

Name your theme groups and tokens however you like. These names become part of your CSS variables.

#### Multiple themes

Use the `modes` key to define multiple themes. Choose any names for your modes. Tokens that are shared across themes should be placed in a `root` object:

```ts
export default () =>
  createConfig({
    include: ['./src/**/*.{ts,tsx}'],
    output: 'tokenami.css',
    system: {
      theme: {
        modes: {
          light: {
            color: {
              primary: '#f1f5f9',
              secondary: '#334155',
            },
          },
          dark: {
            color: {
              primary: '#0ea5e9',
              secondary: '#f1f5f9',
            },
          },
        },
        root: {
          radii: {
            rounded: '10px',
            circle: '9999px',
            none: 'none',
          },
        },
      },
    },
  });
```

This creates `.theme-light` and `.theme-dark` classes. Add them to your page to switch themes.

Customise the theme selector using the `themeSelector` config:

```ts
export default () =>
  createConfig({
    include: ['./src/**/*.{ts,tsx}'],
    output: 'tokenami.css',
    system: {
      themeSelector: (mode) => (mode === 'root' ? ':root' : `[data-theme=${mode}]`),
    },
  });
```

### Grid values

Tokenami uses a grid system for spacing. When you pass a number to properties like padding and margin, it multiplies that number by your grid value. For example, with a grid of `4px`, using `--padding: 2` adds `8px` of padding.

By default, the grid is set to `0.25rem`. You can change it in your config:

```ts
export default () =>
  createConfig({
    include: ['./src/**/*.{ts,tsx}'],
    output: 'tokenami.css',
    system: {
      grid: '10px',
      // ...
    },
    // ...
  });
```

### Named selectors

Named selectors are reusable CSS selectors defined in your config. Tokenami includes [common selectors](https://github.com/tokenami/tokenami/blob/main/packages/@tokenami-node/stubs/tokenami.config.ts#L38) to get you started. Use `&` for the current element.

```ts
export default () =>
  createConfig({
    include: ['./src/**/*.{ts,tsx}'],
    output: 'tokenami.css',
    system: {
      selectors: {
        'parent-hover': ['@media (hover: hover) and (pointer: fine)', '.parent:hover > &'],
        hover: ['@media (hover: hover) and (pointer: fine)', '&:not(:disabled):hover'],
        focus: '&:focus',
      },
    },
  });
```

Prefix the property with the selector name and an underscore.

```tsx
<button
  {...css({
    '--focus_color': 'var(--color_primary)',
    '--hover_color': 'var(--color_neutral-800)',
  })}
>
  Preview
</button>
```

When two named selectors set the same property at the same breakpoint, the one defined later in your config wins. In the example above, `focus` comes after `hover` in the config, so a focused button keeps its focus colour when you hover over it.

For styles that depend on another element, name the selector after the relationship and state. Suppose a card and a panel both change the colour of a direct child on hover. You can replace `.card:hover > &` and `.panel:hover > &` with the `parent-hover` selector above by adding the same class to both parents.

```tsx
<article className="card parent">
  <span {...css({ '--parent-hover_color': 'var(--color_primary)' })}>Edit</span>
</article>
<section className="panel parent">
  <span {...css({ '--parent-hover_color': 'var(--color_primary)' })}>Close</span>
</section>
```

Keep separate selectors when the class changes the meaning of the rule. For example, `.dark:hover &` and `.light:hover &` can apply different colours for each theme. Keep highly specific one-off relationships inline as [arbitrary selectors](#user-content-arbitrary-selectors).

### Arbitrary selectors

Arbitrary selectors are one-off CSS selectors written directly in a property name. Wrap the selector in braces, using `&` for the current element and `_` for a space.

```tsx
<article {...css({ '--{&_em}_color': 'var(--color_primary)' })} />
```

Prefer a [named selector](#user-content-named-selectors) when one exists. The TypeScript plugin will error and suggest a quick fix. If you find yourself repeating an arbitrary selector across components, consider adding it to your config.

At the same breakpoint, arbitrary selectors take priority over named selectors. Among arbitrary selectors, the most specific wins. Ties go to the last selector in alphabetical order.

### Arbitrary values

You can use one-off inline CSS values anywhere you need to step outside your theme.

```tsx
<div {...css({ '--padding': '20px' })} />
```

If you want TypeScript to prevent arbitrary values for properties configured in your design system, enable strict mode:

```ts
export default () =>
  createConfig({
    strict: true,
    // ...
  });
```

## Styling

Use `css.compose` for reusable components and `css` for one-off styles and utilities.

### Components

Pass props to your composed function to merge the caller’s classes and styles.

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

#### Variants

Use `variants` for recurring choices like size, colour or emphasis.

```tsx
const card = css.compose({
  '--border-radius': 'var(--radii_rounded)',
  '--color': 'var(--color_white)',
  '--font-size': 'var(--text-size_sm)',

  variants: {
    color: {
      blue: { '--background-color': 'var(--color_blue)' },
      green: { '--background-color': 'var(--color_green)' },
    },
    size: {
      small: { '--padding': 2 },
      large: { '--padding': 6 },
    },
    emphasised: {
      true: {
        '--outline': '2px solid',
        '--outline-color': 'var(--color_white)',
        '--outline-offset': '2px',
      },
    },
  },
});
```

Pass your variants first, then the remaining props.

```tsx
function Card({ color = 'blue', size = 'small', emphasised = false, ...props }) {
  const [className, style] = card({ color, size, emphasised }, props);
  return <div {...props} className={className} style={style} />;
}
```

#### Overrides

Use the [`style` prop](#user-content-tokenamistyle) to override styles on a single instance.

```tsx
<Button style={{ '--margin-left': 'auto', '--padding-inline': 6 }}>Save playlist</Button>
```

#### Extending styles

Use `includes` to reuse component styles and utilities.

```tsx
// Reusable focus utility
const focusable = css({
  '--focus_outline': 'var(--line_ring)',
  '--outline-offset': 'var(--offset_ring)',
});

const button = css.compose({
  '--background': 'var(--color_iris9)',
  '--color': 'var(--color_white)',
  '--padding': 4,
});

const tomatoButton = css.compose({
  includes: [button, focusable],
  '--background': 'tomato',
  '--font-weight': 'bold',
});

function TomatoButton(props) {
  const [className, style] = tomatoButton(props);
  return <button {...props} className={className} style={style} />;
}
```

### One-off styles

Use `css` for one-off styles on native elements, such as spacing a row of buttons.

```tsx
<div
  {...css({
    '--display': 'flex',
    '--align-items': 'center',
    '--justify-content': 'flex-end',
    '--gap': 2,
    '--padding': 4,
  })}
>
  <Button style={{ '--background': 'red' }}>Cancel</Button>
  <Button>Save</Button>
</div>
```

To combine styles, pass them as separate arguments. Later values win.

```tsx
const layout = { '--display': 'grid', '--gap': 2 } as const;
<div {...css(layout, { '--gap': 4 })} />;
```

Use literal property names. Computed keys and object spreads inside style objects aren’t supported.

### createCss

Pass only your [property aliases](#user-content-property-aliases) to `createCss`. To set utility options without changing existing aliases, pass `null` as the first argument.

```ts
// css.ts
import { createCss } from '@tokenami/css';
import { aliases } from '../.tokenami/tokenami.config';

export const css = createCss({ aliases });
```

Always import `css` from this file. Styles created before `createCss` runs won't use your aliases.

If your framework uses `class` instead of `className`, set `classProp` to `class`.

```ts
export const css = createCss({ aliases }, { classProp: 'class' });
```

## Design systems

Tokenami eases the friction of creating portable design systems, whether you're building your own or using our official one.

### Using the official system

Our [official design system](https://github.com/tokenami/tokenami/blob/main/packages/@tokenami-ds/README.md) comes with:

- Global reset based on [Preflight from Tailwind](https://github.com/tailwindlabs/tailwindcss/blob/next/packages/tailwindcss/preflight.css)
- [Radix UI colours](https://www.radix-ui.com/colors) with automatic dark mode
- [Fluid spacing and font sizes](https://utopia.fyi/) for responsive design
- Right-to-left support built in (`padding-left` becomes `padding-inline-start` etc.)
- Short aliases for common properties (e.g. `--p` for padding)

Follow [the `@tokenami/ds` docs](https://github.com/tokenami/tokenami/blob/main/packages/@tokenami-ds/README.md) to get started.

### Building your own system

Share your Tokenami config to reuse it in other projects. Everything in `system` is there to share. The other settings apply only to the project that defines them.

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

Export the config and its aliases from your package.

```ts
// src/index.ts
export { aliases } from './aliases';
export { default as designSystem } from '../.tokenami/tokenami.config';
```

In your app, pass the design system’s `system` to your own config, or spread it to make changes. Add the published stylesheet to `include`.

```ts
import { designSystem, aliases as dsAliases } from '@acme/design-system';
import { createConfig, type Aliases } from '@tokenami/css';

export const aliases = {
  gutter: ['column-gap'],
  ...dsAliases,
} satisfies Aliases;

export default () => {
  const ds = designSystem();
  return createConfig({
    include: ['./app/**/*.{ts,tsx}', 'node_modules/@acme/design-system/tokenami.css'],
    output: 'tokenami.css',
    system: {
      ...ds.system,
      aliases,
    },
  });
};
```

Import only the app’s generated stylesheet. If the app doesn’t use Tokenami, load the design system stylesheet before the app’s CSS.

### Global styles

Provide global styles in your config to include them as part of your design system.

```ts
export default () =>
  createConfig({
    include: ['./src/**/*.{ts,tsx}'],
    output: 'tokenami.css',
    system: {
      globalStyles: {
        '*, *::before, *::after': {
          boxSizing: 'border-box',
        },
        body: {
          fontFamily: 'system-ui, sans-serif',
          lineHeight: 1.5,
          margin: 0,
          padding: 0,
        },
      },
    },
  });
```

### Breakpoints and queries

Define breakpoints in your `queries` config. You can also use queries for container sizes, motion preferences and other media features.

```ts
export default () =>
  createConfig({
    include: ['./src/**/*.{ts,tsx}'],
    output: 'tokenami.css',
    system: {
      queries: {
        md: '@media (min-width: 700px)',
        lg: '@media (min-width: 1024px)',
        'md-self': '@container (min-width: 400px)',
        'motion-safe': '@media (prefers-reduced-motion: no-preference)',
      },
      selectors: {
        hover: '&:hover',
      },
    },
  });
```

Put the query first, followed by an optional selector and the property. Here the element scales on hover only when the user has no preference for reduced motion.

```tsx
<div
  {...css({
    '--padding': 2, // Base padding
    '--md_padding': 4, // Padding at medium breakpoint
    '--lg_padding': 6, // Padding at large breakpoint
    '--md-self_padding': 8, // Padding when container is medium
    '--motion-safe_hover_transform': 'scale(1.05)',
  })}
/>
```

A property accepts at most one query and one selector. If a name appears in both maps, Tokenami treats it as a query on its own or in the first position, and as a selector in the second position. For example, `@tokenami/ds` defines `motion-safe` in both maps.

- `--motion-safe_animation` uses the motion preference query.
- `--motion-safe_hover_animation` pairs that query with the hover selector.
- `--md_motion-safe_animation` pairs the medium viewport query with the motion preference selector.

### Animation

Add keyframes to your config and reference them in your theme:

```ts
export default () =>
  createConfig({
    include: ['./src/**/*.{ts,tsx}'],
    output: 'tokenami.css',
    system: {
      keyframes: {
        wiggle: {
          '0%, 100%': { transform: 'rotate(-3deg)' },
          '50%': { transform: 'rotate(3deg)' },
        },
      },
      theme: {
        anim: {
          wiggle: 'wiggle 1s ease-in-out infinite',
        },
      },
    },
  });
```

Use the animation:

```tsx
const notification = css.compose({
  '--animation': 'var(--anim_wiggle)',
});
```

## Advanced usage

Tokenami has some advanced features that can help you build more powerful design systems.

### Property aliases

Aliases give properties shorter names. Export them from your config and pass the same aliases to [createCss](#user-content-createcss).

```ts
// .tokenami/tokenami.config.ts
import { createConfig, type Aliases } from '@tokenami/css';

export const aliases = {
  p: ['padding'],
  px: ['padding-inline'],
  py: ['padding-block'],
  size: ['width', 'height'],
} satisfies Aliases;

export default function config() {
  return createConfig({
    include: ['./src/**/*.{ts,tsx}'],
    output: 'tokenami.css',
    system: {
      themeSelector: () => ':root',
      theme: {},
      aliases,
    },
  });
}
```

Use aliases the same way as any other Tokenami property:

```tsx
<div {...css({ '--p': 4, '--px': 2, '--size': '100%' })} />
```

### Theming properties

Tokenami maps your properties to some [default theme keys](https://github.com/tokenami/tokenami/blob/main/packages/@tokenami-node/stubs/tokenami.config.ts#L53) out of the box. For example, `--border-color` accepts tokens from your `color` theme object, while `--padding` works with your grid system. You can customise these mappings in the `properties` key:

```ts
export default () =>
  createConfig({
    include: ['./src/**/*.{ts,tsx}'],
    output: 'tokenami.css',
    system: {
      grid: '0.25rem',
      theme: {
        container: {
          half: '50%',
          full: '100%',
        },
        pet: {
          cat: '"🐱"',
          dog: '"🐶"',
        },
      },
      properties: {
        padding: ['grid'],
        width: ['grid', 'container'],
        height: ['grid', 'container'],
        content: ['pet'],
      },
    },
  });
```

With this configuration, passing `--padding: 4` would use the `grid` mapping to output `1rem` of padding. Passing `var(--container_half)` to a `content` property would error because `container` does not exist in its property config, but `var(--pet_dog)` would be allowed:

```tsx
<div
  {...css({
    '--width': 'var(--container_half)', // Works ✅
    '--content': 'var(--pet_cat)', // Works ✅
    '--content': 'var(--container_half)', // Error ❌
  })}
/>
```

### Custom properties

Use `customProperties` to create your own properties for design system features. For example, you can define `gradient-from` and `gradient-to` so components can set both ends of a gradient with colour tokens.

```ts
export default () =>
  createConfig({
    include: ['./src/**/*.{ts,tsx}'],
    output: 'tokenami.css',
    system: {
      themeSelector: () => ':root',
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

    '--md_gradient-from': 'var(--color_accent)',
  })}
>
  Welcome
</h1>
```

At 700px, `--md_gradient-from` changes the gradient's starting colour from `primary` to `accent`.

### Custom compose functions

If you alias `css.compose`, register the alias in `composeFunctions` so Tokenami can extract its styles. Each regex matches the full function name.

```ts
export default () =>
  createConfig({
    // ...
    composeFunctions: ['styled', 'tokenami\\.compose'],
  });
```

### Splitting stylesheets

Use `split` to load styles only where you need them. Keep all source files in `include`
and choose a subset for each additional stylesheet. Paths are relative to the project root.

Splitting helps when part of your app has many styles that other pages don't use. For small apps, one
stylesheet is usually smaller.

```ts
// .tokenami/tokenami.config.ts
import { createConfig } from '@tokenami/css';

export default () =>
  createConfig({
    include: ['src/**/*.{ts,tsx}'],
    output: 'styles/base.css',
    split: [{ include: ['src/dashboard/**'], output: 'styles/dashboard.css' }],
    system: {
      themeSelector: () => ':root',
      theme: {},
    },
  });
```

Import the base stylesheet in your app and the dashboard stylesheet in the dashboard entry file.

```ts
// src/main.ts
import '../styles/base.css';
```

```ts
// src/dashboard/index.ts
import '../../styles/dashboard.css';
```

## TypeScript integration

### Utility types

#### Variants

Use the `Variants` type to extend your component props with the available variants:

```tsx
import { type Variants } from '@tokenami/css';

type ButtonElementProps = React.ComponentPropsWithoutRef<'button'>;
interface ButtonProps extends ButtonElementProps, Variants<typeof button> {}
```

#### TokenamiStyle

Components defined with `css.compose` can use `TokenamiStyle` to accept overrides as Tokenami properties on their `style` prop.

```tsx
import { type TokenamiStyle, css } from '@tokenami/css';

interface ButtonProps extends TokenamiStyle<React.ComponentProps<'button'>> {}

const button = css.compose({ '--padding': 4 });

function Button(props: ButtonProps) {
  const [className, style] = button(props);
  return <button {...props} className={className} style={style} />;
}
```

Now you can pass Tokenami properties with type checking:

```tsx
<Button style={{ '--padding': 4 }} />
```

#### TokenValue

Use `TokenValue` to check theme references in places that accept any string, such as SVG attributes. With the [theme above](#theming), `TokenValue<'color'>` accepts `var(--color_slate-100)`, `var(--color_slate-700)` and `var(--color_sky-500)`.

```tsx
import type { TokenValue } from '@tokenami/css';

const ink = 'var(--color_slate-700)' satisfies TokenValue<'color'>;

function Dot({ fill = ink }: { fill?: TokenValue<'color'> }) {
  return <circle cx="8" cy="8" r="6" fill={fill} />;
}
```

### CI setup

Tokenami uses widened types during development for better performance. When you run `tsc` in the command line, it uses these widened types and won't show Tokenami type errors.

For accurate type checking in CI, run both commands from the project root:

```sh
tokenami check && tsc --noEmit
```

`tokenami check` validates your Tokenami config and the JavaScript and TypeScript source files matched by its `include` and `exclude` patterns. It resolves these patterns relative to the working directory. The `--config` option selects the config file without changing that directory.

For an intentional exception, put `// tokenami-ignore-next-line` immediately above the line that reports the error or warning. This suppresses Tokenami’s custom diagnostics on that line. TypeScript type errors are still reported.

## Troubleshooting

Common questions and how to solve them. If you need additional support or encounter any issues, Need help? Join the [Discord server](https://discord.gg/CAU4HNR4XK).

### Use a custom Tokenami config

The TypeScript plugin looks for `.tokenami/tokenami.config.{js,ts,cjs,mjs}` in your project directory. For a different name or location, set `configPath` relative to your `tsconfig.json` or `jsconfig.json`.

The plugin resolves Tokenami's `include` and `exclude` patterns from the TypeScript project directory.

```json
{
  "include": ["../../.tokenami/tokenami.env.d.ts", "src"],
  "compilerOptions": {
    "plugins": [{ "name": "tokenami", "configPath": "../../.tokenami/tokenami.config.ts" }]
  }
}
```

### Enable string completions

VS Code won't suggest completions for partial strings by default. This prevents Tokenami from updating its suggestions. To fix, add the following to `.vscode/settings.json`:

```json
{
  "editor.quickSuggestions": {
    "strings": true
  }
}
```

| BEFORE                                                                                                               | AFTER                                                                                                                |
| -------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| ![CleanShot 2024-09-08 at 14 10 10](https://github.com/user-attachments/assets/9b99edb4-dec0-402e-99c9-671525332ccf) | ![CleanShot 2024-09-08 at 14 09 43](https://github.com/user-attachments/assets/ad2ed719-c2ca-4929-902d-5fdf5142468b) |

### Supported libraries

Tokenami currently works with:

| <img src="https://github.com/tokenami/tokenami/assets/175330/8cdfcdf8-05da-4096-8e0b-5645e1b329e5" alt="" width="24" /><br/>React | <img src="https://github.com/preactjs.png" alt="" width="24" /><br />Preact | <img src="https://github.com/vuejs.png" alt="" width="24" /><br />Vue | <img src="https://github.com/solidjs.png" alt="" width="24" /><br />SolidJS | <img src="https://github.com/qwikdev.png" alt="" width="24" /><br />Qwik |
| :-------------------------------------------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------: | :-------------------------------------------------------------------: | :-------------------------------------------------------------------------: | :----------------------------------------------------------------------: |
|                                                                ✅                                                                 |                                     ✅                                      |                                  ✅                                   |                                     ✅                                      |                                    ✅                                    |

We're still in early development and plan to support more libraries in the future.

### Supported browsers

Tokenami relies on [cascade layers](https://developer.mozilla.org/en-US/docs/Learn/CSS/Building_blocks/Cascade_layers), so it works in browsers that support `@layer`:

| <img src="https://github.com/tokenami/tokenami/assets/175330/8588dacd-a77f-44ee-9111-cea6601ebc35" alt="Edge" width="24px" height="24px" /><br/>Edge | <img src="https://github.com/tokenami/tokenami/assets/175330/b2b38574-5290-44ba-bb28-87e139f8efb8" alt="Firefox" width="24px" height="24px" /><br/>Firefox | <img src="https://github.com/tokenami/tokenami/assets/175330/ae970301-390d-426e-9ea7-974267917df6" alt="Chrome" width="24px" height="24px" /><br/>Chrome | <img src="https://github.com/tokenami/tokenami/assets/175330/16c7374c-a466-4fbe-9459-44c3b30bb688" alt="Safari" width="24px" height="24px" /><br/>Safari | <img src="https://github.com/tokenami/tokenami/assets/175330/16c7374c-a466-4fbe-9459-44c3b30bb688" alt="iOS Safari" width="24px" height="24px" /><br/>iOS Safari | <img src="https://github.com/tokenami/tokenami/assets/175330/e9eaad5e-ef39-4423-ad4b-2e61c0bcc873" alt="Opera" width="24px" height="24px" /><br/>Opera |
| :--------------------------------------------------------------------------------------------------------------------------------------------------: | :--------------------------------------------------------------------------------------------------------------------------------------------------------: | :------------------------------------------------------------------------------------------------------------------------------------------------------: | :------------------------------------------------------------------------------------------------------------------------------------------------------: | :--------------------------------------------------------------------------------------------------------------------------------------------------------------: | :----------------------------------------------------------------------------------------------------------------------------------------------------: |
|                                                                         99+                                                                          |                                                                            97+                                                                             |                                                                           99+                                                                            |                                                                          15.4+                                                                           |                                                                              15.4+                                                                               |                                                                          86+                                                                           |

### Supported editors

Tokenami is officially supported in the following editors:

- [VSCode](https://code.visualstudio.com/)
- [Cursor](https://www.cursor.com/)
- [Windsurf](https://windsurf.com/)
- [Zed](https://zed.dev/)

### Browserslist

You can use [browserslist](https://browsersl.ist/) to add autoprefixing to your CSS properties in the generated CSS file. However, Tokenami currently doesn't support vendor-prefixed **values**, which is being tracked in [this issue](https://github.com/tokenami/tokenami/issues/103).

> [!Important]
> Tokenami does not support browsers below the listed [supported browser versions](#user-content-browser-support). We recommend using `"browserslist": ["supports css-cascade-layers"]` if you're unsure.

## Community

### Contributing

Before raising a bug, please check if it's [already in our todo list](https://github.com/tokenami/tokenami/issues). Need help? Join our [Discord server](https://discord.gg/CAU4HNR4XK).

### Contributors

- Paweł Błaszczyk ([@pawelblaszczyk\_](https://twitter.com/pawelblaszczyk_))

### Credits

A big thanks to:

- [Tailwind V3](https://v3.tailwindcss.com/) for inspiring many of Tokenami's features
- [Stitches](https://stitches.dev/) for variants inspiration
- [CSS Hooks](https://css-hooks.com/) for custom selectors inspiration
- [Lightning CSS](https://lightningcss.dev/) for generating the Tokenami stylesheet

Please do check out these projects if Tokenami isn't quite what you're looking for.
