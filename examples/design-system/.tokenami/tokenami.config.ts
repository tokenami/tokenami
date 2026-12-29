import dsConfig from '@tokenami/ds';
import { createConfig } from '@tokenami/css';
import { aliases } from '../src/aliases';

export { aliases };

export default function config() {
  const { system } = dsConfig();
  return createConfig({
    include: ['./src/**/*.{ts,tsx}'],
    output: 'dist/tokenami.css',
    system: {
      ...system,
      globalStyles: {
        ...system.globalStyles,
        ':root': {
          ...system.globalStyles[':root'],
          ['--font-family' as string]: '"Geist Variable", ui-sans-serif, system-ui, sans-serif',
          ['---focus-ring' as string]: '2px solid white',
          ['---focus-ring-offset' as string]: '-2px',
        },
        'code, kbd, samp, pre': {
          ...system.globalStyles['code, kbd, samp, pre'],
          ['--font-family' as string]: '"Geist Mono Variable", ui-monospace, monospace',
        },
        '*:focus-visible': {
          outline: 'var(---focus-ring)',
          outlineOffset: 'var(---focus-ring-offset)',
        },
      },
      theme: {
        ...system.theme,
        root: {
          ...system.theme.root,
          line: {
            ...system.theme.root.line,
            ring: 'var(---focus-ring)',
          },
          offset: {
            ...system.theme.root.offset,
            ring: 'var(---focus-ring-offset)',
          },
        },
      },
      selectors: {
        ...system.selectors,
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
        ...system.properties,
        '-ms-overflow-style': [],
      },
    },
  });
}
