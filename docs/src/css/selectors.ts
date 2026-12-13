export default {
  '#labs .stage button': {
    display: 'inline-flex',
    gap: '6px',
    font: '550 18px var(--font_sans)',
    background: '#202939',
    padding: '15px 27px',
    border: 'none',
    'border-radius': 'var(--radius_lg)',
    'outline-offset': '5px',
  },
  '#labs .stage button[data-focus]': { outline: '2px solid #a6a9ff' },
  '#labs .plainMenu:not(:disabled)[data-hover]': { color: 'coral' },
  '#labs .plainMenu[data-focus]': { color: 'plum' },
  '#keyboard code': {
    font: '.92em var(--font_mono)',
    color: '#ffb392',
    'white-space': 'nowrap',
  },
  '#keyboard header p': {
    'max-width': '865px',
  },
  '#keyboard .keyEditor': {
    'border-right': '1px solid var(--color_line)',
    background: 'var(--color_editor)',
  },
  '#keyboard .keyBar,#keyboard .keyBar>div,#keyboard .keyReadout': {
    display: 'flex',
    'align-items': 'center',
    gap: '12px',
  },
  '#keyboard .keyBar': {
    padding: '13px 26px',
    'min-height': '72px',
    'justify-content': 'space-between',
    'border-bottom': '1px solid var(--color_line)',
    font: '500 17px var(--font_sans)',
    background: 'var(--color_panel)',
  },
  '#keyboard .keyBar svg': {
    width: '22px',
    height: '20px',
  },
  '#keyboard label': {
    font: '400 15px var(--font_sans)',
    color: 'var(--color_dim)',
    gap: '9px',
  },
  '#keyboard .keyBar i': {
    height: '8px',
    width: '8px',
    'border-radius': '50%',
    background: 'var(--color_mint)',
  },
  '#keyboard .keyBody': {
    padding: '33px 29px 32px',
    background: 'var(--color_editor)',
  },
  '#keyboard pre': {
    'min-height': '0',
    padding: '0',
    border: '0',
    margin: '0',
    background: 'none',
    'line-height': '1.7',
    'font-size': 'clamp(14px,1.18vw,17px)',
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
    gap: '36px',
    padding: '44px 26px 36px',
    flex: '1',
    background:
      'radial-gradient(ellipse,var(--color_soft),transparent 68%),radial-gradient(#c5ddff2a .9px,transparent 1px) center/21px 21px',
  },
  '#origamiLinks': {
    width: 'min(100%,520px)',
    display: 'block',
  },
  '#keyboard .keyReadout': {
    font: '14px var(--font_mono)',
    color: 'var(--color_dim)',
    'justify-content': 'center',
    gap: '10px',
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
    padding: '3px 9px',
    'border-radius': '5px',
    'min-width': '45px',
    'text-align': 'center',
  },
  '#keyboard b[data-on]': {
    color: 'var(--color_string)',
    background: '#1d3836',
  },
  '@media (max-width:1050px)': {
    '#keyboard .keyBar': {
      padding: '12px 16px',
      'font-size': '15px',
    },
    '#keyboard .keyBody': {
      padding: '25px 16px',
    },
    '#keyboard .keySurface': {
      padding: '32px 20px',
    },
  },
  '@media (max-width:860px)': {
    '#keyboard .keyEditor': {
      border: '0',
      'border-bottom': '1px solid var(--color_line)',
    },
    '#keyboard .keyBar': {
      'min-height': '62px',
      'flex-wrap': 'wrap',
    },
    '#keyboard .keySurface': {
      gap: '28px',
    },
    '#keyboard .keyBody': {
      padding: '22px',
    },
  },
  '@media (max-width:460px)': {
    '#keyboard .keyBar': {
      gap: '7px',
      'font-size': '14px',
      padding: '12px',
    },
    '#keyboard .keyBar>div': {
      gap: '6px',
    },
    '#keyboard .keyBar svg': {
      display: 'none',
    },
    '#keyboard label': {
      'font-size': '14px',
    },
    '#keyboard .keyBody': {
      padding: '18px 13px',
    },
    '#keyboard .keyReadout': {
      gap: '6px',
      'font-size': '12px',
    },
    '#keyboard pre': {
      'font-size': '12px',
    },
    '#keyboard .keySurface': {
      'padding-inline': '14px',
    },
  },
  '#keyboard #keySource': {
    width: '20ch',
    'text-align': 'right',
  },
  '#keyboard .usageLabel': {
    'font-size': '15px',
    color: '#afb9c8',
    'border-top': '1px solid #2b3444',
    padding: '21px 0 14px',
    'margin-top': '28px',
  },
  '#keyboard .keyBody pre:last-child span': {
    color: '#b5bcff',
  },
}
