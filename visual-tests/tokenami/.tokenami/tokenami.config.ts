import dsConfig from '@tokenami/example-design-system/config';
import { createConfig } from '@tokenami/css';

export { aliases } from '@tokenami/example-design-system/config';

export default function config() {
  const { system } = dsConfig();
  const dotSpacing = `calc(${system.grid} * 5)`;
  return createConfig({
    include: [
      './src/**/*.{ts,tsx}',
      './node_modules/@tokenami/example-design-system/dist/tokenami.css',
    ],
    output: 'src/tokenami.css',
    system: {
      ...system,
      properties: {
        ...system.properties,
        content: ['pet'],
      },
      selectors: {
        ...system.selectors,
        'child-p': '& > p',
        'prose-p': '& p',
        'prose-card': '& .card',
      },
      theme: {
        ...system.theme,
        root: {
          ...system.theme.root,
          pattern: { dots: `${dotSpacing} ${dotSpacing}` },
        },
        modes: {
          root: {
            ...system.theme.modes.root,
            pet: { favourite: '"🐶"' },
          },
          light: {
            ...system.theme.modes.light,
            pet: { favourite: '"🐶"' },
          },
          dark: {
            ...system.theme.modes.dark,
            pet: { favourite: '"🐱"' },
          },
        },
      },
    },
  });
}
