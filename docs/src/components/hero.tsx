'use client'
import type { Variants } from '@/css'
import { createContext } from 'react'
import { useRequiredContext } from './use-required-context'
import * as TokenSelect from './token-select'
import { useState, useEffect, type ReactNode } from 'react'
import { css } from '@/css'

type Heading = Required<Variants<typeof heading>>
type Ink = Required<Variants<typeof action>>['ink']
const palette = ['coral', 'amber', 'mint', 'iris'] as const satisfies readonly Ink[]

function useHeroState() {
  const [ink, setInk] = useState<Ink>('coral')
  const [size, setSize] = useState<Heading['size']>('8xl')
  const [tracking, setTracking] = useState<Heading['tracking']>('tight')
  return {
    ink,
    setInk,
    size,
    setSize,
    tracking,
    setTracking,
    wide: size === '8xl' && tracking === 'normal',
  }
}
const Context = createContext<ReturnType<typeof useHeroState> | null>(null)
export function Hero({ children }: { children: ReactNode }) {
  const state = useHeroState()
  const { ink, wide } = state
  return (
    <Context.Provider value={state}>
      {' '}
      <div
        className="heroGrid"
        data-palette={ink}
        style={css({
          '--display': 'grid',
          '--align-items': 'center',
          '--grid-template-columns': wide
            ? 'minmax(0,53%) minmax(0,47%)'
            : 'repeat(2,minmax(0,1fr))',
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
  const { ink, size, setSize, tracking, setTracking, wide } = useRequiredContext(Context)
  const [headingClass, headingStyle] = heading({ size, tracking })
  const [actionClass, actionStyle] = action({ ink })
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (copied) {
      const id = setTimeout(() => setCopied(false), 1400)
      return () => clearTimeout(id)
    }
  }, [copied])
  async function copy() {
    const command = 'npm i -D tokenami && npm i @tokenami/css'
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
      <div
        style={css({
          '--font': 'clamp(0.75rem,.92vw,0.8125rem)/1.4 var(--font_mono)',
          '--gap': 'var(--space_controls)',
          '--color': 'var(--color_typeKey)',
          '--flex-wrap': 'wrap',
          '--display': 'flex',
          '--align-items': 'center',
          '--shortLabels_font-size': 'var(--font-size_xs)',
          '--compact_font-size': 'var(--font-size_2xs)',
          '--compact_gap': 3.5,
          '--tablet_justify-content': 'center',
          '--phone_gap': 4.5,
        })}
        className="typeTools"
      >
        <TokenSelect.Root value={size} onValueChange={(v) => v && setSize(v)}>
          <TokenSelect.Trigger
            style={typeControlStyle}
            id="pickSize"
            aria-label="Heading font size"
          >
            <span style={desktopTextStyle} className="longKey">
              --font-size:
            </span>
            <span style={phoneTextStyle} className="shortKey">
              Size:
            </span>
            <b style={tokenTextStyle}>
              <span style={compactLabelStyle} className="valueWrap">
                var(--font-size_
              </span>
              <span id="sizeLabel">{size}</span>
              <span style={compactLabelStyle} className="valueWrap">
                )
              </span>
            </b>
          </TokenSelect.Trigger>
          <TokenSelect.Popup>
            <TokenSelect.Item value="8xl">8xl</TokenSelect.Item>
            <TokenSelect.Item value="7xl">7xl</TokenSelect.Item>
            <TokenSelect.Item value="6xl">6xl</TokenSelect.Item>
          </TokenSelect.Popup>
        </TokenSelect.Root>
        <TokenSelect.Root value={tracking} onValueChange={(v) => v && setTracking(v)}>
          <TokenSelect.Trigger
            style={typeControlStyle}
            id="pickSpace"
            aria-label="Heading letter spacing"
          >
            <span style={desktopTextStyle} className="longKey">
              --letter-spacing:
            </span>
            <span style={phoneTextStyle} className="shortKey">
              Tracking:
            </span>
            <b style={tokenTextStyle}>
              <span style={compactLabelStyle} className="valueWrap">
                var(--tracking_
              </span>
              <span id="spaceLabel">{tracking}</span>
              <span style={compactLabelStyle} className="valueWrap">
                )
              </span>
            </b>
          </TokenSelect.Trigger>
          <TokenSelect.Popup>
            <TokenSelect.Item value="tight">Tight · −0.05em</TokenSelect.Item>
            <TokenSelect.Item value="snug">Snug · −0.03em</TokenSelect.Item>
            <TokenSelect.Item value="normal">Normal · 0em</TokenSelect.Item>
          </TokenSelect.Popup>
        </TokenSelect.Root>
      </div>
      <h1
        id="HeadingType"
        className={headingClass()}
        style={headingStyle(wide && { '--font-size': 'var(--font-size_wide)' })}
      >
        Utility-first CSS <span style={css({ '--display': 'block' })}>for dynamic UIs.</span>
      </h1>
      <p
        style={css({
          '--margin': '0',
          '--margin-top': 'var(--space_descriptionTop)',
          '--font-size': 'var(--font-size_intro)',
          '--line-height': 1.54,
          '--letter-spacing': 'var(--tracking_copy)',
          '--font-weight': 'var(--weight_copy)',
          '--color': 'var(--color_body)',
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
        Everything you love about{' '}
        <span style={css({ '--tablet_white-space': 'nowrap' })} className="phrase">
          utility-first CSS,
        </span>{' '}
        expressed through type-safe CSS variables.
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
          '--narrow_flex-direction': 'column',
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
          style={css({ '--position': 'relative', '--narrow_width': '100%' })}
          className="installBox"
        >
          <button
            id="install"
            onClick={copy}
            style={css({
              '--padding-block': 0,
              '--padding-inline': 4.75,
              '--gap': 5.5,
              '--color': 'var(--color_installText)',
              '--text-align': 'left',
              '--background': 'var(--color_install)',
              '--border': 'var(--border_install)',
              '--display': 'flex',
              '--align-items': 'center',
              '--compact_padding-block': 0,
              '--compact_padding-inline': 3.25,
              '--compact_gap': 3,
              '--phone_padding-block': 0,
              '--phone_padding-inline': 2.5,
              '--phone_gap': 2.25,
              '--narrow_width': '100%',
              '--narrow_gap': 5.5,
              '--height': '3.75rem',
              '--justify-content': 'center',
              '--border-radius': 'var(--radius_lg)',
              '--hover_background-color': 'var(--color_copyHover)',
              '--phone_height': '3.25rem',
              '--phone_border-radius': 'var(--radius_sm)',
            })}
            type="button"
            aria-label="Copy both install commands for tokenami and @tokenami/css"
          >
            <code
              style={css({
                '--font': 'var(--font-size_md)/1.42 var(--font_mono)',
                '--white-space': 'nowrap',
                '--compact_font-size': 'var(--font-size_sm)',
                '--smallDesktop_font-size': 'var(--font-size_xs)',
                '--phone_font-size': 'var(--font-size_2xs)',
              })}
            >
              <span style={captionStyle}>npm i -D tokenami</span>
              <span style={captionStyle}>npm i @tokenami/css</span>
            </code>
            <svg
              style={css({
                '--width': '1.25rem',
                '--height': 'auto',
                '--color': 'var(--color_copyText)',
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
              '--background': 'var(--color_toast)',
              '--color': 'var(--color_paper)',
              '--border-radius': 'var(--radius_toast)',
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
          '--color': 'var(--color_swatchLabel)',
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

const heading = css.compose({
  '--font-weight': 'var(--weight_heading)',
  '--line-height': 1.06,
  '--margin': '0 0 0 -.042em',
  '--margin-top': 3,
  '--text-wrap': 'balance',
  '--tablet_margin-top': 2.5,
  '--tablet_margin-left': '0',

  variants: {
    size: {
      '8xl': { '--font-size': 'var(--font-size_8xl)' },
      '7xl': { '--font-size': 'var(--font-size_7xl)' },
      '6xl': { '--font-size': 'var(--font-size_6xl)' },
    },
    tracking: {
      tight: { '--letter-spacing': 'var(--tracking_tight)' },
      snug: { '--letter-spacing': 'var(--tracking_snug)' },
      normal: { '--letter-spacing': 'var(--tracking_normal)' },
    },
  },
})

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
  '--narrow_width': '100%',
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
  '--border-radius': 'var(--radius_swatch)',
  '--background-image': 'var(--gradient_folded)',
  variants: {
    ink: {
      coral: { '--swatch': 'var(--color_coral)', '--fold': 'var(--color_coralFold)' },
      amber: { '--swatch': 'var(--color_amber)', '--fold': 'var(--color_amberFold)' },
      mint: { '--swatch': 'var(--color_mint)', '--fold': 'var(--color_mintFold)' },
      iris: { '--swatch': 'var(--color_iris)', '--fold': 'var(--color_irisFold)' },
    },
  },
})

export function useInk() {
  return useRequiredContext(Context).ink
}

const typeControlStyle = css({
  '--font': 'inherit',
  '--color': 'inherit',
  '--min-height': '2.625rem',
  '--position': 'relative',
  '--white-space': 'nowrap',
  '--border-radius': 'var(--radius_toast)',
  '--gap': 'var(--space_inline)',
  '--display': 'flex',
  '--align-items': 'center',
  '--within_outline': '0.0625rem solid var(--color_peach)',
  '--within_outline-offset': '0.1875rem',
  '--hover_background': 'var(--color_faintLine)',
  '--after_content': "''",
  '--after_width': '0.3125rem',
  '--after_height': '0.3125rem',
  '--after_border': 'var(--border_accentChevron)',
  '--after_border-width': '0 0.09375rem 0.09375rem 0',
  '--after_transform': 'translateY(-0.125rem) rotate(45deg)',
  '--after_margin-right': '0.1875rem',
})

const desktopTextStyle = css({ '--phone_display': 'none' })

const phoneTextStyle = css({ '--display': 'none', '--phone_display': 'inline' })

const tokenTextStyle = css({
  '--font-weight': 'var(--weight_regular)',
  '--color': 'var(--color_tokenText)',
})

const compactLabelStyle = css({ '--shortLabels_display': 'none' })

const captionStyle = css({
  '--display': 'block',
  '--before_content': "'$ '",
  '--before_color': 'var(--color_mutedLabel)',
})
