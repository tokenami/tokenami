import { createCss, type TokenValue } from '@tokenami/css';
import { aliases } from '@tokenami/ds';

export const css = createCss({ aliases });
export type { TokenamiStyle, Variants, TokenValue } from '@tokenami/css';

export const color = {
  coral: 'var(--color_coral)',
  mint: 'var(--color_mint)',
  night: 'var(--color_night)',
  peach: 'var(--color_peach)',
  slate10: 'var(--color_slate10)',
  subtle: 'var(--color_subtle)',
} as const satisfies Record<string, TokenValue<'color'>>;
