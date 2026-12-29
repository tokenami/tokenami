# @tokenami/unplugin

Vite plugin for Tokenami built with unplugin.

## Usage

```ts
import * as tokenami from '@tokenami/unplugin';

export default {
  plugins: [tokenami.vite()],
};
```

With `output` set to `'tokenami.css'` in your Tokenami config, import the stylesheet in your app entry.

```ts
// src/main.ts
import '../tokenami.css';
```

Only Vite is supported for now. For other bundlers and frameworks, use the Tokenami CLI instead,
and feel free to open a GitHub issue if plugin support for another tool is something you need.

## Options

```ts
vite({
  cwd: process.cwd(),
  config: './.tokenami/tokenami.config.ts',
});
```
