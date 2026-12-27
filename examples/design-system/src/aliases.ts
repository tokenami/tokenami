import { aliases as dsAliases } from '@tokenami/ds';
import type { Aliases } from '@tokenami/css';

export const aliases = {
  'scrollbar-width': ['-ms-overflow-style'],
  ...dsAliases,
} satisfies Aliases;
