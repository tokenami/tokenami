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
    outline: '2px solid var(--color_coral)',
    'outline-offset': '3px',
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
    'min-height': 'clamp(82px,6.94vw,100px)',
    'justify-content': 'space-between',
    'border-bottom': '1px solid #f3dcd126',
  },
  '.heroNav .brand': {
    'line-height': '1.2',
    'letter-spacing': '-.055em',
    'font-weight': '605',
    gap: '11px',
  },
  '#Hero .brand svg': {
    width: '.66em',
  },
  '.heroNav nav': {
    gap: 'clamp(20px,2.6vw,38px)',
  },
  '.heroNav a': {
    gap: '10px',
    'min-height': '44px',
    'letter-spacing': '-.015em',
  },
  '.heroNav a:hover': {
    background: 'none',
    color: 'var(--color_peach)',
  },
  '.heroNav .navDivider': {
    height: '23px',
    'border-left': '1px solid #fff5e836',
  },
  '#Hero .githubIcon': {
    width: '24px',
  },
  '#Hero .external': {
    width: '13px',
  },
  '#HeadingType span': {
    display: 'block',
  },
  '.typeTools': {
    font: 'clamp(12px,.92vw,13px)/1.4 var(--font_mono)',
    gap: 'clamp(10px,1.1vw,15px)',
    color: '#a9aab4',
    'flex-wrap': 'wrap',
  },
  '.tokenOption': {
    display: 'flex',
    gap: '14px',
    'justify-content': 'space-between',
    padding: '7px 10px',
    'border-radius': '6px',
    cursor: 'pointer',
  },
  '.tokenOption[data-highlighted]': { background: 'var(--color_hover)', outline: 'none' },
  '.tokenOption[data-selected]': { color: 'var(--color_lightCoral)' },
  '.tokenOption[data-disabled]': { opacity: '.45', cursor: 'default' },
  '.typeTools button': {
    font: 'inherit',
    color: 'inherit',
    'min-height': '42px',
    position: 'relative',
    'white-space': 'nowrap',
    'border-radius': '6px',
    gap: '.55em',
  },
  '.typeTools button:focus-within': {
    outline: '1px solid var(--color_peach)',
    'outline-offset': '3px',
  },
  '.typeTools button:hover': {
    background: '#ff946412',
  },
  '.typeTools button:after': {
    content: "''",
    width: '5px',
    height: '5px',
    border: 'solid var(--color_peach)',
    'border-width': '0 1.5px 1.5px 0',
    transform: 'translateY(-2px) rotate(45deg)',
    'margin-right': '3px',
  },

  '.typeTools b': {
    'font-weight': '400',
    color: '#ffac89',
  },
  '.shortKey': {
    display: 'none',
  },
  '.heroActions': {
    gap: '14px',
    'margin-top': 'clamp(32px,4vw,58px)',
    'flex-wrap': 'wrap',
  },
  '#Hero .startLink svg': {
    width: '22px',
  },
  '.installBox': {
    position: 'relative',
  },
  '#install': {
    padding: '0 19px',
    gap: '22px',
    color: '#eee9e5',
    'text-align': 'left',
    background: '#191e29',
    border: '1px solid #42444c',
  },
  '#install code': {
    font: '15px/1.42 var(--font_mono)',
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
    width: '20px',
    color: '#ddd9d7',
  },
  '#Hero .frameworks svg': {
    width: 'min(60%,280px)',
  },
  '.swatches button': {
    width: '39px',
    height: '44px',
    position: 'relative',
    display: 'grid',
    'place-items': 'center',
  },
  '.swatches button[aria-pressed=true]:after': {
    content: "''",
    position: 'absolute',
    width: '33px',
    height: '33px',
    'border-radius': '7px',
    border: '1px solid #ffdac3',
  },
  '.palette code': {
    font: '14px/24px var(--font_mono)',
    color: '#e0d3c7',
    'padding-left': '20px',
    'border-left': '1px solid #fff5e838',
  },
  '@media (prefers-reduced-motion:no-preference)': {
    '#Hero linearGradient stop': {
      transition: 'stop-color .3s',
    },
  },
  '@media (max-width:1439px)': {
    '.typeTools .valueWrap': {
      display: 'none',
    },
    '.typeTools': {
      'font-size': '13px',
    },
  },
  '@media (max-width:1180px)': {
    '.palette code': {
      'font-size': '12px',
      'padding-left': '12px',
    },
    '.heroActions': {
      gap: '10px',
    },
    '#install': {
      padding: '0 13px',
      gap: '12px',
    },
    '#install code': {
      'font-size': '14px',
    },
    '.typeTools': {
      'font-size': '12px',
      gap: '14px',
    },
  },
  '@media (min-width:901px) and (max-width:1130px)': {
    '#install code': {
      'font-size': '13px',
    },
    '.palette code': {
      border: '0',
      padding: '0',
    },
  },
  '@media (max-width:900px)': {
    '.typeTools,.heroActions': {
      'justify-content': 'center',
    },
    '.heroActions': {
      'margin-top': '26px',
    },
    '#Hero .butterflyArt': {
      width: 'min(100%,500px)',
      margin: '26px auto 0',
      transform: 'translateX(.5%)',
    },
    '.heroNav .brand': {
      'font-size': '26px',
    },
    '.heroIntro p .phrase': {
      'white-space': 'nowrap',
    },
  },
  '@media (max-width:560px)': {
    '.heroNav': {
      'min-height': '70px',
    },
    '.heroNav .brand': {
      'font-size': '23px',
      gap: '7px',
    },
    '.heroNav nav': {
      'font-size': '14px',
      gap: '14px',
    },
    '.heroNav .github span,.heroNav .external': {
      display: 'none',
    },
    '.heroActions': {
      gap: '9px',
      'margin-top': '22px',
    },
    '#Hero .startLink,#install': {
      height: '52px',
      'border-radius': 'var(--radius_sm)',
    },
    '#Hero .startLink svg,#Hero #install svg': {
      width: '16px',
    },
    '#install': {
      padding: '0 10px',
      gap: '9px',
    },
    '#install code': {
      'font-size': '12px',
    },
    '.typeTools': {
      gap: '18px',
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
      'font-size': '13px',
    },
    '.swatches button': {
      width: '44px',
    },
    '#Hero .frameworks svg': {
      width: 'min(65%,225px)',
    },
  },
  '@media (max-width:370px)': {
    '.heroActions': {
      'flex-direction': 'column',
    },
    '#Hero .startLink,.installBox': {
      width: '100%',
    },
    '#install': {
      width: '100%',
      gap: '22px',
    },
    '.palette code': {
      'font-size': '12px',
    },
  },
  '@media (min-width:1131px) and (max-width:1280px)': {
    '.palette code': {
      'padding-left': '14px',
      'font-size': '13px',
    },
  },
  '@media (min-width:901px) and (max-width:1200px)': {
    '.palette code': {
      border: '0',
      padding: '0',
      'font-size': '13px',
    },
  },
}
