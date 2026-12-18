'use client'
import * as Code from './code'
import * as Demo from './demo'
import * as Switch from './switch'
import { ConfigCode } from './config-code'
import { createContext } from 'react'
import { useRequiredContext } from './use-required-context'
import { useState } from 'react'
import { css, type TokenamiStyle } from '@/css'
import { Panel } from './panel'

function Menu({
  hovered,
  focused,
  tokenami,
  className,
  style,
}: TokenamiStyle<{ className?: string; hovered: boolean; focused: boolean; tokenami: boolean }>) {
  const [menuClassName, menuStyle] = menu(
    { tokenami },
    {
      className,
      style: css(
        !tokenami && {
          '--color': hovered
            ? 'var(--color_demoHover)'
            : focused
              ? 'var(--color_demoFocus)'
              : 'var(--color_paper)',
        },
        style,
      ).style,
    },
  )
  const [chevronClassName] = chevron()
  return (
    <button
      inert
      className={menuClassName}
      style={menuStyle}
      data-hover={hovered ? '' : undefined}
      data-focus={focused ? '' : undefined}
    >
      Menu
      <svg aria-hidden="true" viewBox="0 0 10 10" fill="none" className={chevronClassName}>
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

const chevron = css.compose({
  '--width': '0.625rem',
  '--height': '0.625rem',
  '--color': 'var(--color_current)',
})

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

const Context = createContext<{
  hovered: boolean
  setHovered: (hovered: boolean) => void
  focused: boolean
  setFocused: (focused: boolean) => void
} | null>(null)

export function Root({ children }: React.PropsWithChildren) {
  const [hovered, setHovered] = useState(true)
  const [focused, setFocused] = useState(true)
  return (
    <Demo.Root
      id="specificity"
      aria-labelledby="selector-specificity"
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
        <Demo.Title id="selector-specificity">Scale without specificity creep</Demo.Title>
        <Demo.Description>
          Define selectors in your Tokenami config to flatten their specificity. When multiple
          selectors set the same property, specificity follows config order regardless of any new
          conditions you add in the future.
        </Demo.Description>
      </header>
      <Context.Provider value={{ hovered, focused, setHovered, setFocused }}>
        {children}
      </Context.Provider>
    </Demo.Root>
  )
}

export function Controls() {
  const { hovered, focused, setHovered, setFocused } = useRequiredContext(Context)

  return (
    <div
      {...css({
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
      {...css({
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
  return (
    <Comparison>
      <Code.Highlight>:not(:disabled)</Code.Highlight>
      {':hover {\n  color: '}
      <Code.Token kind="string">{'coral'}</Code.Token>
      {';\n}\n\n:focus {\n  color: '}
      <Code.Token kind="string">{'plum'}</Code.Token>
      {';\n}'}
    </Comparison>
  )
}

export function Tokenami() {
  return (
    <Comparison tokenami>
      <ConfigCode>
        <Code.Token kind="property">selectors</Code.Token>
        {': {\n    '}
        <Code.Token kind="property">hover</Code.Token>
        {': '}
        <Code.Token kind="string">
          {"'&"}
          <Code.Highlight>:not(:disabled)</Code.Highlight>
          {":hover'"}
        </Code.Token>
        {',\n    '}
        <Code.Token kind="property">focus</Code.Token>
        {': '}
        <Code.Token kind="string">{"'&:focus'"}</Code.Token>
        {',\n  },'}
      </ConfigCode>
      {'\n\n'}
      <Code.Inline>
        <Code.Source>{`<button {...css({
  '--hover_color': 'coral',
  '--focus_color': 'plum',
})}>
  Menu
</button>`}</Code.Source>
      </Code.Inline>
    </Comparison>
  )
}

function Comparison({
  tokenami = false,
  children,
}: React.PropsWithChildren<{ tokenami?: boolean }>) {
  const { hovered, focused } = useRequiredContext(Context)
  const winner = focused && (tokenami || !hovered) ? 'Focus' : hovered ? 'Hover' : 'Base'
  const [demoTitleClassName] = demoTitle()
  const [statusClassName, statusStyle] = status({ winner })
  const [stageClassName] = stage()
  const [detailsClassName] = details()
  const [metricClassName] = metric()
  const [weightsClassName] = weights()
  const [scoreClassName] = score()
  const [sourceBlockClassName] = sourceBlock()
  return (
    <Panel>
      <h3 className={demoTitleClassName}>
        {tokenami ? 'Tokenami' : 'Plain CSS'}{' '}
        <span aria-live="polite" className={statusClassName} style={statusStyle}>
          {winner} colour
        </span>
      </h3>
      <div className={stageClassName}>
        <Menu hovered={hovered} focused={focused} tokenami={tokenami} />
      </div>
      <div className={detailsClassName}>
        <div className={metricClassName}>
          {tokenami ? 'Colour rule specificity' : 'Hover colour specificity'}{' '}
          <span className={weightsClassName}>
            <Bar tone={tokenami ? 'mint' : 'coral'} />
            <Bar tone={tokenami ? undefined : 'coral'} />
            <Bar />
            <b className={scoreClassName}>{tokenami ? '0,1,0' : '0,2,0'}</b>
          </span>
        </div>
        <Code.Root className={sourceBlockClassName}>{children}</Code.Root>
      </div>
    </Panel>
  )
}

const demoTitle = css.compose({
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

const status = css.compose({
  '--font-size': 'var(--font-size_sm)',
  '--letter-spacing': 'var(--tracking_normal)',
  '--before_content': "''",
  '--before_display': 'inline-block',
  '--before_border-radius': 'var(--radius_round)',
  '--before_width': '0.5rem',
  '--before_height': '0.5rem',
  '--before_background': 'var(--color_current)',
  '--before_margin-right': '0.5rem',
  variants: {
    winner: {
      Hover: { '--color': 'var(--color_demoHover)' },
      Focus: { '--color': 'var(--color_demoFocus)' },
      Base: { '--color': 'var(--color_paper)' },
    },
  },
})

const stage = css.compose({
  '--display': 'grid',
  '--place-items': 'center',
  '--height': '7.5rem',
  '--tablet_height': '6.875rem',
  '--border-block': 'var(--border_panel)',
  '--background': 'var(--gradient_demoMenuDots)',
})

const details = css.compose({
  '--padding': 'var(--space_demoDetailsInset)',
  '--tablet_padding-block': 4.5,
  '--tablet_padding-inline': 4.5,
})

const metric = css.compose({
  '--display': 'flex',
  '--align-items': 'center',
  '--flex-wrap': 'wrap',
  '--justify-content': 'space-between',
  '--gap': 3,
  '--tablet_font-size': 'var(--font-size_sm)',
})

const weights = css.compose({
  '--gap': 3,
  '--display': 'flex',
  '--align-items': 'center',
  '--flex-wrap': 'wrap',
  '--justify-content': 'space-between',
})

function Bar({ tone }: { tone?: 'coral' | 'mint' }) {
  const [className, style] = bar({ tone })
  return <i className={className} style={style} />
}

const bar = css.compose({
  '--width': '1.375rem',
  '--height': '0.375rem',
  '--border-radius': 'var(--radius_demoMeter)',
  '--background': 'var(--color_line)',
  variants: {
    tone: {
      coral: { '--background': 'var(--color_coral)' },
      mint: { '--background': 'var(--color_mint)' },
    },
  },
})

const score = css.compose({
  '--margin-left': '0.3125rem',
  '--font-family': 'var(--font_mono)',
  '--font-size': 'var(--font-size_sm)',
  '--font-weight': 'var(--weight_normal)',
})

const sourceBlock = css.compose({
  '--padding-block': 4.5,
  '--padding-inline': 5,
  '--margin': '1.125rem 0',
  '--background': 'var(--color_code)',
  '--border': 'var(--border_hover)',
  '--border-radius': 'var(--radius_lg)',
  '--font-size': 'var(--font-size_demoCode)',
  '--min-height': 'calc(13.95em + 2.375rem)',
  '--margin-bottom': '0',
  '--tablet_padding-block': 3.5,
  '--tablet_padding-inline': 3.5,
  '--tablet_min-height': 'auto',
})
