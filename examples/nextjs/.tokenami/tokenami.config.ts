import dsConfig from '@tokenami/example-design-system/config';
import { createConfig } from '@tokenami/css';

export { aliases } from '@tokenami/example-design-system/config';

export default function config() {
  return createConfig({
    ...dsConfig(),
    include: [
      './src/**/*.{ts,tsx}',
      './node_modules/@tokenami/example-design-system/dist/tokenami.css',
    ],
  });
}
