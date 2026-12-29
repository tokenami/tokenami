![Tokenami](https://github.com/user-attachments/assets/73712e13-2af9-46c4-a3df-48590cbb4c8a)

# What if `hover:bg-${color}` just worked?

Utility-first CSS for dynamic UIs, built for type-safe design systems.

[Website](https://tokenami.com) · [Guide](./GUIDE.md) · [Vite starter](https://github.com/tokenami/tokenami-vite) · [Discord](https://discord.gg/CAU4HNR4XK)

```tsx
<a {...css({ '--color': 'var(--color_ink)', '--hover_color': accent })}>Read the docs</a>
```

Add `--` to any CSS property, then prefix it with a selector or breakpoint. Use a token, a prop or any CSS value.

Works with React, Preact, Vue, Solid and Qwik.

## Why Tokenami?

- **Just-in-time, at build time.** Tokenami scans your source and generates a static stylesheet with only the CSS you use. No bundler required.
- **Dynamic without the workarounds.** Pass props and state straight to hover states and breakpoints. No safelists or style injection.
- **Your tokens, enforced.** Get autocomplete in your editor, and catch missing or misspelt tokens in CI, whether you or an agent wrote them.
- **Predictable overrides.** Named selectors follow your config order, not their specificity.
- **Lean output.** Use `css()` for shared utility rules and `css.compose()` for a single component class.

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

Tokenami is in beta. Check the [existing issues](https://github.com/tokenami/tokenami/issues) before reporting a bug, or ask for help on [Discord](https://discord.gg/CAU4HNR4XK).

### Contributors

- Paweł Błaszczyk ([@pawelblaszczyk\_](https://twitter.com/pawelblaszczyk_))

### Credits

Inspired by [Tailwind v3](https://v3.tailwindcss.com/), [Stitches](https://stitches.dev/) and [CSS Hooks](https://css-hooks.com/). Built with [Lightning CSS](https://lightningcss.dev/).
