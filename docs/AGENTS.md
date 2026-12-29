# Tokenami docs

Follow the styling conventions in [public/llms.txt](public/llms.txt) when editing the site or writing examples.

- Define reusable styled components and compound parts with module-level `css.compose()` declarations immediately below their component functions. Prefer typed variants for recurring choices. Use one module-level React component with a variant prop instead of generating components in a factory.
- Keep state in the component that owns it. Avoid single-use hooks that only group state or forward a context value.
- Use `css()` for one-off layouts and utilities. Pass overrides directly to components that accept `TokenamiStyle`. Pass props to the composed function and apply the returned `[className, style]` after spreading props.
- Check `.tokenami/tokenami.config.ts` for existing tokens, queries and selectors. Use the theme’s colour and typography scales. Preserve intentional fluid type.
- Use `Code.Token` with a `kind` prop for manually highlighted snippets and `Code.Source` for plain JSX source.
- Highlight lines of code with the `highlighted` prop on `Code.Line`, and part of a line with `Code.Highlight`. Change how highlights look in `code.tsx` instead of overriding them in a snippet.
- Run `pnpm typecheck` from this directory after changing styles or components. This runs TypeScript and `tokenami check`.
