# Tokenami landing page

This is a Next.js App Router project using React Server Components, TypeScript and a custom Tokenami theme. All artwork and the Geist font are local. See `public/geist-LICENSE.txt` for the font licence.

## Develop

Run the following commands from the monorepo root with Node.js 24 and pnpm 9.15.9. The root install builds the local Tokenami dependencies.

```sh
pnpm install --frozen-lockfile
pnpm --filter @tokenami/docs dev
```

Open http://localhost:3000 or the URL Next.js prints. The dev script generates the stylesheet and runs the Tokenami watcher alongside Next.js.

## Check and run the production build

```sh
pnpm --filter @tokenami/docs typecheck
pnpm --filter @tokenami/docs build
pnpm --filter @tokenami/docs start
```

The first command runs TypeScript and Tokenami's config checker. Next.js prerenders the home route at build time.

## Code map

- `src/app/layout.tsx` sets metadata, preloads Geist and imports the generated stylesheet.
- `src/app/page.tsx` is a Server Component. It renders the page, including the artwork, navigation and footer. Interactive demos use client components in `src/components`.
- `src/components/button-source.tsx` reads and highlights the source of the live `Button.jsx` component on the server. `variants.tsx` handles size, tone and code visibility in the browser.
- `.tokenami/tokenami.config.ts` defines the custom palette, grid, type scale, gradients, responsive rules, selectors and custom properties. The page uses `@tokenami/css` and the Tokenami CLI without a design system preset.
- Components colocate their Tokenami styles with JSX using `css` and `css.compose`. Only document defaults and font registration belong in `globalStyles`.
- `pnpm --filter @tokenami/docs build:css` regenerates `src/app/tokenami.css` automatically before development and production builds. If a change to an imported config module isn't picked up, restart the dev command.

## Styling

Use numeric spacing on properties configured for the grid. One step is `0.25rem`, so `'--padding-inline': 4` gives `1rem`. Use the theme's font sizes and radii for shared values.

Keep shared tokens at the top of each scale. Group example-specific values under `// Demos` with a `demo` prefix. The gradient and fluid type examples have dedicated scales whose names match the displayed snippets.

Use `var(--mix-bg_tint)`, `var(--mix-bg_shade)` or `var(--mix-bg_opacity)` with `--mix-bg-color` and a numeric `--mix-bg-percent`. Tint and shade set the percentage of white or black to mix in. Opacity sets how much of the original colour to keep.

The docs enable strict mode. Use `TokenValue<'color'>` for theme references in SVG attributes and `Variants<typeof recipe>` to derive component options from a `css.compose` recipe. The type check covers JSX as well as TSX.

## Deploy to Vercel

Import the Tokenami repository and set the Root Directory to `docs`. Enable **Include source files outside of the Root Directory in the Build Step** so Vercel can access the root pnpm lockfile and local packages. Use the Next.js preset and Node.js 24.x. Leave the output directory at its default. The install and build commands are set in `vercel.json`. No environment variables or secrets are required.
