import { grid } from './units'
import type { Rules } from './global'
export default {
  '#labs .stage button': {
    display: 'inline-flex',
    gap: grid(1.5),
    font: '550 var(--font-size_xl) var(--font_sans)',
    background: '#202939',
    padding: '0.9375rem 1.6875rem',
    border: 'none',
    'border-radius': 'var(--radius_lg)',
    'outline-offset': '0.3125rem',
  },
  '#labs .stage button[data-focus]': { outline: '0.125rem solid #a6a9ff' },
  '#labs .plainMenu:not(:disabled)[data-hover]': { color: 'coral' },
  '#labs .plainMenu[data-focus]': { color: 'plum' },
  '#keyboard code': {
    font: '.92em var(--font_mono)',
    color: '#ffb392',
    'white-space': 'nowrap',
  },
  '#keyboard header p': {
    'max-width': '54.0625rem',
  },
  '#keyboard .keyEditor': {
    'border-right': '0.0625rem solid var(--color_line)',
    background: 'var(--color_editor)',
  },
  '#keyboard .keyBar,#keyboard .keyBar>div,#keyboard .keyReadout': {
    display: 'flex',
    'align-items': 'center',
    gap: grid(3),
  },
  '#keyboard .keyBar': {
    padding: '0.8125rem 1.625rem',
    'min-height': '4.5rem',
    'justify-content': 'space-between',
    'border-bottom': '0.0625rem solid var(--color_line)',
    font: '500 var(--font-size_lg) var(--font_sans)',
    background: 'var(--color_panel)',
  },
  '#keyboard .keyBar svg': {
    width: '1.375rem',
    height: '1.25rem',
  },
  '#keyboard label': {
    font: '400 var(--font-size_md) var(--font_sans)',
    color: 'var(--color_dim)',
    gap: grid(2.25),
  },
  '#keyboard .keyBar i': {
    height: '0.5rem',
    width: '0.5rem',
    'border-radius': 'var(--radius_round)',
    background: 'var(--color_mint)',
  },
  '#keyboard .keyBody': {
    padding: '2.0625rem 1.8125rem 2rem',
    background: 'var(--color_editor)',
  },
  '#keyboard pre': {
    'min-height': '0',
    padding: '0',
    border: '0',
    margin: '0',
    background: 'none',
    'line-height': '1.7',
    'font-size': 'clamp(0.875rem,1.18vw,1.0625rem)',
  },
  '#keyboard .keyBody pre:last-child': {
    'min-height': '6.8em',
  },
  '#keyboard .keyBody pre:first-child span': {
    color: '#b5bcff',
  },
  '#keyboard .keyPreview': {
    display: 'flex',
    'flex-direction': 'column',
  },
  '#keyboard .keySurface': {
    display: 'flex',
    'flex-direction': 'column',
    'justify-content': 'center',
    'align-items': 'center',
    gap: grid(9),
    padding: '2.75rem 1.625rem 2.25rem',
    flex: '1',
    background:
      'radial-gradient(ellipse,var(--color_soft),transparent 68%),radial-gradient(#c5ddff2a 0.05625rem,transparent 0.0625rem) center/1.3125rem 1.3125rem',
  },
  '#origamiLinks': {
    width: 'min(100%,32.5rem)',
    display: 'block',
  },
  '#keyboard .keyReadout': {
    font: 'var(--font-size_sm) var(--font_mono)',
    color: 'var(--color_dim)',
    'justify-content': 'center',
    gap: grid(2.5),
    'flex-wrap': 'wrap',
  },
  '#keyboard .keyReadout code': {
    color: 'var(--color_paper)',
    'font-size': 'inherit',
  },
  '#keyboard .keyReadout b': {
    'font-weight': '500',
    color: 'var(--color_dim)',
    background: 'var(--color_hover)',
    padding: '0.1875rem 0.5625rem',
    'border-radius': '0.3125rem',
    'min-width': '2.8125rem',
    'text-align': 'center',
  },
  '#keyboard b[data-on]': {
    color: 'var(--color_string)',
    background: '#1d3836',
  },
  '@media (max-width:65.625rem)': {
    '#keyboard .keyBar': {
      padding: '0.75rem 1rem',
      'font-size': 'var(--font-size_md)',
    },
    '#keyboard .keyBody': {
      padding: '1.5625rem 1rem',
    },
    '#keyboard .keySurface': {
      padding: '2rem 1.25rem',
    },
  },
  '@media (max-width:53.75rem)': {
    '#keyboard .keyEditor': {
      border: '0',
      'border-bottom': '0.0625rem solid var(--color_line)',
    },
    '#keyboard .keyBar': {
      'min-height': '3.875rem',
      'flex-wrap': 'wrap',
    },
    '#keyboard .keySurface': {
      gap: grid(7),
    },
    '#keyboard .keyBody': {
      padding: grid(5.5),
    },
  },
  '@media (max-width:28.75rem)': {
    '#keyboard .keyBar': {
      gap: grid(1.75),
      'font-size': 'var(--font-size_sm)',
      padding: grid(3),
    },
    '#keyboard .keyBar>div': {
      gap: grid(1.5),
    },
    '#keyboard .keyBar svg': {
      display: 'none',
    },
    '#keyboard label': {
      'font-size': 'var(--font-size_sm)',
    },
    '#keyboard .keyBody': {
      padding: '1.125rem 0.8125rem',
    },
    '#keyboard .keyReadout': {
      gap: grid(1.5),
      'font-size': 'var(--font-size_2xs)',
    },
    '#keyboard pre': {
      'font-size': 'var(--font-size_2xs)',
    },
    '#keyboard .keySurface': {
      'padding-inline': grid(3.5),
    },
  },
  '#keyboard #keySource': {
    width: '20ch',
    'text-align': 'right',
  },
  '#keyboard .usageLabel': {
    'font-size': 'var(--font-size_md)',
    color: '#afb9c8',
    'border-top': '0.0625rem solid #2b3444',
    padding: '1.3125rem 0 0.875rem',
    'margin-top': grid(7),
  },
  '#keyboard .keyBody pre:last-child span': {
    color: '#b5bcff',
  },
} satisfies Rules
