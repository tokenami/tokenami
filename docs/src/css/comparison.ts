export default {
  '#compare header': {
    display: 'flex',
    'align-items': 'center',
    'justify-content': 'space-between',
    gap: '24px',
    'flex-wrap': 'wrap',
    'margin-bottom': '42px',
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
    margin: '15px 0 0',
    'letter-spacing': '-.02em',
  },
  '.modes': {
    display: 'flex',
    'align-items': 'center',
    background: '#0a101b',
    border: '1px solid var(--color_divider)',
    'border-radius': '14px',
    padding: '6px',
    color: '#aaa6ad',
  },
  '#compare button': {
    display: 'flex',
    'align-items': 'center',
    'justify-content': 'center',
    gap: '10px',
    color: 'var(--color_paper)',
    position: 'static',
    font: '520 17px var(--font_sans)',
    width: 'clamp(120px,11.6vw,167px)',
    height: '52px',
  },
  '#compare button[aria-pressed=true]': {
    background: '#282d39',
    'box-shadow': 'inset 0 0 0 1px #474d59',
  },
  '.modes svg': {
    width: '14px',
    height: '26px',
  },
  '.modes span': {
    'font-size': '26px',
    margin: '0 6px',
  },
  '.sources': {
    display: 'grid',
    'grid-template-columns': 'repeat(2,minmax(0,1fr))',
    background: 'var(--color_panel)',
    border: '1px solid var(--color_sourceLine)',
    'border-radius': 'var(--radius_panel)',
    overflow: 'hidden',
  },
  '.sources article+article': {
    'border-left': '1px solid var(--color_sourceLine)',
  },
  '.sources h3': {
    display: 'flex',
    'align-items': 'center',
    margin: '0',
    padding: '20px 26px',
    'border-bottom': '1px solid var(--color_sourceLine)',
    font: '480 17px var(--font_sans)',
    gap: '14px',
  },
  '.sources h3:before': {
    content: "'</>'",
    font: '600 18px monospace',
    color: '#ff9873',
  },
  '.sources small': {
    'margin-left': 'auto',
    color: 'var(--color_prop)',
    'font-size': '15px',
  },
  '#compare.after .sources small': { color: 'var(--color_lightCoral)' },
  '.sources pre': {
    'min-height': '13lh',
    margin: '0',
    padding: '27px 3% 27px 9%',
    'counter-reset': 'ln',
    color: 'var(--color_syntax)',
    font: 'min(1.065vw,15.4px)/1.92 var(--font_mono)',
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
    'box-shadow': 'inset 3px 0 var(--color_prop)',
  },
  '#compare.after .sources .hi': {
    background: 'var(--color_soft)',
    'box-shadow': 'inset 3px 0 var(--color_lightCoral)',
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
  '@media (max-width:960px)': {
    '.sources': {
      'grid-template-columns': '100%',
    },
    '.sources article+article': {
      'border-left': '0',
      'border-top': '1px solid var(--color_sourceLine)',
    },
    '.sources pre': {
      'font-size': 'clamp(10px,2.15vw,16px)',
    },
  },
  '@media (max-width:560px)': {
    '#compare': {
      width: '92%',
    },
    '#compare button': {
      width: '33vw',
      height: '42px',
      'font-size': '15px',
    },
    '.sources h3': {
      padding: '16px',
    },
    '.sources pre': {
      'padding-block': '16px',
      'font-size': 'clamp(8px,2.31vw,13px)',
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
}
