import type config from '../.tokenami/tokenami.config'
type SiteConfig = typeof config
declare module 'tokenami' {
  interface TokenamiConfig extends SiteConfig {}
}
