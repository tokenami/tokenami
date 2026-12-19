import dsConfig, { aliases as dsAliases } from '@tokenami/example-design-system/config';
import { createConfig } from '@tokenami/css';

export const aliases = { ...dsAliases };

export default function config() {
  return createConfig({
    ...dsConfig(),
    aliases,
    include: [
      './src/**/*.{ts,tsx}',
      './node_modules/@tokenami/example-design-system/dist/tokenami.css',
    ],
  });
}
