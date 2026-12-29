import dsConfig from '@tokenami/ds';
import { createConfig } from '@tokenami/css';
import { gradientColors, radialGradient } from '../src/gradient-colors';

const rem = (value: number) => `${value / 16}rem` as const;

export default function config() {
  const { system } = dsConfig();
  const theme = system.theme.root;
  const available = '100% - 2.375rem';
  const minPanel = `max(19.375rem, (${available}) * 0.3)`;
  const leftPanel = `calc(${minPanel} + var(--preview-split) * (${available} - 2 * ${minPanel}))`;

  return createConfig({
    include: ['./src/**/*.{tsx,ts}'],
    output: 'src/app/tokenami.css',
    strict: true,
    system: {
      ...system,
      theme: {
        ...theme,
        color: {
          ...system.theme.modes.dark.color,
          ...gradientColors,
          clear: 'var(--color_transparent)',
          subtle: 'var(--color_slate11)',
          muted: 'var(--color_mauve11)',
          paper: 'var(--color_sand12)',
          night: 'color-mix(in oklch, var(--color_sky1) 75%, var(--color_indigo2))',
          panel: 'color-mix(in oklch, var(--color_sky2), var(--color_indigo2))',
          code: 'var(--color_sky1)',
          tile: 'color-mix(in oklch, var(--color_slate4) 65%, var(--color_indigo3))',
          line: 'var(--color_slate6)',
          dim: 'color-mix(in oklch, var(--color_slate11), var(--color_slate12))',
          string: 'var(--color_mint9)',
          prop: 'var(--color_sky9)',
          keyword: 'var(--color_purple11)',
          function: 'var(--color_amber12)',
          syntax: 'var(--color_slate12)',
          ink: 'var(--color_sand1)',
          hover: 'var(--color_slate5)',
          peach: 'color-mix(in oklch, var(--color_coral) 70%, var(--color_orange12))',
          soft: 'color-mix(in oklch, var(--color_coral) 15%, transparent)',
          'edge-coral': 'color-mix(in oklch, var(--color_coral) 40%, transparent)',
          'control-hover': 'var(--color_slate11)',
          'overlay-hover': 'var(--color_whiteA7)',
          'headline-code': 'var(--color_whiteA1)',

          // Demos
          'demo-switch-off': 'var(--color_slate9)',
          'demo-angle': 'var(--color_tomato11)',
          'demo-crane': 'var(--color_iris11)',
          'demo-highlight': 'var(--color_blue3)',
          'demo-line-number': 'var(--color_slate10)',
          'demo-picker': 'var(--color_slate5)',
          'demo-readout': 'color-mix(in srgb, var(--color_indigo2) 88%, transparent)',
          'demo-reset': 'color-mix(in srgb, var(--color_indigo2) 86%, transparent)',
          'demo-reset-muted': 'color-mix(in srgb, var(--color_indigo2) 71%, transparent)',
        },
        font: {
          ...theme.font,
          sans: "Geist, 'Noto Sans Arabic', system-ui, sans-serif",
          mono: "'Tokenami Mono', monospace",
        },
        'font-size': {
          ...theme['text-size'],

          // Fluid type
          command: 'clamp(0.8125rem,1.06vw,0.875rem)',
          hero: 'min(4.83vw, 4.375rem)',
          'hero-phone': 'min(10.6vw,3rem)',
          relative: '1em',
          'inline-code': '.72em',
          'inline-token': '.92em',
          code: 'clamp(0.8125rem,1.12vw,1rem)',
          caption: 'clamp(0.9375rem,1.2vw,1.0625rem)',
          intro: 'clamp(1.125rem,1.6vw,1.5rem)',
          description: 'clamp(1.0625rem,1.45vw,1.25rem)',
          title: 'clamp(2.125rem,3.8vw,3.375rem)',

          // Demos
          'demo-course': 'clamp(1.25rem,5.6cqw,2.125rem)',
          'demo-percent': 'clamp(1.125rem,4.9cqw,1.875rem)',
          'demo-result': 'clamp(1rem,1.2vw,1.0625rem)',
          'demo-lesson': 'clamp(1.1875rem,7.4cqw,1.875rem)',
          'demo-lesson-meta': 'clamp(0.8125rem,4.5cqw,1.0625rem)',
          'demo-line-number': '.86em',
          'demo-tab': 'clamp(0.75rem,2.65cqw,0.9375rem)',
        },
        tracking: {
          ...theme.tracking,
          nav: '-.015em',
          title: '-.045em',
          button: theme.tracking.tight,
          copy: '-.02em',
          compact: '-.055em',
          tight: theme.tracking.tighter,
          snug: '-.03em',

          // Demos
          'demo-lesson': '-.04em',
        },
        radius: {
          action: 'clamp(0.5rem,1vw,0.625rem)',
          square: '0',
          pill: theme.radii.full,
          xs: rem(7),
          xl: rem(13),
          round: '50%',
          '2xs': theme.radii.base,
          sm: theme.radii.lg,
          md: rem(9),
          lg: rem(10),
          panel: rem(17),
          'swatch-button': 'calc(var(--radius_2xs) + 0.625rem)',
          'mode-button': 'calc(var(--radius_xl) - 0.4375rem)',
          'language-group': 'calc(var(--radius_xs) + 0.25rem)',

          // Demos
          'demo-meter': '0.1875rem',
        },
        space: {
          ...theme.space,
          chip: '.5em',
          header: 'clamp(4.375rem,2.5rem + 4.25vw,6.25rem)',
          content: '0 min(6.67%,6rem)',
          hero: 'clamp(2rem,3.3vw,3rem) 0 clamp(2.5rem,1rem + 3.5vw,4.5rem)',
          'footer-garden': 'clamp(5rem,14vw,14rem)',

          // Demos
          'demo-alias-code-inset':
            'clamp(1.0625rem,1.6vw,1.3125rem) clamp(4%,2.25vw,5%) clamp(1.25rem,2vw,1.625rem)',
          'demo-canvas': 'clamp(1.875rem,3.5vw,2.875rem) clamp(5%,3vw,7%)',
          'demo-code-inset': 'clamp(1.0625rem,1.7vw,1.3125rem) clamp(0.75rem,4.4cqw,1.625rem)',
          'demo-comparison-code-inset':
            'clamp(1rem,3.5vw,1.6875rem) 3% clamp(1rem,3.5vw,1.6875rem) 9%',
          'demo-course-inset': 'clamp(1rem,5cqw,2rem)',
          'demo-disclosure-inset': '0 0 1.125rem',
          'demo-download': '14% 0 15%',
          'demo-editor-tab-inset': '0.8125rem clamp(0.625rem,3.5cqw,1.375rem)',
          'demo-file-inset': 'clamp(1.0625rem,1.6vw,1.3125rem) 0 0 clamp(4%,2.25vw,5%)',
          'demo-header-inset': '1.125rem clamp(0.875rem,4.4%,1.625rem)',
          'demo-lesson': 'clamp(1.125rem,7cqw,2rem) 0',
          'demo-physical': '0 0 0 1.5rem',
          'demo-pick': '0 .58em',
          'demo-tab-gap': 'clamp(0.375rem,1.6cqw,0.625rem)',
          'demo-usage-label-inset': '1.3125rem 0 0.875rem',
        },
        border: {
          install: '0.0625rem solid var(--color_slate7)',
          divider: '0.0625rem solid color-mix(in srgb, var(--color_paper) 21%, transparent)',
          action: '0.0625rem solid var(--color_whiteA5)',
          swatch: '0.0625rem solid var(--color_orange12)',
          none: 'none',
          panel: '0.0625rem solid var(--color_line)',
          focus: '0.125rem solid var(--color_paper)',

          // Demos
          'demo-divider': '0.0625rem solid var(--color_paper)',
          'demo-spacing': '0.0625rem dashed var(--color_edge-coral)',
          'demo-chevron': '0.125rem solid var(--color_sky12)',
          'demo-chip': '0.0625rem solid var(--color_whiteA6)',
          'demo-overlay': '0.0625rem solid var(--color_whiteA4)',
          'demo-control': '0.0625rem solid var(--color_slate9)',
        },
        gradient: {
          ...theme.gradient,
          'footer-glow':
            'radial-gradient(ellipse 31% var(--space_footer-garden) at 54% 90%, var(--color_orangeA3), var(--color_orangeA2) 46%, transparent)',
          none: 'none',
          folded: 'linear-gradient(135deg,var(--mix-bg-color) 73%,var(--mix-bg_shade) 73%)',
          garden: 'url(/paper-garden.svg)',
          hero: 'radial-gradient(ellipse at 50% 55%,var(--color_tomatoA2),transparent 55%),linear-gradient(180deg,var(--color_indigo1),var(--color_indigo2) 45%,var(--color_sky2) 81%,var(--color_night) 97%)',
          sheen: 'linear-gradient(var(--color_whiteA3),var(--color_transparent))',

          // Demos
          'demo-button-sky':
            'radial-gradient(ellipse 42% 105%,var(--color_tomatoA2),var(--color_transparent) 78%),url(/fireflies.svg) center / cover no-repeat',
          'demo-divider':
            'linear-gradient(var(--color_transparent),var(--color_slate9) 23% 77%,var(--color_transparent))',
          'demo-sky': 'radial-gradient(ellipse,var(--color_soft),var(--color_transparent) 69%)',
          'demo-menu-sky':
            'radial-gradient(circle farthest-side,var(--color_soft),var(--color_transparent))',
          radial: radialGradient,
          'demo-spacing':
            'repeating-linear-gradient(-45deg,var(--color_soft) 0 0.1875rem,var(--color_transparent) 0.1875rem 0.375rem)',
          'demo-switch-thumb':
            'radial-gradient(circle,var(--color_white) 0.375rem,var(--color_transparent) 0.4375rem)',
        },

        size: {
          ...theme.size,
          'demo-stacked-preview': 'calc(37rem + 50cqw)',
          'trail-offset': 'clamp(-8rem,-8vw,-5rem)',
          'garden-phone': '100% min(120vw, 35rem)',
          butterfly: 'clamp(18rem, min(27vw,100svh - 29rem), 25rem)',
          'butterfly-phone': 'min(68vw,19rem)',
          'lesson-crane': 'min(28cqw,9.5rem)',
          'palette-label': 'min(30ch, 100%)',
          'selector-description': 'min(54.0625rem,69%)',
          editor: 'calc(8lh + max(3.5rem, 4em) + 3.25rem)',
        },
        layout: {
          'preview-columns': `${leftPanel} 2.375rem 1fr`,
          'preview-rows': 'auto clamp(19rem,27.15vw,24.4375rem) auto',
          'comparison-columns': 'repeat(auto-fit,minmax(min(100%,25.3125rem),1fr))',
        },
        // The DS interpolates between breakpoints. These sizes follow the available width directly.
        'fluid-size': {
          viewport:
            'clamp(var(--fluid-size-min), calc(var(--fluid-size-percent) * 1vw), var(--fluid-size-max))',
          container:
            'clamp(var(--fluid-size-min), calc(var(--fluid-size-percent) * 1cqw), var(--fluid-size-max))',
        },
        'fluid-text-size-clamp': {
          ...theme['fluid-text-size-clamp'],
          'sm-lg':
            'clamp(calc(var(--fluid-text-size-min) * 1rem), calc(var(--fluid-text-size-min) * 1rem + (var(--fluid-text-size-max) - var(--fluid-text-size-min)) * (var(--preview-width) - 40rem) / 24), calc(var(--fluid-text-size-max) * 1rem))',
        },
      },
      queries: {
        ...system.queries,
        touch: '@media (pointer: coarse)',
        desktop: '@media (width > 60rem)',
        tablet: '@media (width <= 60rem)',
        phone: '@media (width <= 40rem)',
        'small-phone': '@media (width <= 30rem)',
        'small-card': '@container (width < 28rem)',
        'tiny-card': '@container (width < 21rem)',
      },
      selectors: {
        ...system.selectors,
        hover: '&:not(:disabled):hover',
        'first-choice': '&:first-of-type',
        focus: '&:focus-visible',
        interactive: '&:hover, &:focus-visible',
        pointer: '&[data-hover]:not(:disabled)',
        keyboard: '&[data-focus]',
        'keyboard-ring': '&[data-focus]::after',
        before: '&::before',
        after: '&::after',
        pressed: '&[data-pressed]',
        'pressed-ring': '[data-pressed] > &::after',
        checked: '&:checked',
        within: '&:focus-within',
        selected: '&[data-selected]',
        highlight: '&[data-highlighted]',
        'highlight-above': '[data-highlighted] + &::after',
        'highlight-below': '&:has(+ [data-highlighted])::after',
        disabled: '&:disabled',
        dragging: '&:has(> [data-dragging])',
        resizing:
          '[data-resizable]:has(> [data-resize-handle]:is(:hover,:focus-visible,[data-dragging])) &[data-readout]',
        handle: '&:is(:hover,:focus-visible,[data-dragging]) > span',
        stops: '& stop',
        'focus-handle': '[data-resize-handle]:focus-visible > &',
        unavailable: '&[data-disabled]',
      },
      properties: {
        color: ['color'],
        background: ['color', 'gradient', 'mix-bg'],
        'background-color': ['color', 'mix-bg'],
        'background-image': ['gradient'],
        'font-size': ['font-size', 'fluid-text-size-clamp'],
        'font-weight': ['weight'],
        'line-height': ['leading'],
        'font-family': ['font'],
        'letter-spacing': ['tracking'],
        padding: ['grid', 'space'],
        'padding-inline-start': ['grid', 'space'],
        'padding-left': ['grid', 'space'],
        'padding-block': ['grid', 'space', 'fluid-py-clamp'],
        'padding-inline': ['grid', 'space', 'fluid-px-clamp'],
        'padding-block-start': ['grid', 'space'],
        'padding-top': ['grid'],
        'padding-bottom': ['grid', 'space'],
        'padding-block-end': ['grid', 'space', 'fluid-pb-clamp'],
        'margin-block-start': ['grid', 'space'],
        'margin-top': ['grid', 'space', 'fluid-mt-clamp'],
        'row-gap': ['grid', 'fluid-row-gap-clamp'],
        'column-gap': ['grid'],
        gap: ['grid', 'space', 'fluid-gap-clamp'],
        'border-radius': ['radius'],
        border: ['border'],
        'border-top': ['border'],
        'border-right': ['border'],
        'border-bottom': ['border'],
        'border-left': ['border'],
        'border-block': ['border'],
        'border-inline': ['border'],
        'border-block-start': ['border'],
        'border-block-end': ['border'],
        'border-inline-start': ['border'],
        'border-inline-end': ['border'],
        'border-color': ['color'],
        'border-top-color': ['color'],
        'border-right-color': ['color'],
        'border-bottom-color': ['color'],
        'border-left-color': ['color'],
        'border-block-color': ['color'],
        'border-inline-color': ['color'],
        'border-block-start-color': ['color'],
        'border-block-end-color': ['color'],
        'border-inline-start-color': ['color'],
        'border-inline-end-color': ['color'],
        outline: ['border'],
        'outline-color': ['color'],
      },
      customProperties: {
        ...system.customProperties,
        'fluid-size-min': ['grid'],
        'fluid-size-max': ['grid'],
        'fluid-size-percent': ['number'],
        'preview-split': ['number'],
        'preview-width': ['grid', 'size'],
      },
      keyframes: {
        ...system.keyframes,
        revealCode: { from: { opacity: 0.45, transform: 'translateY(0.25rem)' } },
      },
      globalStyles: {
        '[data-butterfly], [data-butterfly] *': {
          WebkitTouchCallout: 'none',
          WebkitUserSelect: 'none',
        },
        html: {
          fontFamily: 'var(--font_sans)',
          lineHeight: 'var(--leading_normal)',
          WebkitTextSizeAdjust: '100%',
        },
        'button,input,select,textarea': { font: 'inherit' },
        'pre,code,kbd,samp': { fontFamily: 'var(--font_mono)', fontSize: 'inherit' },
        pre: { whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' },
        body: { margin: '0', minHeight: '100vh', background: 'var(--color_night)' },
        svg: { display: 'block', width: '100%', height: '100%' },
        'a,button': {
          cursor: 'pointer',
          background: 'var(--color_transparent)',
          border: 'var(--border_none)',
          padding: '0',
          borderRadius: 'var(--radius_sm)',
        },
        'a:hover,button:hover': { background: 'var(--color_whiteA1)' },
        ':is(a,button):focus-visible': {
          outline: 'var(--border_focus)',
          outlineOffset: '0.1875rem',
        },
        '*': { boxSizing: 'border-box' },
      },
    },
  });
}
