import { aliases as dsAliases } from '@tokenami/ds';
import type { Aliases } from '@tokenami/css';

export const aliases = {
  ...dsAliases,
  'scrollbar-width': ['-ms-overflow-style'],
} satisfies Aliases;
