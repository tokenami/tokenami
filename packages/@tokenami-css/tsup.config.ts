import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['./src/index.ts'],
  format: ['cjs', 'esm'],
  splitting: false,
  esbuildOptions(options) {
    // Stable internal keys let separately built copies read each other's cached entries.
    const internal = {
      properties: 'p',
      ids: 'h',
      cache: 'c',
      components: 'm',
      key: 'k',
      value: 'v',
      child: 'd',
      branches: 'b',
      result: 'r',
      step: 's',
      walk: 'w',
      props: 'o',
      classes: 't',
      composed: 'a',
      sources: 'u',
      override: 'f',
    };
    options.mangleProps = new RegExp('^(' + Object.keys(internal).join('|') + ')$');
    options.mangleCache = internal;
  },
  treeshake: true,
  clean: true,
  dts: true,
});
