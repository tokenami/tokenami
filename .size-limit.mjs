export default [
  {
    path: 'packages/@tokenami-css/dist/index.js',
    limit: '3.5 kB',
    gzip: true,
    // Ignore our tsconfig paths, which point to source files instead of the published builds.
    modifyEsbuildConfig: (config) => ({ ...config, tsconfigRaw: '{}' }),
  },
];
