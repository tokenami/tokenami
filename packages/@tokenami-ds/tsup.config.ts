import { defineConfig } from 'tsup';

export default defineConfig([
  {
    entry: ['./src/index.ts', './src/aliases.ts', './src/config.ts'],
    format: ['esm'],
    splitting: true,
    treeshake: true,
    clean: true,
    dts: true,
  },
  {
    entry: { index: './src/commonjs.ts' },
    format: ['cjs'],
    splitting: true,
    cjsInterop: true,
    dts: true,
  },
]);
