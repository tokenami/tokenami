import { createCss } from '@tokenami/css/props'
import { aliases } from '../aliases'

export const css = createCss({ aliases }, { hybrid: true })
export type { TokenamiStyle, Variants, TokenValue } from '@tokenami/css/props'
