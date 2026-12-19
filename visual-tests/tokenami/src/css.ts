import { createCss } from '@tokenami/css';
import { aliases } from '../.tokenami/tokenami.config';

export type { Variants, TokenamiStyle } from '@tokenami/css';
export const css = createCss({ aliases });
