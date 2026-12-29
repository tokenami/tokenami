![Tokenami](./.github/banner.webp)

<div align="center">

### What if `hover:bg-${color}` just worked?

Utility-first CSS for dynamic UIs, built for type-safe design systems.

[Website](https://tokenami.com) · [Guide](./GUIDE.md) · [Vite starter](https://github.com/tokenami/tokenami-vite) · [Discord](https://discord.gg/CAU4HNR4XK)

<img src="https://github.com/tokenami/tokenami/assets/175330/8cdfcdf8-05da-4096-8e0b-5645e1b329e5" alt="React support" width="40" />
<img src="https://github.com/preactjs.png" alt="Preact support" width="40" />
<img src="https://github.com/vuejs.png" alt="Vue support" width="40" />
<img src="https://github.com/solidjs.png" alt="SolidJS support" width="40" />
<img src="https://github.com/qwikdev.png" alt="Qwik support" width="40" />

</div>

> [!Warning]
> Tokenami is in beta, so breaking changes are still possible. Check the [changelog](./CHANGELOG.md) before you upgrade.

```tsx
<a {...css({ '--color': 'var(--color_ink)', '--hover_color': accent })}>Read the docs</a>
```

Add `--` to any CSS property, then prefix it with a selector or breakpoint. Use a token, a prop or any CSS value.

## Why Tokenami?

- **Just-in-time, at build time.** Tokenami scans your source and generates a static stylesheet with only the CSS you use.
- **Dynamic by default.** Pass props and state straight to hover states and breakpoints. No safelists or style injection.
- **Consistent by design.** Define your design system rules once, and Tokenami uses them to guide your team and guardrail AI agents.
- **Predictable overrides.** Set your selector order once in your config, then forget about specificity.
- **Intent-driven output.** Tokenami turns components into classes for lean markup, and one-offs into shared rules for lean CSS.

## Build components

```tsx
const button = css.compose({
  '--padding-inline': 4,
  '--hover_background-color': 'var(--color_coral)',

  variants: {
    size: {
      sm: { '--padding-block': 2 },
      lg: { '--padding-block': 4 },
    },
  },
});

function Button({ size = 'sm', ...props }) {
  const [className, style] = button({ size }, props);
  return <button {...props} className={className} style={style} />;
}
```

Override any instance with the `style` prop:

```tsx
<Button style={{ '--padding-inline': 6 }}>Save</Button>
```

## Installation

```sh
npm install -D tokenami && npm install @tokenami/css
npx tokenami init
```

Then follow the [Vite](./GUIDE.md#vite) or [CLI](./GUIDE.md#cli) setup.

Want a head start? [`@tokenami/ds`](./packages/@tokenami-ds/README.md) includes dark mode, fluid type and right-to-left support.

## Community

Check the [existing issues](https://github.com/tokenami/tokenami/issues) before reporting a bug, or ask for help on [Discord](https://discord.gg/CAU4HNR4XK).

### Contributors

- Paweł Błaszczyk ([@pawelblaszczyk\_](https://twitter.com/pawelblaszczyk_))

### Credits

Inspired by [Tailwind v3](https://v3.tailwindcss.com/), [Stitches](https://stitches.dev/) and [CSS Hooks](https://css-hooks.com/). Built with [Lightning CSS](https://lightningcss.dev/).
