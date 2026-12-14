'use client'
import * as Demo from './demo'
import * as Switch from './switch'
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
  '--tablet_height': '6.875rem',
  '--border-block': '0.0625rem solid var(--color_line)',
  '--background': 'var(--gradient_demoMenuDots)',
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
      className={cn(className)}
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
    <Demo.Root
      id="specificity"
      aria-labelledby="specific-title"
      style={{
        '--display': 'grid',
        '--grid-template-columns': 'minmax(0,1fr) auto',
        '--column-gap': 10,
        '--row-gap': 9,
        '--tablet_grid-template-columns': '100%',
        '--tablet_row-gap': 5,
      }}
    >
      <header>
        <Demo.Title id="specific-title">Scale without specificity creep</Demo.Title>
        <Demo.Description>
          Define selectors in your Tokenami config to flatten their specificity. When multiple
          selectors set the same property, specificity follows config order regardless of any new
          conditions you add in the future.
        </Demo.Description>
      </header>
      <Context.Provider value={state}>{children}</Context.Provider>
    </Demo.Root>
  )
}

export function Controls() {
  const { hovered, focused, setHovered, setFocused } = useRequiredContext(Context)
  return (
    <div
      style={css({
        '--display': 'flex',
        '--align-self': 'center',
        '--justify-self': 'end',
        '--font-size': 'var(--font-size_description)',
        '--gap': 5,
      })}
      role="group"
      aria-label="Preview button states"
    >
      <Switch.Root style={{ '--min-height': '2rem' }}>
        <Switch.Input checked={hovered} onChange={(e) => setHovered(e.target.checked)} />
        Hover
      </Switch.Root>
      <Switch.Root style={{ '--min-height': '2rem' }}>
        <Switch.Input checked={focused} onChange={(e) => setFocused(e.target.checked)} />
        Focus
      </Switch.Root>
    </div>
  )
}
export function Panels({ children }: React.PropsWithChildren) {
  return (
    <div
      style={css({
        '--display': 'grid',
        '--grid-column': '1 / -1',
        '--grid-template-columns': 'repeat(2,minmax(0,1fr))',
        '--tablet_grid-template-columns': '100%',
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
          aria-live="polite"
          style={css(
            {
              '--font-size': 'var(--font-size_sm)',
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
          {cssWin} colour
        </span>
      </h3>
      <div style={css({ '--tablet_height': '6.875rem' }, stage)}>
        <Menu hovered={hovered} focused={focused} tokenami={false} />
      </div>
      <div style={detailsStyle}>
        <div style={metricStyle}>
          Hover colour specificity{' '}
          <span style={weightsStyle}>
            <i style={activeBarStyle}></i>
            <i style={activeBarStyle}></i>
            <i style={inactiveBarStyle}></i>
            <b style={scoreStyle}>0,2,0</b>
          </span>
        </div>
        <pre style={sourceBlockStyle}>
          <Demo.Highlight>:not(:disabled)</Demo.Highlight>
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
          aria-live="polite"
          style={css(
            {
              '--font-size': 'var(--font-size_sm)',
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
          {tkWin} colour
        </span>
      </h3>
      <div style={css({ '--tablet_height': '6.875rem' }, stage)}>
        <Menu hovered={hovered} focused={focused} tokenami={true} />
      </div>
      <div style={detailsStyle}>
        <div style={metricStyle}>
          Colour rule specificity{' '}
          <span style={weightsStyle}>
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
        <pre style={sourceBlockStyle}>
          <ConfigCode>
            <span style={propertyStyle}>selectors</span>
            {': {\n    '}
            <span style={propertyStyle}>hover</span>
            {': '}
            <span style={stringLiteralStyle}>
              {"'&"}
              <Demo.Highlight>:not(:disabled)</Demo.Highlight>
              {":hover'"}
            </span>
            {',\n    '}
            <span style={propertyStyle}>focus</span>
            {': '}
            <span style={stringLiteralStyle}>{"'&:focus'"}</span>
            {',\n  },'}
          </ConfigCode>
          {'\n\n'}
          <code>
            <span style={css({ '--color': 'var(--color_keyword)' })}>const</span>{' '}
            <span style={propertyStyle}>menu</span>
            {' = '}
            <span style={css({ '--color': 'var(--color_function)' })}>css</span>
            {'({\n  '}
            <span style={styleKey}>{"'--hover_color'"}</span>
            {': '}
            <span style={stringLiteralStyle}>{"'coral'"}</span>
            {',\n  '}
            <span style={styleKey}>{"'--focus_color'"}</span>
            {': '}
            <span style={stringLiteralStyle}>{"'plum'"}</span>
            {',\n})'}
          </code>
        </pre>
      </div>
    </Panel>
  )
}

const menu = css.compose({
  '--font-size': 'var(--font-size_lg)',
  '--font-weight': 'var(--weight_semibold)',
  '--line-height': 'var(--leading_tight)',
  '--background': 'var(--color_tile)',
  '--border': 'var(--border_none)',
  '--position': 'relative',
  '--keyboardRing_content': "''",
  '--keyboardRing_position': 'absolute',
  '--keyboardRing_inset': '-0.4375rem',
  '--keyboardRing_border': 'var(--border_demoMenuRing)',
  '--keyboardRing_border-radius': 'var(--radius_menuRing)',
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

const demoTitleStyle = css({
  '--font-size': 'var(--font-size_2xl)',
  '--margin': '0',
  '--padding-block': 4.5,
  '--padding-inline': 6.5,
  '--letter-spacing': 'var(--tracking_snug)',
  '--font-weight': 'var(--weight_medium)',
  '--display': 'flex',
  '--align-items': 'center',
  '--flex-wrap': 'wrap',
  '--justify-content': 'space-between',
  '--gap': 3,
  '--tablet_padding-block': 4.5,
  '--tablet_padding-inline': 4.5,
})

const detailsStyle = css({
  '--padding': 'var(--space_demoDetailsInset)',
  '--tablet_padding-block': 4.5,
  '--tablet_padding-inline': 4.5,
})

const metricStyle = css({
  '--display': 'flex',
  '--align-items': 'center',
  '--flex-wrap': 'wrap',
  '--justify-content': 'space-between',
  '--gap': 3,
  '--tablet_font-size': 'var(--font-size_sm)',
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
  '--font-family': 'var(--font_mono)',
  '--font-size': 'var(--font-size_sm)',
  '--font-weight': 'var(--weight_normal)',
})

const sourceBlockStyle = css({
  '--padding-block': 4.5,
  '--padding-inline': 5,
  '--margin': '1.125rem 0',
  '--background': 'var(--color_code)',
  '--border': 'var(--border_hover)',
  '--border-radius': 'var(--radius_lg)',
  '--color': 'var(--color_syntax)',
  '--font-size': 'var(--font-size_demoCode)',
  '--min-height': 'calc(13.95em + 2.375rem)',
  '--margin-bottom': '0',
  '--tablet_padding-block': 3.5,
  '--tablet_padding-inline': 3.5,
  '--tablet_min-height': 'auto',
})

const propertyStyle = css({ '--color': 'var(--color_prop)' })
const styleKey = css({ '--color': 'var(--color_peach)' })
const stringLiteralStyle = css({ '--font-style': 'normal', '--color': 'var(--color_string)' })
