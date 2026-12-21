import dsConfig from '@tokenami/example-design-system/config';
import { createConfig } from '@tokenami/css';

export { aliases } from '@tokenami/example-design-system/config';

export default function config() {
  const designSystem = dsConfig();
  const dotSpacing = `calc(${designSystem.grid} * 5)`;
  return createConfig({
    ...designSystem,
    include: [
      './src/**/*.{ts,tsx}',
      './node_modules/@tokenami/example-design-system/dist/tokenami.css',
    ],
    properties: {
      ...designSystem.properties,
      content: ['pet'],
    },
    selectors: {
      ...designSystem.selectors,
      'child-p': '& > p',
      'prose-p': '& p',
      'prose-card': '& .card',
    },
    theme: {
      ...designSystem.theme,
      root: {
        ...designSystem.theme.root,
        'background-size': { dots: `${dotSpacing} ${dotSpacing}` },
      },
      modes: {
        root: {
          ...designSystem.theme.modes.root,
          pet: { favourite: '"🐶"' },
        },
        light: {
          ...designSystem.theme.modes.light,
          pet: { favourite: '"🐶"' },
        },
        dark: {
          ...designSystem.theme.modes.dark,
          pet: { favourite: '"🐱"' },
        },
      },
    },
  });
}
