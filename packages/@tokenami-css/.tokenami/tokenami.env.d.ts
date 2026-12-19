import config from './tokenami.config';

export type Config = ReturnType<typeof config>;

declare module 'tokenami' {
  interface TokenamiConfig extends Config {}
}
