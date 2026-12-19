import { defineConfig, type Options } from 'tsup';

const shared: Options = {
  format: ['cjs', 'esm'],
  splitting: false,
  treeshake: true,
};

export default defineConfig([
  {
    ...shared,
    entry: ['./src/index.ts'],
    define: { __DEV__: 'false' },
    clean: ['!index.dev.*'],
    dts: true,
  },
  {
    ...shared,
    entry: { 'index.dev': './src/index.ts' },
    define: { __DEV__: 'true' },
  },
]);
