import { grid } from './units'
import type { Rules } from './global'
export default {
  body: {
    margin: '0',
    'min-height': '100vh',
  },
  svg: {
    display: 'block',
    width: '100%',
    height: '100%',
  },
  'a,button': {
    cursor: 'pointer',
    background: 'transparent',
    border: '0',
    padding: '0',
    'border-radius': 'var(--radius_sm)',
  },
  'a:hover,button:hover': {
    background: '#fff1',
  },
  ':is(a,button):focus-visible': {
    outline: '0.125rem solid var(--color_coral)',
    'outline-offset': '0.1875rem',
  },
  '#Hero *': {
    'box-sizing': 'border-box',
  },
  '#Hero a': {
    color: 'inherit',
    'text-decoration': 'none',
  },
  '#Hero svg': {
    width: 'auto',
    height: 'auto',
  },
  '.heroNav,.heroNav a,.heroNav nav,.heroActions,.heroActions a,#install,.typeTools,.typeTools button,.frameworks,.palette,.swatches':
    {
      display: 'flex',
      'align-items': 'center',
    },
  '.heroNav': {
    'min-height': 'clamp(5.125rem,6.94vw,6.25rem)',
    'justify-content': 'space-between',
    'border-bottom': '0.0625rem solid #f3dcd126',
  },
  '.heroNav .brand': {
    'line-height': '1.2',
    'letter-spacing': '-.055em',
    'font-weight': '605',
    gap: grid(2.75),
  },
  '#Hero .brand svg': {
    width: '.66em',
  },
  '.heroNav nav': {
    gap: 'clamp(1.25rem,2.6vw,2.375rem)',
  },
  '.heroNav a': {
    gap: grid(2.5),
    'min-height': '2.75rem',
    'letter-spacing': '-.015em',
  },
  '.heroNav a:hover': {
    background: 'none',
    color: 'var(--color_peach)',
  },
  '.heroNav .navDivider': {
    height: '1.4375rem',
    'border-left': '0.0625rem solid #fff5e836',
  },
  '#Hero .githubIcon': {
    width: '1.5rem',
  },
  '#Hero .external': {
    width: '0.8125rem',
  },
  '#HeadingType span': {
    display: 'block',
  },
  '.typeTools': {
    font: 'clamp(0.75rem,.92vw,0.8125rem)/1.4 var(--font_mono)',
    gap: 'clamp(0.625rem,1.1vw,0.9375rem)',
    color: '#a9aab4',
    'flex-wrap': 'wrap',
  },
  '.tokenOption': {
    display: 'flex',
    gap: grid(3.5),
    'justify-content': 'space-between',
    padding: '0.4375rem 0.625rem',
    'border-radius': 'var(--radius_toast)',
    cursor: 'pointer',
  },
  '.tokenOption[data-highlighted]': { background: 'var(--color_hover)', outline: 'none' },
  '.tokenOption[data-selected]': { color: 'var(--color_lightCoral)' },
  '.tokenOption[data-disabled]': { opacity: '.45', cursor: 'default' },
  '.typeTools button': {
    font: 'inherit',
    color: 'inherit',
    'min-height': '2.625rem',
    position: 'relative',
    'white-space': 'nowrap',
    'border-radius': 'var(--radius_toast)',
    gap: '.55em',
  },
  '.typeTools button:focus-within': {
    outline: '0.0625rem solid var(--color_peach)',
    'outline-offset': '0.1875rem',
  },
  '.typeTools button:hover': {
    background: '#ff946412',
  },
  '.typeTools button:after': {
    content: "''",
    width: '0.3125rem',
    height: '0.3125rem',
    border: 'solid var(--color_peach)',
    'border-width': '0 0.09375rem 0.09375rem 0',
    transform: 'translateY(-0.125rem) rotate(45deg)',
    'margin-right': grid(0.75),
  },

  '.typeTools b': {
    'font-weight': '400',
    color: '#ffac89',
  },
  '.shortKey': {
    display: 'none',
  },
  '.heroActions': {
    gap: grid(3.5),
    'margin-top': 'clamp(2rem,4vw,3.625rem)',
    'flex-wrap': 'wrap',
  },
  '#Hero .startLink svg': {
    width: '1.375rem',
  },
  '.installBox': {
    position: 'relative',
  },
  '#install': {
    padding: '0 1.1875rem',
    gap: grid(5.5),
    color: '#eee9e5',
    'text-align': 'left',
    background: '#191e29',
    border: '0.0625rem solid #42444c',
  },
  '#install code': {
    font: 'var(--font-size_md)/1.42 var(--font_mono)',
    'white-space': 'nowrap',
  },
  '#install code span': {
    display: 'block',
  },
  '#install code span:before': {
    content: "'$ '",
    color: '#9695a2',
  },
  '#Hero #install svg': {
    width: '1.25rem',
    color: '#ddd9d7',
  },
  '#Hero .frameworks svg': {
    width: 'min(60%,17.5rem)',
  },
  '.swatches button': {
    width: '2.4375rem',
    height: '2.75rem',
    position: 'relative',
    display: 'grid',
    'place-items': 'center',
  },
  '.swatches button[aria-pressed=true]:after': {
    content: "''",
    position: 'absolute',
    width: '2.0625rem',
    height: '2.0625rem',
    'border-radius': 'var(--radius_xs)',
    border: '0.0625rem solid #ffdac3',
  },
  '.palette code': {
    font: 'var(--font-size_sm)/1.5rem var(--font_mono)',
    color: '#e0d3c7',
    'padding-left': grid(5),
    'border-left': '0.0625rem solid #fff5e838',
  },
  '@media (prefers-reduced-motion:no-preference)': {
    '#Hero linearGradient stop': {
      transition: 'stop-color .3s',
    },
  },
  '@media (max-width:89.9375rem)': {
    '.typeTools .valueWrap': {
      display: 'none',
    },
    '.typeTools': {
      'font-size': 'var(--font-size_xs)',
    },
  },
  '@media (max-width:73.75rem)': {
    '.palette code': {
      'font-size': 'var(--font-size_2xs)',
      'padding-left': grid(3),
    },
    '.heroActions': {
      gap: grid(2.5),
    },
    '#install': {
      padding: '0 0.8125rem',
      gap: grid(3),
    },
    '#install code': {
      'font-size': 'var(--font-size_sm)',
    },
    '.typeTools': {
      'font-size': 'var(--font-size_2xs)',
      gap: grid(3.5),
    },
  },
  '@media (min-width:56.3125rem) and (max-width:70.625rem)': {
    '#install code': {
      'font-size': 'var(--font-size_xs)',
    },
    '.palette code': {
      border: '0',
      padding: '0',
    },
  },
  '@media (max-width:56.25rem)': {
    '.typeTools,.heroActions': {
      'justify-content': 'center',
    },
    '.heroActions': {
      'margin-top': grid(6.5),
    },
    '#Hero .butterflyArt': {
      width: 'min(100%,31.25rem)',
      margin: '1.625rem auto 0',
      transform: 'translateX(.5%)',
    },
    '.heroNav .brand': {
      'font-size': 'var(--font-size_brandTablet)',
    },
    '.heroIntro p .phrase': {
      'white-space': 'nowrap',
    },
  },
  '@media (max-width:35rem)': {
    '.heroNav': {
      'min-height': '4.375rem',
    },
    '.heroNav .brand': {
      'font-size': 'var(--font-size_brandPhone)',
      gap: grid(1.75),
    },
    '.heroNav nav': {
      'font-size': 'var(--font-size_sm)',
      gap: grid(3.5),
    },
    '.heroNav .github span,.heroNav .external': {
      display: 'none',
    },
    '.heroActions': {
      gap: grid(2.25),
      'margin-top': grid(5.5),
    },
    '#Hero .startLink,#install': {
      height: '3.25rem',
      'border-radius': 'var(--radius_sm)',
    },
    '#Hero .startLink svg,#Hero #install svg': {
      width: '1rem',
    },
    '#install': {
      padding: '0 0.625rem',
      gap: grid(2.25),
    },
    '#install code': {
      'font-size': 'var(--font-size_2xs)',
    },
    '.typeTools': {
      gap: grid(4.5),
    },
    '.longKey': {
      display: 'none',
    },
    '.shortKey': {
      display: 'inline',
    },
    '.palette code': {
      border: '0',
      padding: '0',
      'font-size': 'var(--font-size_xs)',
    },
    '.swatches button': {
      width: '2.75rem',
    },
    '#Hero .frameworks svg': {
      width: 'min(65%,14.0625rem)',
    },
  },
  '@media (max-width:23.125rem)': {
    '.heroActions': {
      'flex-direction': 'column',
    },
    '#Hero .startLink,.installBox': {
      width: '100%',
    },
    '#install': {
      width: '100%',
      gap: grid(5.5),
    },
    '.palette code': {
      'font-size': 'var(--font-size_2xs)',
    },
  },
  '@media (min-width:70.6875rem) and (max-width:80rem)': {
    '.palette code': {
      'padding-left': grid(3.5),
      'font-size': 'var(--font-size_xs)',
    },
  },
  '@media (min-width:56.3125rem) and (max-width:75rem)': {
    '.palette code': {
      border: '0',
      padding: '0',
      'font-size': 'var(--font-size_xs)',
    },
  },
} satisfies Rules
