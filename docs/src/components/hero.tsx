'use client'
import type { Variants } from '@/css'
import { createContext } from 'react'
import { useRequiredContext } from './use-required-context'
import { useState, useEffect, type ReactNode } from 'react'
import { css } from '@/css'

const command = 'npm i -D tokenami && npm i @tokenami/css'
type Ink = Required<Variants<typeof action>>['ink']
const palette = ['coral', 'amber', 'mint', 'iris'] as const satisfies readonly Ink[]

function useHeroState() {
  const [ink, setInk] = useState<Ink>('coral')
  return { ink, setInk }
}
const Context = createContext<ReturnType<typeof useHeroState> | null>(null)
export function Hero({ children }: { children: ReactNode }) {
  const state = useHeroState()
  const { ink } = state
  return (
    <Context.Provider value={state}>
      {' '}
      <div
        className="heroGrid"
        data-palette={ink}
        style={css({
          '--display': 'grid',
          '--align-items': 'center',
          '--grid-template-columns': 'repeat(2,minmax(0,1fr))',
          '--grid-template-areas': '"intro art" "frameworks palette"',
          '--padding': 'var(--space_hero)',
          '--row-gap': 1,
          '--tablet_grid-template-columns': 'minmax(0,1fr)',
          '--tablet_grid-template-areas': '"intro" "art" "palette" "frameworks"',
          '--tablet_justify-items': 'center',
          '--tablet_row-gap': 0,
          '--tablet_padding-top': 9,
          '--tablet_padding-bottom': 11,
          '--phone_padding-top': 6,
          '--phone_padding-bottom': 9,
        })}
      >
        {children}
      </div>
    </Context.Provider>
  )
}
function HeroIntro() {
  const { ink } = useRequiredContext(Context)
  const [actionClass, actionStyle] = action({ ink })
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
  return (
    <div
      className="heroIntro"
      style={css({
        '--grid-area': 'intro',
        '--container-type': 'inline-size',
        '--min-width': '0rem',
        '--padding-bottom': 'var(--space_introBottom)',
        '--tablet_width': 'min(100%,37.5rem)',
        '--tablet_padding-bottom': 0,
        '--tablet_text-align': 'center',
      })}
    >
      <h1
        style={css({
          '--font-size': 'var(--font-size_8xl)',
          '--letter-spacing': 'var(--tracking_tight)',
          '--font-weight': 'var(--weight_heading)',
          '--line-height': 1.06,
          '--margin': '0 0 0 -.042em',
          '--tablet_margin-left': '0',
        })}
      >
        What if{' '}
        <code
          style={css({
            '--display': 'block',
            '--width': 'max-content',
            '--tablet_margin-inline': 'auto',
            '--position': 'relative',
            '--before_content': "''",
            '--before_position': 'absolute',
            '--before_inset': '0 -0.3em',
            '--before_border': 'var(--border_panel)',
            '--before_pointer-events': 'none',
            '--font-family': 'var(--font_mono)',
            '--font-size': 'var(--font-size_inlineCode)',
            '--font-weight': 'var(--weight_bold)',
            '--line-height': 1.5,
            '--color': 'var(--color_peach)',
            '--white-space': 'nowrap',
          })}
        >
          {'hover:bg-${color}'}
        </code>{' '}
        just worked?
      </h1>
      <p
        style={css({
          '--margin': '0',
          '--margin-top': 'var(--space_descriptionTop)',
          '--font-size': 'var(--font-size_intro)',
          '--line-height': 1.54,
          '--letter-spacing': 'var(--tracking_copy)',
          '--font-weight': 'var(--weight_copy)',
          '--color': 'var(--color_dim)',
          '--text-wrap': 'balance',
          '--max-width': '23em',
          '--tablet_margin-top': 5,
          '--tablet_margin-inline': 'auto',
          '--tablet_font-size': 'var(--font-size_introTablet)',
          '--phone_margin-top': 4,
          '--phone_font-size': 'var(--font-size_base)',
          '--phone_line-height': 1.48,
        })}
      >
        Utility-first CSS for dynamic UIs. Built for type-safe design systems. Powered by
        intent-driven compilation.
      </p>
      <div
        style={css({
          '--gap': 3.5,
          '--margin-top': 'var(--space_preview)',
          '--flex-wrap': 'wrap',
          '--display': 'flex',
          '--align-items': 'center',
          '--compact_gap': 2.5,
          '--tablet_margin-top': 6.5,
          '--tablet_justify-content': 'center',
          '--phone_gap': 2.25,
          '--phone_margin-top': 5.5,
          '--phone_flex-direction': 'column',
        })}
        className="heroActions"
      >
        <a
          className={actionClass('startLink')}
          style={actionStyle()}
          href="https://github.com/tokenami/tokenami#installation"
          target="_blank"
          rel="noopener"
        >
          Get started
          <svg
            style={css({ '--width': '1.375rem', '--height': 'auto', '--phone_width': '1rem' })}
            viewBox="0 0 22 18"
            aria-hidden="true"
          >
            <path d="M1 9h20m-8 -8 8 8 -8 8" stroke="currentColor" fill="none" strokeWidth="1.8" />
          </svg>
        </a>
        <div
          style={css({ '--position': 'relative', '--phone_width': '100%' })}
          className="installBox"
        >
          <button
            id="install"
            onClick={copy}
            style={css({
              '--padding-inline': 4,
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
              '--height': '3.75rem',
              '--justify-content': 'center',
              '--border-radius': 'var(--radius_lg)',
              '--hover_background-color': 'var(--color_tile)',
              '--phone_height': '3.25rem',
              '--phone_border-radius': 'var(--radius_sm)',
            })}
            type="button"
            aria-label="Copy both install commands for tokenami and @tokenami/css"
          >
            <code
              style={css({
                '--font-family': 'var(--font_mono)',
                '--font-size': 'var(--font-size_sm)',
                '--white-space': 'nowrap',
                '--smallDesktop_font-size': 'var(--font-size_xs)',
                '--phone_font-family': 'var(--font_sans)',
                '--phone_font-size': 'var(--font-size_command)',
                '--phone_letter-spacing': 'var(--tracking_copy)',
              })}
            >
              {command}
            </code>
            <svg
              style={css({
                '--width': '1.25rem',
                '--flex-shrink': 0,
                '--height': 'auto',
                '--color': 'var(--color_syntax)',
                '--phone_width': '1rem',
              })}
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
          <output
            id="copied"
            style={css({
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
            })}
            hidden={!copied}
          >
            Copied
          </output>
        </div>
      </div>
    </div>
  )
}
function HeroPalette() {
  const { ink, setInk } = useRequiredContext(Context)
  return (
    <div
      className="palette"
      style={css({
        '--display': 'flex',
        '--align-items': 'center',
        '--grid-area': 'palette',
        '--justify-content': 'center',
        '--gap': 4,
        '--flex-wrap': 'wrap',
        '--compact_flex-direction': 'column',
        '--compact_gap': 1,
        '--tablet_margin-top': 2.5,
      })}
    >
      <div
        style={css({ '--display': 'flex', '--align-items': 'center' })}
        className="swatches"
        role="group"
        aria-label="Butterfly and Get started colour"
      >
        {palette.map((key) => {
          const [cn, sx] = swatch({ ink: key })
          return (
            <button
              style={css({
                '--width': '2.4375rem',
                '--height': '2.75rem',
                '--position': 'relative',
                '--display': 'grid',
                '--place-items': 'center',
                '--pressedRing_content': "''",
                '--pressedRing_position': 'absolute',
                '--pressedRing_width': '2.0625rem',
                '--pressedRing_height': '2.0625rem',
                '--pressedRing_border-radius': 'var(--radius_xs)',
                '--pressedRing_border': 'var(--border_swatch)',
                '--phone_width': '2.75rem',
              })}
              key={key}
              aria-label={key}
              data-ink={key}
              aria-pressed={key === ink}
              onClick={() => setInk(key)}
            >
              <span className={cn()} style={sx()} />
            </button>
          )
        })}
      </div>
      <code
        style={css({
          '--font': 'var(--font-size_sm)/1.5rem var(--font_mono)',
          '--color': 'var(--color_syntax)',
          '--padding-left': 5,
          '--border-left': '0.0625rem solid #fff5e838',
          '--midDesktop_padding-left': 3.5,
          '--midDesktop_font-size': 'var(--font-size_xs)',
          '--mediumDesktop_border': 'var(--border_none)',
          '--mediumDesktop_padding-block': 0,
          '--mediumDesktop_padding-inline': 0,
          '--mediumDesktop_font-size': 'var(--font-size_xs)',
          '--compact_font-size': 'var(--font-size_2xs)',
          '--compact_padding-left': 3,
          '--smallDesktop_border': 'var(--border_none)',
          '--smallDesktop_padding-block': 0,
          '--smallDesktop_padding-inline': 0,
          '--phone_border': 'var(--border_none)',
          '--phone_padding-block': 0,
          '--phone_padding-inline': 0,
          '--phone_font-size': 'var(--font-size_xs)',
          '--narrow_font-size': 'var(--font-size_2xs)',
        })}
        id="colourLabel"
        aria-live="polite"
      >
        --background-color: var(--color_{ink})
      </code>
    </div>
  )
}
export { Hero as Root, HeroIntro as Intro, HeroPalette as Palette }

const action = css.compose({
  '--text-decoration': 'none',
  '--display': 'flex',
  '--align-items': 'center',
  '--background-image': 'var(--gradient_sheen)',
  '--color': 'var(--color_ink)',
  '--height': '3.75rem',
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
  '--middle_padding-block': 0,
  '--middle_padding-inline': 4.25,
  '--middle_gap': 3,
  '--middle_font-size': 'var(--font-size_base)',
  '--phone_height': '3.25rem',
  '--phone_border-radius': 'var(--radius_sm)',
  '--phone_font-size': 'var(--font-size_sm)',
  '--phone_padding-block': 0,
  '--phone_padding-inline': 3,
  '--phone_gap': 2,
  '--phone_width': '100%',
  variants: {
    ink: {
      coral: { '--background-color': 'var(--color_coral)' },
      amber: { '--background-color': 'var(--color_amber)' },
      mint: { '--background-color': 'var(--color_mint)' },
      iris: { '--background-color': 'var(--color_iris)' },
    },
  },
})

const swatch = css.compose({
  '--width': '1.5rem',
  '--height': '1.5rem',
  '--border-radius': 'var(--radius_2xs)',
  '--background-image': 'var(--gradient_folded)',
  variants: {
    ink: {
      coral: { '--mix-bg-color': 'var(--color_coral)', '--mix-bg-percent': 29 },
      amber: { '--mix-bg-color': 'var(--color_amber)', '--mix-bg-percent': 21 },
      mint: { '--mix-bg-color': 'var(--color_mint)', '--mix-bg-percent': 24 },
      iris: { '--mix-bg-color': 'var(--color_iris)', '--mix-bg-percent': 20 },
    },
  },
})

export function useInk() {
  return useRequiredContext(Context).ink
}
