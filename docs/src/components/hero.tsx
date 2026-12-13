'use client'
import { createContext, use } from 'react'
import * as TokenSelect from './token-select'
import { useState, useEffect, type ReactNode } from 'react'
import { css } from '@/css'
const inks = {
  coral: { color: 'var(--color_coral)', fold: '#b52d24' },
  amber: { color: 'var(--color_amber)', fold: '#c58144' },
  mint: { color: 'var(--color_mint)', fold: '#599786' },
  iris: { color: 'var(--color_iris)', fold: '#5f66be' },
} as const
const sizeTokens = {
  '8xl': 'var(--font-size_8xl)',
  '7xl': 'var(--font-size_7xl)',
  '6xl': 'var(--font-size_6xl)',
} as const
const trackingTokens = {
  tight: 'var(--tracking_tight)',
  snug: 'var(--tracking_snug)',
  normal: 'var(--tracking_normal)',
} as const

function useHeroState() {
  const [ink, setInk] = useState<keyof typeof inks>('coral')
  const [size, setSize] = useState<keyof typeof sizeTokens>('8xl')
  const [tracking, setTracking] = useState<keyof typeof trackingTokens>('tight')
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
          '--padding': 'clamp(36px,3.4vw,49px) 0 clamp(50px,5.486vw,79px)',
          '--row-gap': '4px',
          '--tablet_grid-template-columns': 'minmax(0,1fr)',
          '--tablet_grid-template-areas': '"intro" "art" "palette" "frameworks"',
          '--tablet_justify-items': 'center',
          '--tablet_row-gap': '0px',
          '--tablet_padding': '36px 0 44px',
          '--phone_padding': '24px 0 36px',
        })}
      >
        {children}
      </div>
    </Context.Provider>
  )
}
function HeroIntro() {
  const { ink, size, setSize, tracking, setTracking, wide } = use(Context)!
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
        '--min-width': '0px',
        '--padding-bottom': 'clamp(32px,4.5vw,65px)',
        '--tablet_width': 'min(100%,600px)',
        '--tablet_padding-bottom': '0px',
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
        style={css({
          '--font-size': wide ? 'var(--font-size_wide)' : sizeTokens[size],
          '--letter-spacing': trackingTokens[tracking],
          '--font-weight': 'var(--weight_heading)',
          '--line-height': 1.06,
          '--margin': '12px 0 0 -.042em',
          '--text-wrap': 'balance',
          '--tablet_margin': '10px 0 0',
        })}
      >
        Utility-first CSS <span>for dynamic UIs.</span>
      </h1>
      <p
        style={css({
          '--margin': 'clamp(20px,2vw,29px) 0 0',
          '--font-size': 'clamp(18px,1.53vw,22px)',
          '--line-height': 1.54,
          '--letter-spacing': '-.02em',
          '--font-weight': 395,
          '--color': 'var(--color_body)',
          '--text-wrap': 'balance',
          '--max-width': '23em',
          '--tablet_margin': '20px auto 0',
          '--tablet_font-size': 'clamp(17px,2.7vw,21px)',
          '--phone_margin-top': '16px',
          '--phone_font-size': '16px',
          '--phone_line-height': 1.48,
        })}
      >
        Everything you love about <span className="phrase">utility-first CSS,</span> expressed
        through type-safe CSS variables.
      </p>
      <div className="heroActions">
        <a
          className="startLink"
          style={css({
            '--background-color': inks[ink].color,
            '--background-image': 'var(--gradient_sheen)',
            '--color': 'var(--color_ink)',
            '--height': '60px',
            '--justify-content': 'center',
            '--border-radius': 'var(--radius_lg)',
            '--border': '1px solid #ffffff54',
            '--padding': '0 24px',
            '--font-size': 'var(--font-size_lg)',
            '--letter-spacing': '-.025em',
            '--font-weight': 'var(--weight_semibold)',
            '--gap': 5,
            '--hover_filter': 'brightness(1.07)',
            '--middle_padding': '0 17px',
            '--middle_gap': 3,
            '--middle_font-size': '16px',
            '--phone_height': '52px',
            '--phone_border-radius': 'var(--radius_sm)',
            '--phone_font-size': '14px',
            '--phone_padding': '0 12px',
            '--phone_gap': 2,
            '--narrow_width': '100%',
          })}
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
              '--height': '60px',
              '--justify-content': 'center',
              '--border-radius': 'var(--radius_lg)',
              '--hover_background-color': '#222936',
              '--phone_height': '52px',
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
              '--bottom': 'calc(100% + 6px)',
              '--background': '#2d3443',
              '--color': 'var(--color_paper)',
              '--border-radius': '6px',
              '--padding': '6px 10px',
              '--font-size': '14px',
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
  const { ink, setInk } = use(Context)!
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
        '--tablet_margin-top': '10px',
      })}
    >
      <div className="swatches" role="group" aria-label="Butterfly and Get started colour">
        {(Object.keys(inks) as (keyof typeof inks)[]).map((key) => (
          <button
            key={key}
            aria-label={key}
            data-ink={key}
            aria-pressed={key === ink}
            onClick={() => setInk(key)}
          >
            <span
              style={css({
                '--width': '24px',
                '--height': '24px',
                '--border-radius': '4px',
                '--background-image': 'var(--gradient_folded)',
                '--swatch': inks[key].color,
                '--fold': inks[key].fold,
              })}
            />
          </button>
        ))}
      </div>
      <code id="colourLabel" aria-live="polite">
        --background-color: {inks[ink].color}
      </code>
    </div>
  )
}
export { Hero as Root, HeroIntro as Intro, HeroPalette as Palette }
