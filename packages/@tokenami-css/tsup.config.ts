import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['./src/index.ts'],
  format: ['cjs', 'esm'],
  splitting: false,
  esbuildOptions(options) {
    // Stable internal keys let separately built copies read each other's cached entries.
    const internal = {
      properties: 'p',
      shapes: 'h',
      count: 'n',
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
      sets: 't',
      composed: 'a',
      sources: 'u',
      groupId: 'i',
    };
    options.mangleProps = new RegExp('^(' + Object.keys(internal).join('|') + ')$');
    options.mangleCache = internal;
  },
  treeshake: true,
  clean: true,
  dts: true,
});
