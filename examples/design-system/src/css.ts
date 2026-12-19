import { createCss } from '@tokenami/css';
import { aliases } from '@tokenami/ds';

export type * from '@tokenami/css';
export const css = createCss({ aliases }, { escapeSpecialChars: false });
