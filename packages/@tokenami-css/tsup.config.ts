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
    define: { 'process.env.NODE_ENV': '"production"' },
    clean: ['!index.dev.*'],
    dts: true,
  },
  {
    ...shared,
    entry: { 'index.dev': './src/index.ts' },
    define: { 'process.env.NODE_ENV': '"development"' },
  },
]);
