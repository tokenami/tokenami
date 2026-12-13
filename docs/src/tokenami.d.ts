import type { TokenamiCSS } from '@tokenami/css'
import type config from '../.tokenami/tokenami.config'
type SiteConfig = typeof config
declare module 'tokenami' {
  interface TokenamiConfig extends SiteConfig {}
}
declare module 'react' {
  interface CSSProperties extends TokenamiCSS {}
}
