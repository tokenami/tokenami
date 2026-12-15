import { createCss } from '@tokenami/css'
import { aliases, customProperties } from '../aliases'

export const css = createCss({ aliases, customProperties })
export type { TokenamiStyle, Variants, TokenValue } from '@tokenami/css'
