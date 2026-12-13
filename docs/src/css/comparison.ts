import { grid } from './units'
import type { Rules } from './global'
export default {
  '#compare header': {
    display: 'flex',
    'align-items': 'center',
    'justify-content': 'space-between',
    gap: grid(6),
    'flex-wrap': 'wrap',
    'margin-bottom': grid(10.5),
  },
  '#compare h2': {
    margin: '0',
    'font-size': 'var(--font-size_title)',
    'font-weight': 'var(--weight_title)',
    'letter-spacing': '-.045em',
    'line-height': '1.14',
  },
  '#compare p': {
    'font-size': 'var(--font-size_description)',
    color: 'var(--color_dim)',
    margin: '0.9375rem 0 0',
    'letter-spacing': '-.02em',
  },
  '.modes': {
    display: 'flex',
    'align-items': 'center',
    background: '#0a101b',
    border: '0.0625rem solid var(--color_divider)',
    'border-radius': '0.875rem',
    padding: grid(1.5),
    color: '#aaa6ad',
  },
  '#compare button': {
    display: 'flex',
    'align-items': 'center',
    'justify-content': 'center',
    gap: grid(2.5),
    color: 'var(--color_paper)',
    position: 'static',
    font: '520 var(--font-size_lg) var(--font_sans)',
    width: 'clamp(7.5rem,11.6vw,10.4375rem)',
    height: '3.25rem',
  },
  '#compare button[aria-pressed=true]': {
    background: '#282d39',
    'box-shadow': 'inset 0 0 0 0.0625rem #474d59',
  },
  '.modes svg': {
    width: '0.875rem',
    height: '1.625rem',
  },
  '.modes span': {
    'font-size': 'var(--font-size_brandTablet)',
    margin: '0 0.375rem',
  },
  '.sources': {
    display: 'grid',
    'grid-template-columns': 'repeat(2,minmax(0,1fr))',
    background: 'var(--color_panel)',
    border: '0.0625rem solid var(--color_sourceLine)',
    'border-radius': 'var(--radius_panel)',
    overflow: 'hidden',
  },
  '.sources article+article': {
    'border-left': '0.0625rem solid var(--color_sourceLine)',
  },
  '.sources h3': {
    display: 'flex',
    'align-items': 'center',
    margin: '0',
    padding: '1.25rem 1.625rem',
    'border-bottom': '0.0625rem solid var(--color_sourceLine)',
    font: '480 var(--font-size_lg) var(--font_sans)',
    gap: grid(3.5),
  },
  '.sources h3:before': {
    content: "'</>'",
    font: '600 var(--font-size_xl) monospace',
    color: '#ff9873',
  },
  '.sources small': {
    'margin-left': 'auto',
    color: 'var(--color_prop)',
    'font-size': 'var(--font-size_md)',
  },
  '#compare.after .sources small': { color: 'var(--color_lightCoral)' },
  '.sources pre': {
    'min-height': '13lh',
    margin: '0',
    padding: '1.6875rem 3% 1.6875rem 9%',
    'counter-reset': 'ln',
    color: 'var(--color_syntax)',
    font: 'min(1.065vw,0.9625rem)/1.92 var(--font_mono)',
    'white-space': 'pre-wrap',
    'overflow-wrap': 'anywhere',
  },
  '.sources .ln': {
    display: 'block',
    position: 'relative',
    'padding-left': '3%',
    'min-height': '1lh',
    'counter-increment': 'ln',
  },
  '.sources .ln:before': {
    content: 'counter(ln)',
    'white-space': 'nowrap',
    position: 'absolute',
    right: '103%',
    color: '#818ca0',
    'font-size': '.86em',
    'line-height': '2.23',
  },
  '.sources .hi': {
    background: 'var(--color_highlight)',
    'box-shadow': 'inset 0.1875rem 0 var(--color_prop)',
  },
  '#compare.after .sources .hi': {
    background: 'var(--color_soft)',
    'box-shadow': 'inset 0.1875rem 0 var(--color_lightCoral)',
  },
  '.sources i': {
    'font-style': 'normal',
    color: 'var(--color_string)',
  },
  '.sources b': {
    'font-weight': '400',
    color: 'var(--color_function)',
  },
  '.sources u': {
    'text-decoration': 'none',
    color: 'var(--color_keyword)',
  },
  '.sources em': {
    'font-style': 'normal',
    color: 'var(--color_prop)',
  },
  '@media (max-width:60rem)': {
    '.sources': {
      'grid-template-columns': '100%',
    },
    '.sources article+article': {
      'border-left': '0',
      'border-top': '0.0625rem solid var(--color_sourceLine)',
    },
    '.sources pre': {
      'font-size': 'clamp(0.625rem,2.15vw,1rem)',
    },
  },
  '@media (max-width:35rem)': {
    '#compare': {
      width: '92%',
    },
    '#compare button': {
      width: '33vw',
      height: '2.625rem',
      'font-size': 'var(--font-size_md)',
    },
    '.sources h3': {
      padding: grid(4),
    },
    '.sources pre': {
      'padding-block': grid(4),
      'font-size': 'clamp(0.5rem,2.31vw,0.8125rem)',
    },
  },
  '@media (prefers-reduced-motion:no-preference)': {
    html: {
      'scroll-behavior': 'smooth',
    },
    '.sources pre:not([hidden])': {
      animation: 'revealCode .24s ease-out',
    },
  },
} satisfies Rules
