import { describe, expect, it } from 'vitest';
import { parseProperty, propertyClass, type Config } from '@tokenami/config';
import { createSheet } from './sheet';

const testConfig: Config = {
  include: [],
  output: 'tokenami.css',
  system: {
    themeSelector: () => ':root',
    theme: { color: { accent: '#ff0000' } },
    properties: {
      color: ['color'],
      'background-color': ['color'],
      'block-size': ['grid'],
    },
    aliases: {
      height: ['block-size'],
    },
    grid: '0.25rem',
    selectors: {
      hover: '&:hover',
      focus: '&:focus',
    },
  },
};

describe('sheet', () => {
  it('includes theme tokens used only in global styles alongside unrelated utilities', () => {
    const sheet = createSheet({
      config: {
        include: [],
        output: 'tokenami.css',
        system: {
          themeSelector: () => ':root',
          theme: { color: { canvas: '#112233', unused: 'red' }, font: { body: 'monospace' } },
          globalStyles: {
            body: { background: 'var(--color_canvas)', fontFamily: 'var(--font_body)' },
          },
        },
      },
      tokens: {
        properties: ['--display'],
        utilities: ['--display'],
        values: [],
        composeBlocks: {},
      },
    });

    expect(sheet).toMatch(/:root\s*{[^}]*--color_canvas:\s*#112233/);
    expect(sheet).toMatch(/:root\s*{[^}]*--font_body:\s*monospace/);
    expect(sheet).not.toContain('--color_unused');
    expect(sheet).toContain('display: var(--display, revert-layer)');
  });

  it('renders global styles and their theme dependencies without any scanned tokens', () => {
    const sheet = createSheet({
      config: {
        ...testConfig,
        system: {
          ...testConfig.system,
          theme: { color: { text: 'var(--color_ink)', ink: 'black', unused: 'red' } },
          globalStyles: {
            body: { color: 'var(--external, var(--color_text))' },
            'body::before': { content: '"var(--color_unused)"' },
          },
        },
      },
      tokens: { properties: [], utilities: [], values: [], composeBlocks: {} },
    });

    expect(sheet).toMatch(/body\s*{\s*color:\s*var\(--external, var\(--color_text\)\)/);
    expect(sheet).toMatch(/--color_text:\s*var\(--color_ink\)/);
    expect(sheet).toMatch(/--color_ink:\s*black/);
    expect(sheet).not.toContain('--color_unused:');
  });

  it.each([
    ['a referenced theme value', 'var(--anim_loading)' as const, {}, true],
    ['a global animation', undefined, { '.loader': { animation: 'fade 1s' } }, true],
    ['a global animation name', undefined, { '.a': { color: 'red', animationName: 'fade' } }, true],
    ['a selector', undefined, { '::-webkit-inner-fade-button': { height: 'auto' } }, false],
    ['an unrelated value', undefined, { '.a': { transitionProperty: 'fade' } }, false],
  ])(
    'emits keyframes and their theme tokens only when used: %s',
    (_, value, globalStyles, used) => {
      const sheet = createSheet({
        config: {
          ...testConfig,
          system: {
            ...testConfig.system,
            theme: {
              anim: { loading: 'var(--anim_enter)', enter: 'fade 1s' },
              alpha: { start: '0.1' },
            },
            keyframes: { fade: { from: { opacity: 'var(--alpha_start)' } } },
            globalStyles,
          },
        },
        tokens: {
          properties: ['--animation'],
          utilities: ['--animation'],
          values: value ? [value] : [],
          composeBlocks: {},
        },
      });

      expect(sheet.includes('@keyframes fade')).toBe(used);
      expect(sheet.includes('--alpha_start:')).toBe(used);
    }
  );

  it('emits only used grid multipliers at the root, shared by aliases and variants', () => {
    const sheet = createSheet({
      config: {
        ...testConfig,
        system: {
          ...testConfig.system,
          properties: { ...testConfig.system.properties, padding: ['grid'], 'z-index': ['number'] },
          customProperties: { size: ['grid'], count: ['number'] },
        },
      },
      tokens: {
        properties: [
          '--height',
          '--hover_height',
          '--{&:focus}_height',
          '--z-index',
          '--size',
          '--count',
        ],
        utilities: [],
        values: [],
        composeBlocks: {},
      },
    });

    expect(sheet).toMatch(/:root\s*{[^}]*--block-size__calc: var\(--_grid\)/);
    expect(sheet).toMatch(/:root\s*{[^}]*--size__calc: var\(--_grid\)/);
    expect(sheet.match(/--block-size__calc:/g)).toHaveLength(1);
    expect(sheet).not.toContain('--height__calc');
    expect(sheet).not.toContain('--hover_block-size__calc');
    expect(sheet).not.toContain('--z-index__calc:');
    expect(sheet).not.toContain('--count__calc:');
    expect(sheet).not.toContain('--padding__calc:');
    expect(sheet).not.toContain('__calc: initial');
  });

  it('nests grid styles when the root theme selector is an array', () => {
    const sheet = createSheet({
      config: {
        ...testConfig,
        system: { ...testConfig.system, themeSelector: () => ['@media screen', ':root'] },
      },
      tokens: { properties: ['--height'], utilities: [], values: [], composeBlocks: {} },
    });

    expect(sheet).toMatch(
      /@media screen\s*{\s*:root\s*{\s*--_grid: 0\.25rem;\s*--block-size__calc: var\(--_grid\);?\s*}\s*}/
    );
  });

  it('converts composed numbers while preserving strings, variables and keywords', () => {
    const sheet = createSheet({
      config: {
        ...testConfig,
        system: {
          ...testConfig.system,
          properties: { ...testConfig.system.properties, 'z-index': ['number'] },
        },
      },
      tokens: {
        properties: ['--height', '--hover_height', '--z-index'],
        utilities: [],
        values: [],
        composeBlocks: {
          '.numeric': { '--height': 4, '--hover_height': '2', '--z-index': 3 } as any,
          '.variable': { '--height': 'var(--space_large)' } as any,
          '.keyword': { '--height': 'auto' } as any,
        },
      },
    });

    expect(sheet).toContain('--block-size: calc(4 * var(--block-size__calc, 1))');
    expect(sheet).toContain('--hover_block-size: 2');
    expect(sheet).toContain('--z-index: calc(3 * var(--z-index__calc, 1))');
    expect(sheet).toContain('--block-size: var(--space_large)');
    expect(sheet).toContain('--block-size: auto');
    expect(sheet).not.toContain('--z-index__calc:');
  });

  it('does not emit an undefined grid property when grid is not configured', () => {
    const sheet = createSheet({
      config: testConfig,
      tokens: {
        properties: ['--color'],
        utilities: ['--color'],
        values: ['var(--color_accent)'],
        composeBlocks: {},
      },
    });

    expect(sheet).not.toContain('--_grid: undefined');
  });

  it('emits custom-property-backed theme tokens on the theme scope only', () => {
    const sheet = createSheet({
      config: {
        ...testConfig,
        system: {
          ...testConfig.system,
          theme: {
            gradient: {
              'to-b':
                'linear-gradient(to bottom in var(--color-space, srgb), var(--gradient-from) var(--gradient-from-stop, ), var(---via, var(--gradient-to) var(--gradient-to-stop, ))); ---via: var(--gradient-via) var(--gradient-via-stop, ), var(--gradient-to)',
            },
          },
          properties: {
            'background-image': ['gradient'],
          },
          customProperties: {
            'color-space': ['color-space'],
            'gradient-from': ['color'],
            'gradient-from-stop': ['stop'],
            'gradient-to': ['color'],
            'gradient-to-stop': ['stop'],
            'gradient-via': ['color'],
            'gradient-via-stop': ['stop'],
          },
        },
      },
      tokens: {
        properties: ['--background-image'],
        utilities: [],
        values: ['var(--gradient_to-b)'],
        composeBlocks: {},
      },
    });

    expect(sheet).toMatch(
      /:root\s*{\s*--gradient_to-b:\s*linear-gradient\(to bottom in var\(--_color-space, srgb\)/
    );
    expect(sheet).not.toContain(':root *');
    expect(sheet).not.toContain('[style]');
  });

  it('follows local inputs through nested tokens and fallbacks without scoping unrelated styles', () => {
    const sheet = createSheet({
      config: {
        ...testConfig,
        system: {
          ...testConfig.system,
          customProperties: { tone: ['color'], distance: ['number'] },
          theme: {
            color: { mixed: 'var(--tone, var(--color_accent))', accent: 'red' },
            border: { panel: '1px solid var(--color_mixed)' },
            space: { amount: 'calc(var(--distance) * 1px)' },
          },
        },
      },
      tokens: {
        properties: ['--tone', '--distance', '--display'],
        utilities: ['--tone', '--distance', '--display'],
        values: ['var(--border_panel)', 'var(--space_amount)'],
        composeBlocks: { '.card': { '--tone': 'red' }, '.other': { '--display': 'grid' } },
      },
    });

    const tone = propertyClass('--tone');
    const distance = propertyClass('--distance');
    expect(sheet).toMatch(/:root\s*{\s*--color_accent:\s*red/);
    expect(sheet).toContain(`:root :where(${['.card', '.' + tone].sort().join(',')})`);
    expect(sheet).toMatch(
      /:where\([^{}]*\)\s*{\s*--border_panel:\s*1px solid var\(--color_mixed\);\s*--color_mixed:\s*var\(--_tone, var\(--color_accent\)\)/
    );
    expect(sheet).toContain(`:root :where(.${distance})`);
    expect(sheet).not.toContain('[style]');
    expect(sheet).not.toContain(':where(.other');
  });

  it('only resolves variable references, including those nested in a fallback', () => {
    const sheet = createSheet({
      config: {
        ...testConfig,
        system: {
          ...testConfig.system,
          customProperties: { tone: ['color'] },
          theme: {
            color: {
              mixed: 'var(---via, var( --tone, var( --color_accent))); --tone: blue',
              accent: 'red',
            },
          },
        },
      },
      tokens: {
        properties: ['--tone'],
        utilities: ['--tone'],
        values: ['var(--color_mixed)'],
        composeBlocks: {},
      },
    });

    expect(sheet).toContain('var(---via, var( --_tone, var( --color_accent))); --tone: blue');
    expect(sheet).toMatch(/--color_accent:\s*red/);
  });

  it('resolves inputs on the targeted child or the originating element of a pseudo-element', () => {
    const sheet = createSheet({
      config: {
        ...testConfig,
        system: {
          ...testConfig.system,
          selectors: { child: '& > span', before: '&::before' },
          queries: { md: '@media (min-width: 40rem)' },
          customProperties: { tone: ['color'] },
          theme: { color: { mixed: 'var(--tone)' } },
        },
      },
      tokens: {
        properties: ['--child_tone', '--md_before_tone'],
        utilities: ['--child_tone', '--md_before_tone'],
        values: ['var(--color_mixed)'],
        composeBlocks: {},
      },
    });

    const child = '.' + propertyClass('--child_tone') + '>:where(span)';
    const before = '.' + propertyClass('--md_before_tone');
    expect(sheet).toContain(`:root :where(${[child, before].sort().join(',')})`);
    expect(sheet).toContain('@media (min-width: 40rem)');
  });

  it('resolves static references at theme boundaries, including colours defined only in a mode', () => {
    const sheet = createSheet({
      config: {
        ...testConfig,
        system: {
          ...testConfig.system,
          themeSelector: (mode) => (mode === 'root' ? ':root' : '[data-theme=dark]'),
          theme: {
            root: { border: { panel: '1px solid var(--color_accent)' } },
            modes: { dark: { color: { accent: 'white' } } },
          },
        },
      },
      tokens: {
        properties: ['--color'],
        utilities: ['--color'],
        values: ['var(--border_panel)'],
        composeBlocks: { '.card': { '--color': 'red' } },
      },
    });

    expect(sheet).toMatch(/:root\s*{\s*--border_panel:/);
    expect(sheet).toMatch(/\[data-theme=dark\]\s*{\s*--color_accent:\s*white;\s*--border_panel:/);
    expect(sheet).not.toContain(':where(');
  });

  it('tracks native property variables read directly by a font token', () => {
    const sheet = createSheet({
      config: {
        ...testConfig,
        system: {
          ...testConfig.system,
          theme: { text: { body: 'var(--font-weight) 1rem sans-serif' } },
        },
      },
      tokens: {
        properties: ['--font-weight', '--color'],
        utilities: ['--font-weight'],
        values: ['var(--text_body)'],
        composeBlocks: { '.bold': { '--font-weight': 'bold' }, '.other': { '--color': 'white' } },
      },
    });

    expect(sheet).toContain(`:root :where(.bold,.${propertyClass('--font-weight')})`);
    expect(sheet).not.toContain('[style]');
  });

  it('tracks utility and component inputs registered only in config.properties', () => {
    const sheet = createSheet({
      config: {
        ...testConfig,
        system: {
          ...testConfig.system,
          properties: { 'field-sizing': ['sizing'] },
          theme: { sizing: { field: 'var(--field-sizing)' } },
        },
      },
      tokens: {
        properties: ['--field-sizing', '--display'],
        utilities: ['--field-sizing'],
        values: ['var(--sizing_field)'],
        composeBlocks: {
          '.field': { '--field-sizing': 'fixed' },
          '.other': { '--display': 'grid' },
        },
      },
    });

    expect(sheet).toContain(`:root :where(.field,.${propertyClass('--field-sizing')})`);
    expect(sheet).not.toContain('[style]');
  });

  it('keeps theme tokens that read raw variables at the theme boundary', () => {
    const sheet = createSheet({
      config: {
        ...testConfig,
        system: { ...testConfig.system, theme: { color: { mixed: 'var(---tint, red)' } } },
      },
      tokens: {
        properties: ['--color'],
        utilities: [],
        values: ['var(--color_mixed)'],
        composeBlocks: { '.card': { '---tint': 'red' }, '.other': { '--color': 'white' } },
      },
    });

    expect(sheet).toMatch(/:root\s*{\s*--color_mixed:\s*var\(---tint, red\)/);
    expect(sheet).toContain('.card { ---tint: red; }');
    expect(sheet).not.toContain('[style]');
    expect(sheet).not.toContain(':root :where(');
  });

  it('keeps inherited component variables distinct from the parent hover variable', () => {
    const sheet = createSheet({
      config: testConfig,
      tokens: {
        properties: ['--hover_background-color', '--background-color'],
        utilities: [],
        values: ['var(--color_accent)'],
        composeBlocks: {
          '.tk-parent': {
            '--hover_background-color': 'var(--color_accent)',
          },
          '.tk-child': {
            '--background-color': 'inherit',
          },
        },
      },
    });

    expect(sheet).toContain(
      '.tk-parent:where(:hover) { background-color: var(--hover_background-color, revert-layer)'
    );
    expect(sheet).toContain('.tk-child { --background-color: inherit; }');
    expect(sheet).toContain(
      '.tk-child { background-color: var(--background-color, revert-layer); }'
    );
  });

  it('preserves selector overrides when a child inherits a grid-backed property', () => {
    const sheet = createSheet({
      config: testConfig,
      tokens: {
        properties: ['--height', '--hover_height'],
        utilities: [],
        values: [],
        composeBlocks: {
          '.tk-parent': {
            '--height': 10,
            '--hover_height': 20,
          },
          '.tk-child': {
            '--height': 'inherit',
          },
        },
      },
    });

    expect(sheet).toContain(
      '.tk-parent:where(:hover) { block-size: var(--hover_block-size, revert-layer)'
    );
    expect(sheet).toContain('--block-size: calc(10 * var(--block-size__calc, 1))');
    expect(sheet).toContain('--hover_block-size: calc(20 * var(--block-size__calc, 1))');
    expect(sheet).toContain('.tk-child { --block-size: inherit; }');
    expect(sheet).toContain('.tk-child { block-size: var(--block-size, revert-layer); }');
    expect(sheet).toContain('--block-size__calc: var(--_grid)');
    expect(sheet).not.toContain('__calc: initial');
  });

  it('orders named selector overrides by config order', () => {
    const sheet1 = createSheet({
      config: testConfig,
      tokens: {
        properties: ['--focus_color', '--hover_color'],
        utilities: ['--focus_color', '--hover_color'],
        values: [],
        composeBlocks: {},
      },
    });
    const sheet2 = createSheet({
      config: testConfig,
      tokens: {
        properties: ['--hover_color', '--focus_color'],
        utilities: ['--hover_color', '--focus_color'],
        values: [],
        composeBlocks: {},
      },
    });

    for (const sheet of [sheet1, sheet2]) {
      const first = sheet.indexOf('color: var(--hover_color,');
      expect(first).toBeGreaterThan(-1);
      expect(sheet.indexOf('color: var(--focus_color,')).toBeGreaterThan(first);
    }
  });

  it('orders arbitrary selector overrides after named selector overrides', () => {
    const sheet1 = createSheet({
      config: testConfig,
      tokens: {
        properties: ['--focus_color', '--{&.card}_color'],
        utilities: ['--focus_color', '--{&.card}_color'],
        values: [],
        composeBlocks: {},
      },
    });
    const sheet2 = createSheet({
      config: testConfig,
      tokens: {
        properties: ['--{&.card}_color', '--focus_color'],
        utilities: ['--{&.card}_color', '--focus_color'],
        values: [],
        composeBlocks: {},
      },
    });

    for (const sheet of [sheet1, sheet2]) {
      const first = sheet.indexOf('color: var(--focus_color,');
      expect(first).toBeGreaterThan(-1);
      expect(sheet.indexOf(`color: var(${parseProperty('--{&.card}_color')},`)).toBeGreaterThan(
        first
      );
    }
  });

  it('orders arbitrary selector overrides deterministically', () => {
    const firstSheet = createSheet({
      config: testConfig,
      tokens: {
        properties: ['--{&:focus}_color', '--{&:hover}_color'],
        utilities: ['--{&:focus}_color', '--{&:hover}_color'],
        values: [],
        composeBlocks: {},
      },
    });
    const secondSheet = createSheet({
      config: testConfig,
      tokens: {
        properties: ['--{&:hover}_color', '--{&:focus}_color'],
        utilities: ['--{&:hover}_color', '--{&:focus}_color'],
        values: [],
        composeBlocks: {},
      },
    });

    expect(firstSheet.match(/color: var\(/g)).toHaveLength(2);
    expect(firstSheet).toEqual(secondSheet);
  });
});
