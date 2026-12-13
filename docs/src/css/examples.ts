import { grid } from './units'
import type { Rules } from './global'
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
    gap: grid(2.25),
    font: 'inherit',
    padding: '0.6875rem 1rem',
    'border-radius': 'var(--radius_md)',
  },
  '#labs button': {
    background: 'var(--color_control)',
    border: '0.0625rem solid var(--color_edge)',
    'font-weight': '500',
    'font-size': 'var(--font-size_md)',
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
    margin: '0.9375rem 0 0',
    color: 'var(--color_dim)',
    'font-size': 'var(--font-size_description)',
    'letter-spacing': '-.02em',
    'max-width': '52.8125rem',
    'text-wrap': 'pretty',
  },
  '#labs :is(label,.metric,.metric span,h3,footer)': {
    display: 'flex',
    'align-items': 'center',
    'flex-wrap': 'wrap',
    'justify-content': 'space-between',
    gap: grid(3),
  },
  '#specificity code': {
    font: '.92em var(--font_mono)',
    color: '#ffb392',
  },
  '#labs .toggles': {
    display: 'flex',
    'align-items': 'center',
    'justify-content': 'flex-start',
    gap: grid(5),
    margin: '1.75rem 0 2.25rem',
  },
  '#labs .toggles label': {
    'min-height': '2rem',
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
    gap: grid(2.25),
  },
  '#labs input': {
    width: '2rem',
    height: '1.125rem',
    'border-radius': '1.875rem',
    margin: '0',
    background:
      'radial-gradient(circle at 0.5625rem 0.5625rem,#fff 0.375rem,transparent 0.4375rem),#535f73',
    appearance: 'none',
    cursor: 'pointer',
  },
  '#labs input:checked': {
    background:
      'radial-gradient(circle at 1.4375rem 0.5625rem,#fff 0.375rem,transparent 0.4375rem),var(--color_coral)',
  },
  '#labs input:focus-visible': {
    outline: '0.125rem solid var(--color_coral)',
    'outline-offset': '0.1875rem',
  },
  '#labs h3': {
    'font-size': 'var(--font-size_brandPhone)',
    margin: '0',
    padding: '1.125rem 1.625rem',
    'letter-spacing': '-.03em',
    'font-weight': '520',
  },
  '#labs h3 span': {
    'font-size': 'var(--font-size_md)',
    'letter-spacing': '0',
  },
  '#labs h3 span:before': {
    content: "''",
    display: 'inline-block',
    'border-radius': 'var(--radius_round)',
    width: '0.5rem',
    height: '0.5rem',
    background: 'currentColor',
    'margin-right': grid(2),
  },
  '#labs .details': {
    padding: '1.4375rem 1.625rem 1.5625rem',
  },
  '#labs .metric span': {
    gap: grid(1.5),
  },
  '#labs .metric i': {
    width: '1.375rem',
    height: '0.375rem',
    'border-radius': '0.1875rem',
    background: '#39455a',
  },
  '#labs .metric b': {
    'margin-left': grid(1.25),
    font: 'var(--font-size_md) monospace',
  },
  '#labs pre': {
    padding: '1.125rem 1.25rem',
    margin: '1.125rem 0',
    background: 'var(--color_code)',
    border: '0.0625rem solid var(--color_hover)',
    'border-radius': '0.6875rem',
    color: 'var(--color_syntax)',
    font: 'clamp(0.8125rem,1.12vw,1rem)/1.55 var(--font_mono)',
    'min-height': 'calc(13.95em + 2.375rem)',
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
    'border-radius': '0.1875rem',
  },
  '#labs strong': {
    'font-size': 'var(--font-size_2xl)',
    'font-weight': '520',
  },
  '@media (max-width:53.75rem)': {
    '#labs .stage': {
      height: '6.875rem',
    },
    '#labs .details,#labs h3': {
      padding: grid(4.5),
    },
    '#labs .toggles': {
      gap: grid(3),
    },
    '#labs .metric': {
      'font-size': 'var(--font-size_md)',
    },
    '#labs pre': {
      padding: grid(3.5),
      'min-height': 'auto',
    },
  },
  '#compose header': {
    'margin-bottom': grid(9),
  },
  '#compose header code,#compose .recipe svg': {
    color: 'var(--color_peach)',
  },
  '#compose .cap,#compose .cap span,#compose .choices,#compose [role=group]': {
    display: 'flex',
    'align-items': 'center',
    gap: grid(2.5),
  },
  '#compose .cap': {
    'justify-content': 'space-between',
    'min-height': '3.75rem',
    padding: '0 1.625rem',
    'border-bottom': '0.0625rem solid var(--color_line)',
    'font-weight': '500',
  },
  '#compose .sample .cap': {
    'padding-block': grid(3.5),
  },
  '#compose .sample .cap span:before': {
    content: "''",
    width: '0.5rem',
    height: '0.5rem',
    'border-radius': 'var(--radius_round)',
    background: 'var(--color_live)',
  },
  '#compose .choices': {
    gap: grid(7),
  },
  '#compose [role=group]': {
    color: 'var(--color_dim)',
    'font-size': 'var(--font-size_md)',
    'font-weight': '400',
    gap: grid(1.5),
  },
  '#compose .choices button': {
    'min-width': '4.75rem',
    padding: '0.375rem 0.75rem',
    'font-size': 'var(--font-size_sm)',
    'border-radius': 'var(--radius_xs)',
  },
  '#compose .choices button:first-child': {
    'margin-left': grid(2),
  },
  '#compose .canvas': {
    display: 'grid',
    'align-content': 'center',
    'justify-items': 'center',
    gap: grid(5),
    'min-height': '13.875rem',
    background:
      'radial-gradient(ellipse 42% 105%,#ff714218,transparent 78%),radial-gradient(#c5ddff29 0.0625rem,transparent 0.0625rem) center/1.3125rem 1.3125rem',
  },
  '#compose pre': {
    background: 'transparent',
    border: '0',
    'border-radius': '0',
    margin: '0',
    padding: '1.25rem 1.625rem',
    'min-height': '0',
    'line-height': '1.55',
  },
  '#compose .recipe': {
    'border-top': '0.0625rem solid var(--color_line)',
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
    height: '10.375rem',
    overflow: 'hidden',
    'mask-image': 'linear-gradient(black 30%,transparent 85%)',
  },
  '#compose .recipe pre span': {
    display: 'block',
    'min-height': '1lh',
    width: 'max-content',
    'min-width': '100%',
    padding: '0 0.75rem',
    margin: '0 -0.75rem',
    'border-radius': '0.25rem',
  },
  '#compose .active': {
    background: '#ff815124',
    'box-shadow': 'inset 0.1875rem 0 #ff9168',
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
    padding: '0 0 1.125rem',
  },
  '#compose pre[inert]+.disclosure': {
    position: 'absolute',
    inset: 'auto 0 0',
  },
  '#labs #toggleButtonCode': {
    'white-space': 'nowrap',
    padding: '0.4375rem 1rem',
    'border-radius': '6.1875rem',
    'font-size': 'var(--font-size_sm)',
    gap: grid(2),
    'box-shadow': '0 0.1875rem 0.75rem #05081355',
  },
  '#compose .cap svg': {
    width: '1.5rem',
    height: '1.125rem',
  },
  '#compose #toggleButtonCode svg': {
    color: 'inherit',
    width: '0.875rem',
    height: '0.875rem',
  },
  '#toggleButtonCode[aria-expanded=true] svg': {
    transform: 'rotate(180deg)',
  },
  '@media (max-width:47.5rem)': {
    '#compose .sample .cap': {
      'flex-direction': 'column',
      'align-items': 'stretch',
      gap: grid(4),
    },
    '#compose .choices': {
      'justify-content': 'space-between',
      gap: grid(3),
      'flex-wrap': 'wrap',
    },
    '#compose .cap': {
      'padding-inline': grid(4),
    },
    '#compose .canvas': {
      'min-height': '11.5rem',
    },
    '#compose .recipe pre': {
      padding: grid(4),
      'font-size': 'var(--font-size_xs)',
    },
    '#compose .recipe pre[inert]': {
      height: '8.75rem',
    },
  },
  '@media (max-width:35.3125rem)': {
    '#compose .choices': {
      display: 'grid',
      'grid-template-columns': '100%',
      gap: grid(2.5),
    },
    '#compose [role=group]': {
      display: 'grid',
      'grid-template-columns': '1fr 1.5fr 1.5fr',
    },
    '#compose .choices button': {
      'min-width': '0',
      padding: grid(1.5),
    },
    '#compose .choices button:first-child': {
      'margin-left': '0',
    },
  },
} satisfies Rules
