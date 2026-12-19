import designSystem from '@tokenami/ds';
import { createConfig } from '@tokenami/css';

export default function config() {
  return createConfig({
    ...designSystem,
    include: ['./src/**/*.{ts,tsx}'],
  });
}
