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
  - [Breakpoints](#user-content-breakpoints)
  - [Animation](#user-content-animation)
- [Advanced usage](#user-content-advanced-usage)
  - [Named selectors](#user-content-named-selectors)
  - [Property aliases](#user-content-property-aliases)
  - [Theming properties](#user-content-theming-properties)
  - [Custom properties](#user-content-custom-properties)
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

Jump right in with our [Vite starter](https://github.com/tokenami/tokenami-vite), or configure your own project. Tokenami generates static styles, provides a lightweight [~2.6kb](https://bundlephobia.com/package/@tokenami/css) utility for specificity-safe style composition, and includes a TypeScript plugin to enhance the developer experience.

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
  plugins: [tokenami.vite({ output: './src/styles.css' })],
});
```

#### 5. Configure the `css` utility

Vite handles special character escaping for style attributes, so prevent Tokenami from double-escaping, and then use your configured `css` utility instead of importing from `@tokenami/css`:

```ts
import { createCss } from '@tokenami/css';
import config from '../.tokenami/tokenami.config';

export const css = createCss(config, { escapeSpecialChars: false });
```

#### 6. Import the generated stylesheet

Import the configured `output` stylesheet in your app root:

```ts
import './styles.css';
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

```sh
npx tokenami --output ./public/styles.css --watch
```

#### 5. Reference the generated CSS file

Add the generated CSS file to the `<head>` of your document:

```html
<link rel="stylesheet" href="/styles.css" />
```

</details>

## Get started

Import `css` from `@tokenami/css`. Spread its return value onto native elements. When upgrading, replace calls that assign the result to `style` and replace the two helpers returned by the old composition API with one props spread. Rebuild your stylesheet with the matching Tokenami CLI or plugin.

```tsx
import { css, type Variants, type TokenamiStyle } from '@tokenami/css';

type ButtonVariants = Variants<typeof button>;
type ButtonElementProps = TokenamiStyle<React.ComponentProps<'button'>>;
interface ButtonProps extends ButtonElementProps, ButtonVariants {}

function Button({ size = 'default', ...props }: ButtonProps) {
  return <button {...button({ size }, props)} />;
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

A variable like `--padding` maps directly to the CSS property you already know, while named selector
prefixes like `--hover_color` and `--md_padding` add pseudo-classes and breakpoints. Tokenami can pass those values inline, then let the generated stylesheet handle when they apply.

Those selectors are powered by [CSS variable toggles](#user-content-selector-specificity), so selector complexity [does not turn into higher specificity](#user-content-selector-specificity).

And you do not have to type the whole var. Start writing `bord` and Tokenami will autocomplete the property for you.

## Core concepts

Tokenami styles follow a small naming pattern:

- Add `--` to any CSS property (`padding` → `--padding`)
- Prefix selectors with underscores (`--hover_padding`)
- Prefix breakpoints the same way (`--md_padding`)
- Combine them when needed (`--md_hover_padding`)
- Use `---` for custom CSS variables

### Theming

> [!Tip]
> Want to skip theme setup? Use our [official design system](https://github.com/tokenami/tokenami/blob/main/packages/@tokenami-ds/README.md) which comes with dark mode, fluid typography, RTL support, and more.

Tokenami relies on your theme to provide design system constraints. Create one in `.tokenami/tokenami.config`:

```ts
export default createConfig({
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
});
```

Name your theme groups and tokens however you like. These names become part of your CSS variables.

#### Multiple themes

Use the `modes` key to define multiple themes. Choose any names for your modes. Tokens that are shared across themes should be placed in a `root` object:

```ts
export default createConfig({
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
});
```

This creates `.theme-light` and `.theme-dark` classes. Add them to your page to switch themes.

Customise the theme selector using the `themeSelector` config:

```ts
export default createConfig({
  themeSelector: (mode) => (mode === 'root' ? ':root' : `[data-theme=${mode}]`),
});
```

### Grid values

Tokenami uses a grid system for spacing. When you pass a number to properties like padding and margin, it multiplies that number by your grid value. For example, with a grid of `4px`, using `--padding: 2` adds `8px` of padding.

By default, the grid is set to `0.25rem`. You can change it in your config:

```ts
export default createConfig({
  grid: '10px',
  // ... rest of your config
});
```

### Arbitrary selectors

Use arbitrary selectors for one-off callsite overrides:

```tsx
<Card
  style={{
    '--{&:hover}_color': 'var(--color_primary)',
    '--{&:has(:focus)}_border-color': 'var(--color_highlight)',
    '--{&[data-state=open]}_border-color': 'var(--color_primary)',
    // use underscore for spaces in your selector
    '--{&_p}_color': 'var(--color_primary)',
  }}
/>
```

They can be used to style the **current element, and its descendants** only.

Arbitrary selectors are intended for one-off local selectors. They have lower priority than
[named selectors](#user-content-named-selectors). If ordering matters, promote the selector to
your config.

### Arbitrary values

You can use one-off inline CSS values anywhere you need to step outside your theme.

```tsx
<div {...css({ '--padding': '20px' })} />
```

If you want TypeScript to prevent arbitrary values for properties configured in your design system, enable strict mode:

```ts
export default createConfig({
  strict: true,
  // ...
});
```

## Styling

Keep component defaults, interaction states, and variants together in `css.compose`, so base styles can be extracted into the stylesheet. Use `css` for one-off styles on native elements and reusable style utilities.

### Components

`css.compose` extracts static base styles and their values into a shared component class. The returned function merges the generated classes and styles with the caller’s `className` and `style`. It forwards other props, including event handlers, refs and children.

- Without variants, call `button(props)`.
- With variants, call `button({ size }, props)`. Use `button({}, props)` to forward props without selecting a variant.
- When there are no props to forward, call `button()` or `button({ size })`.

Here's a basic example:

```tsx
const button = css.compose({
  '--padding': 4,
  '--background': 'var(--color_primary)',
  '--hover_background': 'var(--color_primary-dark)',
});

function Button(props) {
  return <button {...button(props)} />;
}
```

With no overrides, the output uses the extracted class, for example:

```html
<button class="tk-button">click me</button>
```

#### Variants

The `variants` object lets you define different style variations or boolean states:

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

Use multiple variants together:

```tsx
function Card({ color = 'blue', size = 'small', emphasised = false, ...props }) {
  return <div {...card({ color, size, emphasised }, props)} />;
}
```

#### Overrides

For components whose props use [TokenamiStyle](#user-content-tokenamistyle), pass overrides directly through `style`:

```tsx
<Button style={{ '--margin-left': 'auto', '--padding-inline': 6 }}>Save playlist</Button>
```

The composed function applies `props.style` after the base styles and selected variants. Pass the override object directly. Use variants for recurring choices such as size or appearance, and the `style` prop for callsite-specific adjustments.

#### Extending styles

Use `includes` to combine component style definitions and reusable `css` utilities:

```tsx
// Reusable focus utility
const focusable = css.style({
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
  return <button {...tomatoButton(props)} />;
}
```

Included component definitions contribute their extracted classes. The non-conflicting `font-weight` stays in the stylesheet. The focus utility and conflicting background appear inline so the extending definition takes precedence. For example:

```html
<button
  class="tk-tomato-button tk-button tk-focusable"
  style="--focus_outline: var(--line_ring); --outline-offset: var(--offset_ring); --background: tomato;"
>
  click me
</button>
```

### One-off styles

`css()` returns `{ className, style }` in React. The class activates rules for the property set, and the inline custom properties supply the values. Changing a value reuses the same class. The class key is omitted when no class is needed.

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

For components whose props use [TokenamiStyle](#user-content-tokenamistyle), pass overrides directly through `style`. See [component overrides](#user-content-overrides).

Pass styles as separate arguments. Later arguments override earlier ones. Keep property names literal so the scanner can find them. Avoid computed keys and object spreads inside style objects.

```tsx
const layout = { '--display': 'grid', '--gap': 2 } as const;
<div {...css(layout, { '--gap': 4 })} />
```

Use `css.style(...styles)` when you need a reusable style object for `includes` or a Tokenami component’s `style` prop. Spread the full result of `css()` on native elements so they receive the generated classes too.

### createCss

Configure `css` and `css.compose` using `createCss` when your Tokenami config changes how properties are parsed, e.g. [property aliases](#user-content-property-aliases).

```ts
// css.ts
import { createCss } from '@tokenami/css';
import config from '../.tokenami/tokenami.config';

export const css = createCss(config);
```

For frameworks that use `class`, set `classProp` on the helper. Both `css()` and composed functions then return `{ class, style }`.

```ts
export const css = createCss(config, { classProp: 'class' });
```

Utility rules for inherited properties such as `color` and `font-size` use `[style]`. Other utilities use generated classes. A call that only sets inherited properties can therefore return just `style`.

`escapeSpecialChars` defaults to `true`. With Vite, disable it to avoid double-escaping property names, which prevents inline styles from matching the generated stylesheet:

```ts
export const css = createCss(config, { escapeSpecialChars: false });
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

Create a shared Tokenami config + stylesheet package, and publish it for projects to consume. If the consuming project also uses Tokenami, they should include your design system in their config:

```tsx
import designSystemConfig from '@acme/design-system';
import { createConfig } from '@tokenami/css';

export default createConfig({
  ...designSystemConfig,
  include: ['./app/**/*.{ts,tsx}', 'node_modules/@acme/design-system/tokenami.css'],
});
```

Projects that consume a Tokenami design system do not need to be using Tokenami themselves though. If they're not using Tokenami, they can reference their stylesheet _after_ the design system stylesheet and their styles will override accordingly.

### Global styles

Provide global styles in your config to include them as part of your design system.

```ts
export default createConfig({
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
});
```

### Breakpoints

Define your breakpoints in the `responsive` config:

```ts
export default createConfig({
  responsive: {
    md: '@media (min-width: 700px)',
    lg: '@media (min-width: 1024px)',
    'md-self': '@container (min-width: 400px)', // Container queries work too!
  },
});
```

Use them by adding the breakpoint name before any property:

```tsx
<div
  {...css({
    '--padding': 2, // Base padding
    '--md_padding': 4, // Padding at medium breakpoint
    '--lg_padding': 6, // Padding at large breakpoint
    '--md-self_padding': 8, // Padding when container is medium
  })}
/>
```

### Animation

Add keyframes to your config and reference them in your theme:

```ts
export default createConfig({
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

### Named selectors

Named selectors let you give complex selectors simple names and controls their override order.
Some [common selectors](https://github.com/tokenami/tokenami/blob/main/packages/@tokenami-node/stubs/tokenami.config.ts#L34)
are included, but you can configure your own. Use the ampersand (`&`) to mark where the current
element's selector should be injected:

```ts
export default createConfig({
  selectors: {
    'parent-hover': '.parent:hover > &',
    // Nested selectors work too
    hover: ['@media (hover: hover) and (pointer: fine)', '&:hover'],
  },
});
```

Using the named selectors:

```tsx
const previewButton = css.compose({
  '--parent-hover_color': 'var(--color_primary)',
});

function PreviewButton(props) {
  return <button {...previewButton(props)} />;
}

<div className="parent">
  <img src="..." alt="" />
  <PreviewButton>Preview</PreviewButton>
</div>;
```

#### Selector specificity

Tokenami selectors are [CSS variable toggles](https://css-tricks.com/the-css-custom-property-toggle-trick/),
so properties like `--hover_color` have a `--hover` toggle that activates when your selector
matches. Because of that, **selector complexity does not increase specificity**. You can make named
selectors as elaborate as you need without fighting the cascade.

For example, the [official design system](https://github.com/tokenami/tokenami/blob/main/packages/@tokenami-ds/src/index.ts) uses a `hover` selector that only applies with fine pointers and skips disabled elements:

```ts
hover: ['@media (hover: hover) and (pointer: fine)', '&:not(:disabled):hover'],
```

That level of guard-railing would often push you toward higher-specificity CSS in other systems and make things harder for teams to maintain over time. In Tokenami it does not.

What matters when multiple selectors match at once is the **order you define selectors in your config**. Selectors defined later override those that come before.

```ts
export default createConfig({
  selectors: {
    hover: '&:not(:disabled):hover',
    focus: '&:focus',
  },
});
```

```tsx
const button = css.compose({
  '--color': 'var(--color_neutral-700)',
  '--focus_color': 'var(--color_primary)',
  '--hover_color': 'var(--color_neutral-800)',
});
```

With `focus` listed after `hover` in config, `--focus_color` overrides `--hover_color` when the element is both hovered and focused.

### Property aliases

Aliases allow you to create shorthand names for properties. Configure aliases in your Tokenami config:

```ts
export default createConfig({
  aliases: {
    p: ['padding'],
    px: ['padding-inline'],
    py: ['padding-block'],
    size: ['width', 'height'],
  },
});
```

Aliases change how Tokenami properties map to CSS properties, so use [createCss](#user-content-createcss) to configure the runtime utility with your generated config. This keeps runtime styles aligned with the generated stylesheet and enables alias composition across component boundaries.

Use aliases the same way as any other Tokenami property:

```tsx
<div {...css({ '--p': 4, '--px': 2, '--size': '100%' })} />
```

### Theming properties

Tokenami maps your properties to some [default theme keys](https://github.com/tokenami/tokenami/blob/main/packages/@tokenami-node/stubs/tokenami.config.ts#L43) out of the box. For example, `--border-color` accepts tokens from your `color` theme object, while `--padding` works with your grid system. You can customise these mappings in the `properties` key:

```ts
export default createConfig({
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

Create your own properties for design system features. For example, make gradient properties that use your colour tokens by adding them to the `customProperties` key:

```ts
export default createConfig({
  theme: {
    color: {
      primary: '#f1f5f9',
      secondary: '#334155',
    },
    gradient: {
      // use your custom properties to configure the gradient
      radial: 'radial-gradient(circle at top, var(--gradient-from), var(--gradient-to) 80%)',
    },
  },
  properties: {
    'background-image': ['gradient'],
  },
  customProperties: {
    'gradient-from': ['color'],
    'gradient-to': ['color'],
  },
});
```

Then use the gradient properties:

```tsx
const banner = css.compose({
  '--background-image': 'var(--gradient_radial)',
  '--gradient-from': 'var(--color_primary)',
  '--gradient-to': 'var(--color_secondary)',
});

function Banner(props) {
  return <div {...banner(props)} />;
}
```

Override a gradient color at a particular callsite:

```tsx
<Banner style={{ '--gradient-from': 'var(--color_secondary)' }} />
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
  return <button {...button(props)} />;
}
```

Now you can pass Tokenami properties with type checking:

```tsx
<Button style={{ '--padding': 4 }} />
```

### CI setup

Tokenami uses widened types during development for better performance. When you run `tsc` in the command line, it uses these widened types and won't show Tokenami type errors.

For accurate type checking in CI, run both commands:

```sh
tokenami check; tsc --noEmit
```

## Troubleshooting

Common questions and how to solve them. If you need additional support or encounter any issues, Need help? Join the [Discord server](https://discord.gg/CAU4HNR4XK).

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
