'use client'
import * as Code from './code'
import { createContext, useEffect, useState, type ReactNode } from 'react'
import { css, type Variants } from '@/css'
import { pressedProps } from './pressed-props'
import { useRequiredContext } from './use-required-context'

const command = 'npm i -D tokenami && npm i @tokenami/css'
type Ink = Required<Variants<typeof swatch>>['ink']
const palette = ['amber', 'mint', 'iris'] as const satisfies readonly Ink[]

export const InkContext = createContext<{
  ink: Ink
  setInk: (ink: Ink) => void
} | null>(null)

export function Hero({ children }: { children: ReactNode }) {
  const [ink, setInk] = useState<Ink>('amber')
  const [heroCn, heroSx] = hero()

  return (
    <InkContext.Provider value={{ ink, setInk }}>
      <div className={heroCn} style={heroSx}>
        {children}
      </div>
    </InkContext.Provider>
  )
}

const hero = css.compose({
  '--display': 'flex',
  '--flex-direction': 'column',
  '--align-items': 'center',
  '--text-align': 'center',
  '--padding': 'var(--space_hero)',
  '--phone_padding-top': 8,
  '--phone_padding-bottom': 10,
})

function HeroIntro() {
  const { ink } = useRequiredContext(InkContext)
  const [variableCn, variableSx] = variable({ ink })
  const [headlineCn, headlineSx] = headline()
  const [headlineCodeCn, headlineCodeSx] = headlineCode()
  const [summaryCn, summarySx] = summary()
  return (
    <>
      <h1 className={headlineCn} style={headlineSx}>
        What if{' '}
        <Code.Inline className={headlineCodeCn} style={headlineCodeSx}>
          hover:bg-
          <span className={variableCn} style={variableSx}>
            {'${color}'}
          </span>
        </Code.Inline>{' '}
        just worked?
      </h1>
      <p className={summaryCn} style={summarySx}>
        Utility‑first CSS for dynamic UIs, built for type‑safe design systems.
      </p>
    </>
  )
}

const headline = css.compose({
  '--font-size': 'var(--font-size_hero)',
  '--letter-spacing': 'var(--tracking_tight)',
  '--font-weight': 'var(--weight_medium)',
  '--line-height': 'var(--leading_tight)',
  '--margin': '0',
  '--phone_font-size': 'var(--font-size_hero-phone)',
})

const headlineCode = css.compose({
  '--display': 'inline-block',
  '--letter-spacing': 'var(--tracking_title)',
  '--margin-inline': '.4em',
  '--position': 'relative',
  '--top': 'calc(-.12em - 1px)',
  '--before_content': "''",
  '--before_position': 'absolute',
  '--before_inset': '-.08em -.3em -.03em',
  '--before_background-color': 'var(--color_headline-code)',
  '--before_border-radius': 'var(--radius_xs)',
  '--phone_before_border-radius': 'var(--radius_2xs)',
  '--before_pointer-events': 'none',
  '--font-size': 'var(--font-size_inline-code)',
  '--font-weight': 'var(--weight_semibold)',
  '--color': 'inherit',
  '--white-space': 'nowrap',
  '--phone_display': 'block',
  '--phone_top': '-1px',
  '--phone_width': 'max-content',
  '--phone_margin-inline': 'auto',
})

const variable = css.compose({
  '--motion_transition': 'color .2s',
  '--font-size': 'var(--font-size_relative)',
  '--phone_font-size': 'var(--font-size_relative)',
  variants: {
    ink: {
      amber: { '--color': 'var(--color_amber)' },
      mint: { '--color': 'var(--color_mint)' },
      iris: { '--color': 'var(--color_iris)' },
    },
  },
})

const summary = css.compose({
  '--margin': '0',
  '--margin-top': 5,
  '--font-size': 'var(--font-size_intro)',
  '--letter-spacing': 'var(--tracking_copy)',
  '--color': 'var(--color_dim)',
  '--text-wrap': 'balance',
  '--tablet_max-width': '28em',
})

export function Actions() {
  const [actionClass, actionStyle] = action()
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (copied) {
      const id = setTimeout(() => setCopied(false), 1400)
      return () => clearTimeout(id)
    }
  }, [copied])
  async function copy() {
    try {
      await navigator.clipboard.writeText(command)
      setCopied(true)
    } catch {
      window.prompt('Copy both install commands', command)
    }
  }
  const [actionsCn, actionsSx] = actions()
  const [arrowCn, arrowSx] = arrow()
  const [installCn, installSx] = install()
  const [copyButtonCn, copyButtonSx] = copyButton()
  const [commandTextCn, commandTextSx] = commandText()
  const [copyIconCn, copyIconSx] = copyIcon()
  const [feedbackCn, feedbackSx] = feedback()

  return (
    <div className={actionsCn} style={actionsSx}>
      <div className={installCn} style={installSx}>
        <button
          onClick={copy}
          className={copyButtonCn}
          style={copyButtonSx}
          type="button"
          aria-label="Copy both install commands for tokenami and @tokenami/css"
        >
          <span
            aria-hidden="true"
            {...css({
              '--color': 'var(--color_muted)',
              '--font-family': 'var(--font_mono)',
              '--user-select': 'none',
            })}
          >
            $
          </span>
          <Code.Inline className={commandTextCn} style={commandTextSx}>
            {command}
          </Code.Inline>
          <svg
            className={copyIconCn}
            style={copyIconSx}
            aria-hidden="true"
            viewBox="0 0 21 22"
            stroke="currentColor"
            fill="none"
            strokeWidth="1.4"
          >
            <rect x="6" y="6" width="13" height="14" rx="2" />
            <path d="M3 16H2a1 1 0 0 1-1-1V3q0-2 2-2h9q2 0 2 2v1" />
          </svg>
        </button>
        <output className={feedbackCn} style={feedbackSx} hidden={!copied}>
          Copied
        </output>
      </div>
      <a
        className={actionClass}
        style={actionStyle}
        href="https://github.com/tokenami/tokenami#installation"
        target="_blank"
        rel="noopener"
      >
        Get started
        <svg className={arrowCn} style={arrowSx} viewBox="0 0 22 18" aria-hidden="true">
          <path d="M1 9h20m-8 -8 8 8 -8 8" stroke="currentColor" fill="none" strokeWidth="1.8" />
        </svg>
      </a>
    </div>
  )
}

const actions = css.compose({
  '--gap': 3.5,
  '--margin-top': 8,
  '--flex-wrap': 'wrap',
  '--display': 'flex',
  '--align-items': 'center',
  '--compact_gap': 2.5,
  '--position': 'relative',
  '--tablet_justify-content': 'center',
  '--phone_gap': 2.25,
  '--phone_flex-direction': 'column',
})

const arrow = css.compose({ '--width': '1.375rem', '--height': 'auto', '--phone_width': '1rem' })

const install = css.compose({ '--position': 'relative', '--phone_width': '100%' })

const copyButton = css.compose({
  '--tablet_text-align': 'center',
  '--tablet_padding-inline': 3,
  '--tablet_gap': 3,
  '--padding-inline': 5,
  '--gap': 4,
  '--color': 'var(--color_paper)',
  '--text-align': 'left',
  '--background': 'var(--mix-bg_tint)',
  '--mix-bg-color': 'var(--color_night)',
  '--mix-bg-percent': 5,
  '--border': 'var(--border_install)',
  '--display': 'flex',
  '--align-items': 'center',
  '--phone_width': '100%',
  '--phone_padding-inline': 2.5,
  '--phone_gap': 2.5,
  '--height': '3.25rem',
  '--justify-content': 'center',
  '--border-radius': 'var(--radius_lg)',
  '--hover_bg': 'var(--color_tile)',
  '--phone_border-radius': 'var(--radius_sm)',
})

const commandText = css.compose({
  '--font-size': 'var(--font-size_sm)',
  '--white-space': 'nowrap',
  '--compact_font-size': 'var(--font-size_xs)',
  '--tablet_font-size': 'var(--font-size_xs)',
  '--phone_font-size': 'var(--font-size_code)',
  '--phone_white-space': 'normal',
  '--phone_text-wrap': 'balance',
})

const copyIcon = css.compose({
  '--width': '1.25rem',
  '--flex-shrink': 0,
  '--height': 'auto',
  '--color': 'var(--color_syntax)',
  '--phone_width': '1rem',
})

const feedback = css.compose({
  '--position': 'absolute',
  '--left': '50%',
  '--transform': 'translateX(-50%)',
  '--bottom': 'calc(100% + 0.375rem)',
  '--background': 'var(--color_hover)',
  '--color': 'var(--color_paper)',
  '--border-radius': 'var(--radius_xs)',
  '--padding-block': 1.5,
  '--padding-inline': 2.5,
  '--font-size': 'var(--font-size_sm)',
})

const action = css.compose({
  '--text-decoration': 'none',
  '--display': 'flex',
  '--align-items': 'center',
  '--background-color': 'var(--color_coral)',
  '--background-image': 'var(--gradient_sheen)',
  '--color': 'var(--color_ink)',
  '--height': '3.25rem',
  '--justify-content': 'center',
  '--border-radius': 'var(--radius_lg)',
  '--border': 'var(--border_action)',
  '--padding-block': 0,
  '--padding-inline': 6,
  '--font-size': 'var(--font-size_lg)',
  '--letter-spacing': 'var(--tracking_button)',
  '--font-weight': 'var(--weight_semibold)',
  '--gap': 5,
  '--hover_filter': 'brightness(1.07)',
  '--compact_padding-inline': 4.25,
  '--compact_gap': 3,
  '--tablet_padding-inline': 4,
  '--tablet_gap': 3,
  '--tablet_font-size': 'var(--font-size_base)',
  '--compact_font-size': 'var(--font-size_base)',
  '--phone_border-radius': 'var(--radius_sm)',
  '--phone_font-size': 'var(--font-size_sm)',
  '--phone_padding-inline': 3,
  '--phone_gap': 2,
  '--phone_width': '100%',
})

function HeroPalette() {
  const { ink, setInk } = useRequiredContext(InkContext)
  const [variableCn, variableSx] = variable({ ink })
  const [paletteGroupCn, paletteGroupSx] = paletteGroup()
  const [optionsCn, optionsSx] = options()
  const [paletteButtonCn, paletteButtonSx] = paletteButton()

  return (
    <div className={paletteGroupCn} style={paletteGroupSx}>
      <div className={optionsCn} style={optionsSx} role="group" aria-label="Butterfly hover colour">
        {palette.map((key) => {
          const [cn, sx] = swatch({ ink: key })
          return (
            <button
              className={paletteButtonCn}
              style={paletteButtonSx}
              key={key}
              aria-label={key}
              {...pressedProps(key === ink)}
              onClick={() => setInk(key)}
            >
              <span className={cn} style={sx} />
            </button>
          )
        })}
      </div>
      <Code.Root
        aria-live="polite"
        style={{
          '--min-width': 'min(30ch, 100%)',
          '--white-space': 'normal',
          '--text-align': 'center',
        }}
      >
        --hover_bg: var(
        <span className={variableCn} style={variableSx}>
          --color_{ink}
        </span>
        )
      </Code.Root>
    </div>
  )
}

const paletteGroup = css.compose({
  '--display': 'flex',
  '--width': '100%',
  '--align-items': 'center',
  '--position': 'relative',
  '--flex-wrap': 'wrap',
  '--justify-content': 'center',
  '--column-gap': 3,
  '--row-gap': 1,
})

const options = css.compose({ '--display': 'flex', '--align-items': 'center' })

const paletteButton = css.compose({
  '--color': 'var(--color_paper)',
  '--width': '2.75rem',
  '--height': '2.75rem',
  '--border-radius': 'var(--radius_swatch-button)',
  '--focus_outline-offset': '-0.1875rem',
  '--display': 'grid',
  '--place-items': 'center',
})

const swatch = css.compose({
  '--position': 'relative',
  '--display': 'grid',
  '--place-items': 'center',
  '--width': '1.5rem',
  '--height': '1.5rem',
  '--border-radius': 'var(--radius_2xs)',
  '--background-image': 'var(--gradient_folded)',
  '--pressed-ring_content': "''",
  '--pressed-ring_position': 'absolute',
  '--pressed-ring_width': 'calc(100% + 0.5rem)',
  '--pressed-ring_height': 'calc(100% + 0.5rem)',
  '--pressed-ring_border-radius': 'var(--radius_swatch-ring)',
  '--pressed-ring_border': 'var(--border_swatch)',
  variants: {
    ink: {
      amber: { '--mix-bg-color': 'var(--color_amber)', '--mix-bg-percent': 21 },
      mint: { '--mix-bg-color': 'var(--color_mint)', '--mix-bg-percent': 24 },
      iris: { '--mix-bg-color': 'var(--color_iris)', '--mix-bg-percent': 20 },
    },
  },
})

export { Hero as Root, HeroIntro as Intro, HeroPalette as Palette }
