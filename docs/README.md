# Tokenami landing page

This is a Next.js App Router project using React Server Components, TypeScript and a custom Tokenami theme. All artwork and the Geist font are local. See `public/geist-LICENSE.txt` for the font licence.

## Develop

Use Node.js 22.12 or later and npm. Tested with Node.js 24.

```sh
npm ci
npm run dev
```

Open http://localhost:3000 or the URL Next.js prints. The script generates the stylesheet, then runs Next.js and the Tokenami watcher together.

## Check and run the production build

```sh
npm run typecheck
npm run build
npm start
```

The first command runs TypeScript and Tokenami's config checker. Next.js prerenders the home route at build time. Use the project directory containing this README as the deployment root.

## Code map

- `src/app/layout.tsx` sets metadata, preloads Geist and imports the generated stylesheet.
- `src/app/page.tsx` is a Server Component. It renders the page, including the artwork, navigation and footer. Interactive demos use client components in `src/components`.
- `src/components/button-source.tsx` reads and highlights the source of the live `Button.jsx` component on the server. `variants.tsx` handles size, tone and code visibility in the browser.
- `.tokenami/tokenami.config.ts` defines the custom palette, grid, type scale, gradients, responsive rules, selectors and custom properties. The page uses `@tokenami/css` and the Tokenami CLI without a design system preset.
- `src/css/shared.ts` defines reusable utility styles. `src/css/global.ts` collects the contextual selectors, media queries and artwork rules in the config's `globalStyles`.
- `npm run styles` regenerates `src/app/tokenami.css` automatically before development and production builds. If a change to an imported config module isn't picked up, restart the dev command.

## Deploy to Vercel

Import the Tokenami repository and set the Root Directory to `docs`. Choose Next.js, use Node.js 24.x, and leave the output directory at its default. This directory is a standalone npm project with its own lockfile and published Tokenami dependencies. It needs no workspace build, environment variables or secrets. The install and build commands are set in `vercel.json`. Enable preview deployments for pull requests.
