import { createCss } from '@tokenami/css';
import { aliases } from '../../.tokenami/tokenami.config';

export type * from '@tokenami/css';
export const css = createCss({ aliases });
