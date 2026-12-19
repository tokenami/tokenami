'use client'
import { Garden } from '@/art/garden'
import * as Code from './code'
import * as Demo from './demo'
import { useRequiredContext } from './use-required-context'
import { createContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { css } from '@/css'
import { Panel } from './panel'
import { pressedProps } from './pressed-props'
import { Button } from './button'

type Size = 'lg' | 'sm'
type Tone = 'coral' | 'mint'

const Context = createContext<{
  size: Size
  setSize: (size: Size) => void
  tone: Tone
  setTone: (tone: Tone) => void
} | null>(null)

export function Root({ children }: { children: ReactNode }) {
  const [size, setSize] = useState<Size>('lg')
  const [tone, setTone] = useState<Tone>('coral')
  return (
    <Demo.Root id="compose" aria-labelledby="component-variants">
      <header {...css({ '--margin-bottom': '2.25rem' })}>
        <div>
          <Demo.Title id="component-variants">Build variants into your components</Demo.Title>
          <Demo.Description>
            Give one button multiple sizes and colours. Tokenami’s{' '}
            <Code.Mention>css.compose</Code.Mention> lets you define variants alongside your base
            styles using your theme tokens.
          </Demo.Description>
        </div>
      </header>
      <Panel>
        <Context.Provider value={{ size, setSize, tone, setTone }}>
          {children}
        </Context.Provider>{' '}
      </Panel>
    </Demo.Root>
  )
}

export function Preview() {
  const { size, setSize, tone, setTone } = useRequiredContext(Context)
  const [previewHeaderCn, previewHeaderSx] = previewHeader()
  const [previewLabelCn, previewLabelSx] = previewLabel()
  const [controlsCn, controlsSx] = controls()
  const [choiceGroupCn, choiceGroupSx] = choiceGroup()
  const [choiceCn, choiceSx] = choice()
  const [previewStageCn, previewStageSx] = previewStage()

  return (
    <div>
      <div className={previewHeaderCn} style={previewHeaderSx}>
        <span className={previewLabelCn} style={previewLabelSx}>
          Live preview
        </span>
        <div className={controlsCn} style={controlsSx}>
          <div className={choiceGroupCn} style={choiceGroupSx} role="group" aria-label="Size">
            Size
            <button
              className={choiceCn}
              style={choiceSx}
              value="sm"
              {...pressedProps(size === 'sm')}
              onClick={() => setSize('sm')}
            >
              Small
            </button>
            <button
              className={choiceCn}
              style={choiceSx}
              value="lg"
              {...pressedProps(size === 'lg')}
              onClick={() => setSize('lg')}
            >
              Large
            </button>
          </div>
          <div className={choiceGroupCn} style={choiceGroupSx} role="group" aria-label="Tone">
            Tone
            <button
              className={choiceCn}
              style={choiceSx}
              value="coral"
              {...pressedProps(tone === 'coral')}
              onClick={() => setTone('coral')}
            >
              Coral
            </button>
            <button
              className={choiceCn}
              style={choiceSx}
              value="mint"
              {...pressedProps(tone === 'mint')}
              onClick={() => setTone('mint')}
            >
              Mint
            </button>
          </div>
        </div>
      </div>
      <div className={previewStageCn} style={previewStageSx}>
        <Garden variant="fronds" />
        <Garden variant="grove" />
        <Button size={size} tone={tone}>
          View release notes
        </Button>
      </div>
    </div>
  )
}

const previewHeader = css.compose({
  '--justify-content': 'space-between',
  '--min-height': '3.75rem',
  '--padding-block': 3.5,
  '--padding-inline': 6.5,
  '--border-bottom': 'var(--border_panel)',
  '--font-weight': 'var(--weight_medium)',
  '--display': 'flex',
  '--align-items': 'center',
  '--gap': 2.5,
  '--tablet_padding-inline': 4,
  '--tablet_flex-direction': 'column',
  '--tablet_align-items': 'stretch',
  '--tablet_gap': 4,
})

const previewLabel = css.compose({
  '--before_content': "''",
  '--before_width': '0.5rem',
  '--before_height': '0.5rem',
  '--before_border-radius': 'var(--radius_round)',
  '--before_background': 'var(--color_mint)',
  '--display': 'flex',
  '--align-items': 'center',
  '--gap': 2.5,
})

const controls = css.compose({
  '--gap': 2.5,
  '--display': 'flex',
  '--align-items': 'center',
  '--tablet_justify-content': 'space-between',
  '--tablet_gap': 3,
  '--tablet_flex-wrap': 'wrap',
  '--phone_display': 'grid',
  '--phone_grid-template-columns': '100%',
  '--phone_gap': 2.5,
})

const choiceGroup = css.compose({
  '--color': 'var(--color_dim)',
  '--font-size': 'var(--font-size_sm)',
  '--font-weight': 'var(--weight_normal)',
  '--gap': 2.5,
  '--display': 'flex',
  '--align-items': 'center',
  '--phone_display': 'grid',
  '--phone_grid-template-columns': '1fr 1.5fr 1.5fr',
})

const choice = css.compose({
  '--color': 'var(--color_dim)',
  '--background': 'var(--color_tile)',
  '--border': 'var(--border_panel)',
  '--font-weight': 'var(--weight_medium)',
  '--font-size': 'var(--font-size_sm)',
  '--position': 'static',
  '--display': 'inline-flex',
  '--align-items': 'center',
  '--justify-content': 'center',
  '--text-decoration': 'none',
  '--gap': 2.25,
  '--padding-block': 1.5,
  '--padding-inline': 3,
  '--border-radius': 'var(--radius_xs)',
  '--min-width': '4.75rem',
  '--first-choice_margin-left': '0.5rem',
  '--phone_first-choice_margin-left': '0',
  '--pressed_background': 'var(--color_soft)',
  '--pressed_border-color': 'var(--color_edge-coral)',
  '--pressed_color': 'var(--color_peach)',
  '--hover_background': 'var(--color_hover)',
  '--phone_min-width': '0',
  '--phone_padding-block': 1.5,
  '--phone_padding-inline': 1.5,
})

const previewStage = css.compose({
  '--position': 'relative',
  '--overflow': 'hidden',
  '--display': 'grid',
  '--align-content': 'center',
  '--justify-items': 'center',
  '--gap': 5,
  '--min-height': '13.875rem',
  '--background': 'var(--gradient_demo-button-sky)',
  '--tablet_min-height': '11.5rem',
})

export function VariantLine({ variant, children }: { variant?: string; children: ReactNode }) {
  const { size, tone } = useRequiredContext(Context)
  const [variantLineCn, variantLineSx] = variantLine()

  return (
    <Code.Line
      highlighted={variant === size || variant === tone}
      className={variantLineCn}
      style={variantLineSx}
    >
      {children}
    </Code.Line>
  )
}

const variantLine = css.compose({
  '--width': 'max-content',
  '--min-width': '100%',
  '--padding-block': 0,
  '--padding-inline': 3,
  '--margin': '0 -0.75rem',
  '--border-radius': 'var(--radius_2xs)',
})

export function ButtonCode({ children }: { children: ReactNode }) {
  const [expanded, setExpanded] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!expanded && toggle.current === document.activeElement)
      toggle.current?.scrollIntoView({ block: 'nearest' })
  }, [expanded])
  const [fileHeaderCn, fileHeaderSx] = fileHeader()
  const [fileLabelCn, fileLabelSx] = fileLabel()
  const [fileIconCn, fileIconSx] = fileIcon()
  const [codePanelCn, codePanelSx] = codePanel()
  const [buttonSourceCn, buttonSourceSx] = buttonSource({ collapsed: !expanded })
  const [disclosureCn, disclosureSx] = disclosure({ collapsed: !expanded })
  const [toggleButtonCn, toggleButtonSx] = toggleButton()
  const [chevronCn, chevronSx] = chevron({ expanded: expanded })

  return (
    <div {...css({ '--border-top': 'var(--border_panel)' })}>
      <div className={fileHeaderCn} style={fileHeaderSx}>
        <span className={fileLabelCn} style={fileLabelSx}>
          <svg
            className={fileIconCn}
            style={fileIconSx}
            aria-hidden="true"
            width="24"
            height="18"
            viewBox="0 0 24 18"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
          >
            <path d="M6 3 1 9l5 6M18 3l5 6-5 6M14 0l-4 18" />
          </svg>
          button.tsx
        </span>
      </div>
      <div className={codePanelCn} style={codePanelSx}>
        <Code.Root
          className={buttonSourceCn}
          style={buttonSourceSx}
          id="button-code"
          inert={!expanded}
        >
          {children}
        </Code.Root>
        <div className={disclosureCn} style={disclosureSx}>
          <button
            className={toggleButtonCn}
            style={toggleButtonSx}
            type="button"
            aria-controls="button-code"
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
            ref={toggle}
          >
            <span>{expanded ? 'Hide code' : 'Show code'}</span>
            <svg
              className={chevronCn}
              style={chevronSx}
              aria-hidden="true"
              width="14"
              height="14"
              viewBox="0 0 14 14"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m3 5 4 4 4-4" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  )
}

const fileHeader = css.compose({
  '--justify-content': 'space-between',
  '--min-height': '3.75rem',
  '--padding-block': 0,
  '--padding-inline': 6.5,
  '--border-bottom': 'var(--border_panel)',
  '--font-weight': 'var(--weight_medium)',
  '--display': 'flex',
  '--align-items': 'center',
  '--gap': 2.5,
  '--tablet_padding-inline': 4,
})

const fileLabel = css.compose({ '--display': 'flex', '--align-items': 'center', '--gap': 2.5 })

const fileIcon = css.compose({
  '--width': '1.5rem',
  '--height': '1.125rem',
  '--color': 'var(--color_peach)',
})

const codePanel = css.compose({ '--position': 'relative', '--background': 'var(--color_code)' })

const buttonSource = css.compose({
  '--padding-block': 5,
  '--padding-inline': 6.5,
  '--background': 'var(--color_clear)',
  '--border': 'var(--border_none)',
  '--border-radius': 'var(--radius_square)',
  '--min-height': '0',
  '--text-wrap': 'nowrap',
  '--overflow-x': 'auto',
  '--tablet_min-height': 'auto',
  '--tablet_padding-block': 4,
  '--tablet_padding-inline': 4,
  variants: {
    collapsed: {
      true: {
        '--height': '10.375rem',
        '--overflow': 'hidden',
        '--mask-image': 'linear-gradient(black 30%,transparent 85%)',
        '--tablet_height': '8.75rem',
      },
    },
  },
})

const disclosure = css.compose({
  '--display': 'flex',
  '--justify-content': 'center',
  '--padding': 'var(--space_demo-disclosure-inset)',
  variants: { collapsed: { true: { '--position': 'absolute', '--inset': 'auto 0 0' } } },
})

const toggleButton = css.compose({
  '--background': 'var(--color_tile)',
  '--border': 'var(--border_panel)',
  '--font-weight': 'var(--weight_medium)',
  '--font-size': 'var(--font-size_sm)',
  '--position': 'static',
  '--display': 'inline-flex',
  '--align-items': 'center',
  '--justify-content': 'center',
  '--color': 'inherit',
  '--text-decoration': 'none',
  '--gap': 2,
  '--padding-block': 1.75,
  '--padding-inline': 4,
  '--border-radius': 'var(--radius_pill)',
  '--white-space': 'nowrap',
  '--box-shadow': '0 0.1875rem 0.75rem #05081355',
  '--pressed_background': 'var(--color_soft)',
  '--pressed_border-color': 'var(--color_edge-coral)',
  '--pressed_color': 'var(--color_peach)',
  '--hover_background': 'var(--color_hover)',
})

const chevron = css.compose({
  '--color': 'var(--color_peach)',
  '--width': '0.875rem',
  '--height': '0.875rem',
  variants: { expanded: { true: { '--transform': 'rotate(180deg)' } } },
})
