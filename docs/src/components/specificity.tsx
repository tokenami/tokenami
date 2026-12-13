'use client'
import { ConfigCode } from './config-code'
import { createContext } from 'react'
import { useRequiredContext } from './use-required-context'
import { useState } from 'react'
import { css, type TokenamiStyle } from '@/css'
import { Panel } from './panel'

const stage = css({
  '--display': 'grid',
  '--place-items': 'center',
  '--height': '7.5rem',
  '--stack_height': '6.875rem',
  '--border-block': '0.0625rem solid var(--color_line)',
  '--background': 'var(--gradient_demoDots)',
})
function Menu({
  hovered,
  focused,
  tokenami,
  className,
  style,
}: TokenamiStyle<{ className?: string; hovered: boolean; focused: boolean; tokenami: boolean }>) {
  const [cn, sx] = menu({ tokenami })
  return (
    <button
      inert
      className={cn(tokenami ? 'tkMenu' : 'plainMenu', className)}
      data-hover={hovered ? '' : undefined}
      data-focus={focused ? '' : undefined}
      style={sx(
        !tokenami && {
          '--color': hovered
            ? 'var(--color_demoHover)'
            : focused
              ? 'var(--color_demoFocus)'
              : 'var(--color_paper)',
        },
        style,
      )}
    >
      Menu
      <svg
        aria-hidden="true"
        viewBox="0 0 10 10"
        fill="none"
        style={css({
          '--width': '0.625rem',
          '--height': '0.625rem',
          '--color': 'var(--color_current)',
        })}
      >
        <path
          d="M1.5 3.25 5 6.75 8.5 3.25"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  )
}
const status = (winner: string) =>
  css({
    '--color':
      winner === 'Hover'
        ? 'var(--color_demoHover)'
        : winner === 'Focus'
          ? 'var(--color_demoFocus)'
          : 'var(--color_paper)',
  })

function useStates() {
  const [hovered, setHovered] = useState(true),
    [focused, setFocused] = useState(true)
  return { hovered, focused, setHovered, setFocused }
}
const Context = createContext<ReturnType<typeof useStates> | null>(null)
export function Root({ children }: React.PropsWithChildren) {
  const state = useStates()
  return (
    <section
      style={css({ '--padding': 'var(--space_section)' })}
      id="specificity"
      aria-labelledby="specificTitle"
    >
      <header>
        <h2
          style={css({
            '--margin': '0',
            '--font-size': 'var(--font-size_title)',
            '--line-height': '1.14',
            '--font-weight': 'var(--weight_title)',
            '--letter-spacing': 'var(--tracking_title)',
          })}
          id="specificTitle"
        >
          Scale without specificity creep
        </h2>
        <p
          style={css({
            '--margin': '0.9375rem 0 0',
            '--color': 'var(--color_dim)',
            '--font-size': 'var(--font-size_description)',
            '--letter-spacing': 'var(--tracking_copy)',
            '--max-width': '52.8125rem',
            '--text-wrap': 'pretty',
          })}
        >
          Define selectors in your Tokenami config to flatten their specificity. When multiple
          selectors set the same property, specificity follows theme order regardless of any new
          conditions you add in the future.
        </p>
      </header>
      <Context.Provider value={state}>{children}</Context.Provider>{' '}
    </section>
  )
}

export function Controls() {
  const { hovered, focused, setHovered, setFocused } = useRequiredContext(Context)
  return (
    <div
      style={css({
        '--display': 'flex',
        '--align-items': 'center',
        '--justify-content': 'flex-start',
        '--gap': 5,
        '--margin': '1.75rem 0 2.25rem',
        '--stack_gap': 3,
      })}
      className="toggles"
      role="group"
      aria-label="Preview button states"
    >
      <label style={switchLabelStyle}>
        <input
          style={switchInputStyle}
          type="checkbox"
          id="hovered"
          checked={hovered}
          onChange={(e) => setHovered(e.target.checked)}
        />
        Hover
      </label>
      <label style={switchLabelStyle}>
        <input
          style={switchInputStyle}
          type="checkbox"
          id="focused"
          checked={focused}
          onChange={(e) => setFocused(e.target.checked)}
        />
        Focus
      </label>
    </div>
  )
}
export function Panels({ children }: React.PropsWithChildren) {
  return (
    <div
      className="meters"
      style={css({
        '--display': 'grid',
        '--grid-template-columns': 'repeat(2,minmax(0,1fr))',
        '--stack_grid-template-columns': '100%',
        '--gap': 5.5,
      })}
    >
      {children}
    </div>
  )
}
export function Plain() {
  const { hovered, focused } = useRequiredContext(Context)
  const cssWin = hovered ? 'Hover' : focused ? 'Focus' : 'Base'
  return (
    <Panel>
      <h3 style={demoTitleStyle}>
        Plain CSS{' '}
        <span
          id="cssWin"
          aria-live="polite"
          style={css(
            {
              '--font-size': 'var(--font-size_md)',
              '--letter-spacing': 'var(--tracking_normal)',
              '--before_content': "''",
              '--before_display': 'inline-block',
              '--before_border-radius': 'var(--radius_round)',
              '--before_width': '0.5rem',
              '--before_height': '0.5rem',
              '--before_background': 'var(--color_current)',
              '--before_margin-right': '0.5rem',
            },
            status(cssWin),
          )}
        >
          {cssWin} color
        </span>
      </h3>
      <div className="stage" id="cssStage" style={css({ '--stack_height': '6.875rem' }, stage)}>
        <Menu hovered={hovered} focused={focused} tokenami={false} />
      </div>
      <div style={detailsStyle} className="details">
        <div style={metricStyle} className="metric">
          Hover color specificity{' '}
          <span style={weightsStyle} id="weights">
            <i style={activeBarStyle}></i>
            <i style={activeBarStyle}></i>
            <i style={inactiveBarStyle}></i>
            <b style={scoreStyle}>0,2,0</b>
          </span>
        </div>
        <pre style={sourceBlockStyle} id="cssCode">
          <mark style={highlightStyle}>{':not(:disabled)'}</mark>
          {':hover {\n  color: '}
          <em style={stringLiteralStyle}>{'coral'}</em>
          {';\n}\n\n:focus {\n  color: '}
          <em style={stringLiteralStyle}>{'plum'}</em>
          {';\n}'}
        </pre>
      </div>
    </Panel>
  )
}
export function Tokenami() {
  const { hovered, focused } = useRequiredContext(Context)
  const tkWin = focused ? 'Focus' : hovered ? 'Hover' : 'Base'
  return (
    <Panel>
      <h3 style={demoTitleStyle}>
        Tokenami{' '}
        <span
          id="tkWin"
          aria-live="polite"
          style={css(
            {
              '--font-size': 'var(--font-size_md)',
              '--letter-spacing': 'var(--tracking_normal)',
              '--before_content': "''",
              '--before_display': 'inline-block',
              '--before_border-radius': 'var(--radius_round)',
              '--before_width': '0.5rem',
              '--before_height': '0.5rem',
              '--before_background': 'var(--color_current)',
              '--before_margin-right': '0.5rem',
            },
            status(tkWin),
          )}
        >
          {tkWin} color
        </span>
      </h3>
      <div className="stage" id="tkStage" style={css({ '--stack_height': '6.875rem' }, stage)}>
        <Menu hovered={hovered} focused={focused} tokenami={true} />
      </div>
      <div style={detailsStyle} className="details">
        <div style={metricStyle} className="metric">
          Color rule specificity{' '}
          <span style={weightsStyle} id="flat">
            <i
              style={css({
                '--width': '1.375rem',
                '--height': '0.375rem',
                '--border-radius': 'var(--radius_demoMeter)',
                '--background': 'var(--color_mint)',
              })}
            ></i>
            <i style={inactiveBarStyle}></i>
            <i style={inactiveBarStyle}></i>
            <b style={scoreStyle}>0,1,0</b>
          </span>
        </div>
        <pre style={sourceBlockStyle} id="tkCode">
          <ConfigCode>
            {"selectors: {\n    hover: '&"}
            <mark style={highlightStyle}>{':not(:disabled)'}</mark>
            {":hover',\n    focus: '&:focus',\n  },"}
          </ConfigCode>
          {"\n\ncss({\n  '--hover_color': "}
          <em style={stringLiteralStyle}>{"'coral'"}</em>
          {",\n  '--focus_color': "}
          <em style={stringLiteralStyle}>{"'plum'"}</em>
          {',\n})'}
        </pre>
      </div>
    </Panel>
  )
}

const menu = css.compose({
  '--font': '550 var(--font-size_xl) var(--font_sans)',
  '--background': 'var(--color_tile)',
  '--border': 'var(--border_none)',
  '--outline-offset': '0.3125rem',
  '--keyboard_outline': '0.125rem solid #a6a9ff',
  '--display': 'inline-flex',
  '--align-items': 'center',
  '--gap': 1.5,
  '--padding-block': 3.75,
  '--padding-inline': 6.75,
  '--border-radius': 'var(--radius_lg)',
  variants: {
    tokenami: {
      true: {
        '--pointer_color': 'var(--color_demoHover)',
        '--keyboard_color': 'var(--color_demoFocus)',
      },
    },
  },
})

const switchLabelStyle = css({
  '--cursor': 'pointer',
  '--gap': 3,
  '--min-height': '2rem',
  '--display': 'flex',
  '--align-items': 'center',
  '--flex-wrap': 'wrap',
  '--justify-content': 'space-between',
})

const switchInputStyle = css({
  '--width': '2rem',
  '--height': '1.125rem',
  '--border-radius': 'var(--radius_pill)',
  '--margin': '0',
  '--background': 'var(--gradient_demoSwitchOff)',
  '--appearance': 'none',
  '--cursor': 'pointer',
  '--checked_background': 'var(--gradient_demoSwitchOn)',
  '--focus_outline': '0.125rem solid var(--color_coral)',
  '--focus_outline-offset': '0.1875rem',
})

const demoTitleStyle = css({
  '--font-size': 'var(--font-size_3xl)',
  '--margin': '0',
  '--padding-block': 4.5,
  '--padding-inline': 6.5,
  '--letter-spacing': 'var(--tracking_snug)',
  '--font-weight': 'var(--weight_subheading)',
  '--display': 'flex',
  '--align-items': 'center',
  '--flex-wrap': 'wrap',
  '--justify-content': 'space-between',
  '--gap': 3,
  '--stack_padding-block': 4.5,
  '--stack_padding-inline': 4.5,
})

const detailsStyle = css({
  '--padding': 'var(--space_demoDetailsInset)',
  '--stack_padding-block': 4.5,
  '--stack_padding-inline': 4.5,
})

const metricStyle = css({
  '--display': 'flex',
  '--align-items': 'center',
  '--flex-wrap': 'wrap',
  '--justify-content': 'space-between',
  '--gap': 3,
  '--stack_font-size': 'var(--font-size_md)',
})

const weightsStyle = css({
  '--gap': 3,
  '--display': 'flex',
  '--align-items': 'center',
  '--flex-wrap': 'wrap',
  '--justify-content': 'space-between',
})

const activeBarStyle = css({
  '--width': '1.375rem',
  '--height': '0.375rem',
  '--border-radius': 'var(--radius_demoMeter)',
  '--background': 'var(--color_coral)',
})

const inactiveBarStyle = css({
  '--width': '1.375rem',
  '--height': '0.375rem',
  '--border-radius': 'var(--radius_demoMeter)',
  '--background': 'var(--color_line)',
})

const scoreStyle = css({
  '--margin-left': '0.3125rem',
  '--font': 'var(--font-size_md) monospace',
})

const sourceBlockStyle = css({
  '--padding-block': 4.5,
  '--padding-inline': 5,
  '--margin': '1.125rem 0',
  '--background': 'var(--color_code)',
  '--border': 'var(--border_hover)',
  '--border-radius': 'var(--radius_lg)',
  '--color': 'var(--color_syntax)',
  '--font': 'clamp(0.8125rem,1.12vw,1rem)/1.55 var(--font_mono)',
  '--min-height': 'calc(13.95em + 2.375rem)',
  '--white-space': 'pre-wrap',
  '--overflow-wrap': 'anywhere',
  '--margin-bottom': '0',
  '--stack_padding-block': 3.5,
  '--stack_padding-inline': 3.5,
  '--stack_min-height': 'auto',
})

const highlightStyle = css({
  '--color': 'var(--color_peach)',
  '--background': 'var(--color_soft)',
  '--border-radius': 'var(--radius_demoMeter)',
})

const stringLiteralStyle = css({ '--font-style': 'normal', '--color': 'var(--color_string)' })
