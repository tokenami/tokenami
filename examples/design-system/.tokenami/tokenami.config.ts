import dsConfig from '@tokenami/ds';
import { createConfig } from '@tokenami/css';

export default function config() {
  return createConfig({
    ...dsConfig(),
    include: ['./src/**/*.{ts,tsx}'],
  });
}
