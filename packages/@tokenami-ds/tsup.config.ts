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
    // require('@tokenami/ds') returns the config itself, which already includes aliases.
    entry: { index: './src/config.ts' },
    format: ['cjs'],
    splitting: true,
    cjsInterop: true,
    dts: true,
  },
]);
