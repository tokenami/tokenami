import config from './tokenami.config.js';

export type Config = ReturnType<typeof config>;

declare module 'tokenami' {
  interface TokenamiConfig extends Config {}
}
