import { type TokenamiProperties } from 'tokenami';
import type { TokenamiCSS } from './css';

export type TokenamiStyle<P> = P & { style?: TokenamiProperties | TokenamiCSS };

export type { TokenamiProperties, TokenValue } from 'tokenami';
export { type Aliases, type Config, createConfig } from '@tokenami/config';
export { type TokenamiCSS, type Variants, createCss, css } from './css';
