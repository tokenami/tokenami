import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['./src/index.ts', './src/aliases.ts', './src/config.ts'],
  format: ['cjs', 'esm'],
  splitting: true,
  treeshake: true,
  clean: true,
  dts: true,
});
