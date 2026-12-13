export default {
  body: {
    background: 'var(--color_night)',
  },
  '#labs *': {
    'box-sizing': 'border-box',
  },
  '#labs :is(a,button)': {
    position: 'static',
    display: 'inline-flex',
    'align-items': 'center',
    'justify-content': 'center',
    color: 'inherit',
    'text-decoration': 'none',
    gap: '9px',
    font: 'inherit',
    padding: '11px 16px',
    'border-radius': 'var(--radius_md)',
  },
  '#labs button': {
    background: 'var(--color_control)',
    border: '1px solid var(--color_edge)',
    'font-weight': '500',
    'font-size': '15px',
  },
  '#labs button:hover,#labs a:hover': {
    background: 'var(--color_hover)',
  },
  '#labs button[aria-pressed=true]': {
    background: 'var(--color_soft)',
    'border-color': 'var(--color_edgeCoral)',
    color: 'var(--color_lightCoral)',
  },
  '#labs h2': {
    margin: '0',
    'font-size': 'var(--font-size_title)',
    'line-height': '1.14',
    'font-weight': 'var(--weight_title)',
    'letter-spacing': '-.045em',
  },
  '#labs p': {
    margin: '15px 0 0',
    color: 'var(--color_dim)',
    'font-size': 'var(--font-size_description)',
    'letter-spacing': '-.02em',
    'max-width': '845px',
    'text-wrap': 'pretty',
  },
  '#labs :is(label,.metric,.metric span,h3,footer)': {
    display: 'flex',
    'align-items': 'center',
    'flex-wrap': 'wrap',
    'justify-content': 'space-between',
    gap: '12px',
  },
  '#specificity code': {
    font: '.92em var(--font_mono)',
    color: '#ffb392',
  },
  '#labs .toggles': {
    display: 'flex',
    'align-items': 'center',
    'justify-content': 'flex-start',
    gap: '20px',
    margin: '28px 0 36px',
  },
  '#labs .toggles label': {
    'min-height': '32px',
  },
  '#labs #weights i:nth-child(-n+2)': {
    background: 'var(--color_coral)',
  },
  '#labs #flat i:first-child': {
    background: 'var(--color_mint)',
  },
  '#labs .details pre': {
    'margin-bottom': '0',
  },
  '#labs label': {
    cursor: 'pointer',
    gap: '9px',
  },
  '#labs input': {
    width: '32px',
    height: '18px',
    'border-radius': '30px',
    margin: '0',
    background: 'radial-gradient(circle at 9px 9px,#fff 6px,transparent 7px),#535f73',
    appearance: 'none',
    cursor: 'pointer',
  },
  '#labs input:checked': {
    background: 'radial-gradient(circle at 23px 9px,#fff 6px,transparent 7px),var(--color_coral)',
  },
  '#labs input:focus-visible': {
    outline: '2px solid var(--color_coral)',
    'outline-offset': '3px',
  },
  '#labs h3': {
    'font-size': '23px',
    margin: '0',
    padding: '18px 26px',
    'letter-spacing': '-.03em',
    'font-weight': '520',
  },
  '#labs h3 span': {
    'font-size': '15px',
    'letter-spacing': '0',
  },
  '#labs h3 span:before': {
    content: "''",
    display: 'inline-block',
    'border-radius': '50%',
    width: '8px',
    height: '8px',
    background: 'currentColor',
    'margin-right': '8px',
  },
  '#labs .details': {
    padding: '23px 26px 25px',
  },
  '#labs .metric span': {
    gap: '6px',
  },
  '#labs .metric i': {
    width: '22px',
    height: '6px',
    'border-radius': '3px',
    background: '#39455a',
  },
  '#labs .metric b': {
    'margin-left': '5px',
    font: '15px monospace',
  },
  '#labs pre': {
    padding: '18px 20px',
    margin: '18px 0',
    background: 'var(--color_code)',
    border: '1px solid var(--color_hover)',
    'border-radius': '11px',
    color: 'var(--color_syntax)',
    font: 'clamp(13px,1.12vw,16px)/1.55 var(--font_mono)',
    'min-height': 'calc(13.95em + 38px)',
    'white-space': 'pre-wrap',
    'overflow-wrap': 'anywhere',
  },
  '#labs em': {
    'font-style': 'normal',
    color: 'var(--color_string)',
  },
  '#labs mark': {
    color: 'var(--color_lightCoral)',
    background: 'var(--color_soft)',
    'border-radius': '3px',
  },
  '#labs strong': {
    'font-size': '20px',
    'font-weight': '520',
  },
  '@media (max-width:860px)': {
    '#labs .stage': {
      height: '110px',
    },
    '#labs .details,#labs h3': {
      padding: '18px',
    },
    '#labs .toggles': {
      gap: '12px',
    },
    '#labs .metric': {
      'font-size': '15px',
    },
    '#labs pre': {
      padding: '14px',
      'min-height': 'auto',
    },
  },
  '#compose header': {
    'margin-bottom': '36px',
  },
  '#compose header code,#compose .recipe svg': {
    color: 'var(--color_peach)',
  },
  '#compose .cap,#compose .cap span,#compose .choices,#compose [role=group]': {
    display: 'flex',
    'align-items': 'center',
    gap: '10px',
  },
  '#compose .cap': {
    'justify-content': 'space-between',
    'min-height': '60px',
    padding: '0 26px',
    'border-bottom': '1px solid var(--color_line)',
    'font-weight': '500',
  },
  '#compose .sample .cap': {
    'padding-block': '14px',
  },
  '#compose .sample .cap span:before': {
    content: "''",
    width: '8px',
    height: '8px',
    'border-radius': '50%',
    background: 'var(--color_live)',
  },
  '#compose .choices': {
    gap: '28px',
  },
  '#compose [role=group]': {
    color: 'var(--color_dim)',
    'font-size': '15px',
    'font-weight': '400',
    gap: '6px',
  },
  '#compose .choices button': {
    'min-width': '76px',
    padding: '6px 12px',
    'font-size': '14px',
    'border-radius': '7px',
  },
  '#compose .choices button:first-child': {
    'margin-left': '8px',
  },
  '#compose .canvas': {
    display: 'grid',
    'align-content': 'center',
    'justify-items': 'center',
    gap: '20px',
    'min-height': '222px',
    background:
      'radial-gradient(ellipse 42% 105%,#ff714218,transparent 78%),radial-gradient(#c5ddff29 1px,transparent 1px) center/21px 21px',
  },
  '#compose pre': {
    background: 'transparent',
    border: '0',
    'border-radius': '0',
    margin: '0',
    padding: '20px 26px',
    'min-height': '0',
    'line-height': '1.55',
  },
  '#compose .recipe': {
    'border-top': '1px solid var(--color_line)',
  },
  '#compose .snippet': {
    position: 'relative',
    background: 'var(--color_code)',
  },
  '#compose .recipe pre': {
    'white-space': 'pre',
    'overflow-x': 'auto',
  },
  '#compose .recipe pre[inert]': {
    height: '166px',
    overflow: 'hidden',
    'mask-image': 'linear-gradient(black 30%,transparent 85%)',
  },
  '#compose .recipe pre span': {
    display: 'block',
    'min-height': '1lh',
    width: 'max-content',
    'min-width': '100%',
    padding: '0 12px',
    margin: '0 -12px',
    'border-radius': '4px',
  },
  '#compose .active': {
    background: '#ff815124',
    'box-shadow': 'inset 3px 0 #ff9168',
  },
  '#compose pre i': {
    'font-style': 'normal',
  },
  '#compose .string': {
    color: 'var(--color_string)',
  },
  '#compose .keyword': {
    color: 'var(--color_keyword)',
  },
  '#compose :is(.tag,.key,.number)': {
    color: 'var(--color_tag)',
  },
  '#compose :is(.property,.variable)': {
    color: 'var(--color_prop)',
  },
  '#compose .call': {
    color: 'var(--color_function)',
  },
  '#compose .disclosure': {
    display: 'flex',
    'justify-content': 'center',
    padding: '0 0 18px',
  },
  '#compose pre[inert]+.disclosure': {
    position: 'absolute',
    inset: 'auto 0 0',
  },
  '#labs #toggleButtonCode': {
    'white-space': 'nowrap',
    padding: '7px 16px',
    'border-radius': '99px',
    'font-size': '14px',
    gap: '8px',
    'box-shadow': '0 3px 12px #05081355',
  },
  '#compose .cap svg': {
    width: '24px',
    height: '18px',
  },
  '#compose #toggleButtonCode svg': {
    color: 'inherit',
    width: '14px',
    height: '14px',
  },
  '#toggleButtonCode[aria-expanded=true] svg': {
    transform: 'rotate(180deg)',
  },
  '@media (max-width:760px)': {
    '#compose .sample .cap': {
      'flex-direction': 'column',
      'align-items': 'stretch',
      gap: '16px',
    },
    '#compose .choices': {
      'justify-content': 'space-between',
      gap: '12px',
      'flex-wrap': 'wrap',
    },
    '#compose .cap': {
      'padding-inline': '16px',
    },
    '#compose .canvas': {
      'min-height': '184px',
    },
    '#compose .recipe pre': {
      padding: '16px',
      'font-size': '13px',
    },
    '#compose .recipe pre[inert]': {
      height: '140px',
    },
  },
  '@media (max-width:565px)': {
    '#compose .choices': {
      display: 'grid',
      'grid-template-columns': '100%',
      gap: '10px',
    },
    '#compose [role=group]': {
      display: 'grid',
      'grid-template-columns': '1fr 1.5fr 1.5fr',
    },
    '#compose .choices button': {
      'min-width': '0',
      padding: '6px',
    },
    '#compose .choices button:first-child': {
      'margin-left': '0',
    },
  },
}
