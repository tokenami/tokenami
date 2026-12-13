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
      <div className="typeTools">
        <TokenSelect.Root value={size} onValueChange={(v) => v && setSize(v)}>
          <TokenSelect.Trigger id="pickSize" aria-label="Heading font size">
            <span className="longKey">--font-size:</span>
            <span className="shortKey">Size:</span>
            <b>
              <span className="valueWrap">var(--font-size_</span>
              <span id="sizeLabel">{size}</span>
              <span className="valueWrap">)</span>
            </b>
          </TokenSelect.Trigger>
          <TokenSelect.Popup>
            <TokenSelect.Item value="8xl">8xl</TokenSelect.Item>
            <TokenSelect.Item value="7xl">7xl</TokenSelect.Item>
            <TokenSelect.Item value="6xl">6xl</TokenSelect.Item>
          </TokenSelect.Popup>
        </TokenSelect.Root>
        <TokenSelect.Root value={tracking} onValueChange={(v) => v && setTracking(v)}>
          <TokenSelect.Trigger id="pickSpace" aria-label="Heading letter spacing">
            <span className="longKey">--letter-spacing:</span>
            <span className="shortKey">Tracking:</span>
            <b>
              <span className="valueWrap">var(--tracking_</span>
              <span id="spaceLabel">{tracking}</span>
              <span className="valueWrap">)</span>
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
        Utility-first CSS <span>for dynamic UIs.</span>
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
        Everything you love about <span className="phrase">utility-first CSS,</span> expressed
        through type-safe CSS variables.
      </p>
      <div className="heroActions">
        <a
          className={actionClass('startLink')}
          style={actionStyle()}
          href="https://github.com/tokenami/tokenami#installation"
          target="_blank"
          rel="noopener"
        >
          Get started
          <svg viewBox="0 0 22 18" aria-hidden="true">
            <path d="M1 9h20m-8 -8 8 8 -8 8" stroke="currentColor" fill="none" strokeWidth="1.8" />
          </svg>
        </a>
        <div className="installBox">
          <button
            id="install"
            onClick={copy}
            style={css({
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
            <code>
              <span>npm i -D tokenami</span>
              <span>npm i @tokenami/css</span>
            </code>
            <svg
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
        '--grid-area': 'palette',
        '--justify-content': 'center',
        '--gap': 4,
        '--flex-wrap': 'wrap',
        '--compact_flex-direction': 'column',
        '--compact_gap': 1,
        '--tablet_margin-top': 2.5,
      })}
    >
      <div className="swatches" role="group" aria-label="Butterfly and Get started colour">
        {palette.map((key) => {
          const [cn, sx] = swatch({ ink: key })
          return (
            <button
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
      <code id="colourLabel" aria-live="polite">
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
