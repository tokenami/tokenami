import dsConfig from '@tokenami/example-design-system/config';
import { createConfig } from '@tokenami/css';

export { aliases } from '@tokenami/example-design-system/config';

export default function config() {
  const { system } = dsConfig();
  return createConfig({
    include: [
      './src/**/*.{ts,tsx}',
      './node_modules/@tokenami/example-design-system/dist/tokenami.css',
    ],
    output: 'src/app/tokenami.css',
    system,
  });
}
