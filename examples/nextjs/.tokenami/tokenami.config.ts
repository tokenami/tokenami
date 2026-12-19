import dsConfig, { aliases as dsAliases } from '@tokenami/ds';
import { createConfig, type Aliases } from '@tokenami/css';

export const aliases = {
  ...dsAliases,
  'scrollbar-width': ['-ms-overflow-style'],
} satisfies Aliases;

export default function config() {
  const designSystem = dsConfig();
  return createConfig({
    ...designSystem,
    globalStyles: {
      ...designSystem.globalStyles,
      ':root': {
        ...designSystem.globalStyles[':root'],
        ['---focus-ring' as string]: '2px solid white',
        ['---focus-ring-offset' as string]: '-2px',
      },
      '*:focus-visible': {
        outline: 'var(---focus-ring)',
        outlineOffset: 'var(---focus-ring-offset)',
      },
    },
    include: ['./src/**/*.{ts,tsx}'],
    theme: {
      ...designSystem.theme,
      root: {
        ...designSystem.theme.root,
        line: {
          ...designSystem.theme.root.line,
          ring: 'var(---focus-ring)',
        },
        offset: {
          ...designSystem.theme.root.offset,
          ring: 'var(---focus-ring-offset)',
        },
      },
    },
    selectors: {
      ...designSystem.selectors,
      hover: [
        '@media (hover: hover) and (pointer: fine)',
        '&:not(:disabled):hover, &:not(:disabled):focus-visible',
      ],
      'hover-within': [
        '@media (hover: hover) and (pointer: fine)',
        '&:has(:where(a[href],button,input,select,textarea,[tabindex="0"]):not([tabindex="-1"]):not([disabled])):hover, &:has(:focus-visible):focus-within',
      ],
      'focus-within': '&:has(:focus-visible):focus-within',
      'group-hover': ['@media (hover: hover) and (pointer: fine)', '.group:hover &'],
      'webkit-scrollbar': ['&::-webkit-scrollbar'],
    },
    aliases,
    properties: {
      ...designSystem.properties,
      '-ms-overflow-style': [],
    },
  });
}
