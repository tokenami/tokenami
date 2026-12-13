'use client'
import { createContext } from 'react'
import { useRequiredContext } from './use-required-context'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { css } from '@/css'
import { Panel } from './panel'
import { Button } from './Button.jsx'

type Row = { key?: string; parts: ReactNode[] }
function useVariants() {
  const [size, setSize] = useState<'lg' | 'sm'>('lg'),
    [tone, setTone] = useState<'coral' | 'mint'>('coral')
  return { size, setSize, tone, setTone }
}
const Context = createContext<ReturnType<typeof useVariants> | null>(null)
export function Root({ children }: { children: ReactNode }) {
  const state = useVariants()
  return (
    <section
      id="compose"
      style={css({ '--padding': 'var(--space_section)' })}
      aria-labelledby="composeTitle"
    >
      <header style={css({ '--margin-bottom': '2.25rem' })}>
        <div>
          <h2
            style={css({
              '--margin': '0',
              '--font-size': 'var(--font-size_title)',
              '--line-height': '1.14',
              '--font-weight': 'var(--weight_title)',
              '--letter-spacing': 'var(--tracking_title)',
            })}
            id="composeTitle"
          >
            Build variants into your components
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
            Give one button multiple sizes and colours. Tokenami’s{' '}
            <code style={css({ '--color': 'var(--color_peach)' })}>css.compose</code> lets you
            define variants alongside your base styles using the same theme tokens.
          </p>
        </div>
      </header>
      <Panel>
        <Context.Provider value={state}>{children}</Context.Provider>{' '}
      </Panel>
    </section>
  )
}

export function Preview() {
  const { size, setSize, tone, setTone } = useRequiredContext(Context)
  return (
    <div className="sample">
      <div
        style={css({
          '--justify-content': 'space-between',
          '--min-height': '3.75rem',
          '--padding-block': 3.5,
          '--padding-inline': 6.5,
          '--border-bottom': '0.0625rem solid var(--color_line)',
          '--font-weight': 'var(--weight_medium)',
          '--display': 'flex',
          '--align-items': 'center',
          '--gap': 2.5,
          '--stackControls_padding-inline': 4,
          '--stackControls_flex-direction': 'column',
          '--stackControls_align-items': 'stretch',
          '--stackControls_gap': 4,
        })}
        className="cap"
      >
        <span
          style={css({
            '--before_content': "''",
            '--before_width': '0.5rem',
            '--before_height': '0.5rem',
            '--before_border-radius': 'var(--radius_round)',
            '--before_background': 'var(--color_mint)',
            '--display': 'flex',
            '--align-items': 'center',
            '--gap': 2.5,
          })}
        >
          Live preview
        </span>
        <div
          style={css({
            '--gap': 2.5,
            '--display': 'flex',
            '--align-items': 'center',
            '--stackControls_justify-content': 'space-between',
            '--stackControls_gap': 3,
            '--stackControls_flex-wrap': 'wrap',
            '--wrapChoices_display': 'grid',
            '--wrapChoices_grid-template-columns': '100%',
            '--wrapChoices_gap': 2.5,
          })}
          className="choices"
        >
          <div style={choiceGroupStyle} role="group" aria-label="Size" data-prop="size">
            Size
            <button
              style={choiceStyle}
              value="sm"
              aria-pressed={size === 'sm'}
              onClick={() => setSize('sm')}
            >
              Small
            </button>
            <button
              style={choiceStyle}
              value="lg"
              aria-pressed={size === 'lg'}
              onClick={() => setSize('lg')}
            >
              Large
            </button>
          </div>
          <div style={choiceGroupStyle} role="group" aria-label="Tone" data-prop="tone">
            Tone
            <button
              style={choiceStyle}
              value="coral"
              aria-pressed={tone === 'coral'}
              onClick={() => setTone('coral')}
            >
              Coral
            </button>
            <button
              style={choiceStyle}
              value="mint"
              aria-pressed={tone === 'mint'}
              onClick={() => setTone('mint')}
            >
              Mint
            </button>
          </div>
        </div>
      </div>
      <div
        style={css({
          '--display': 'grid',
          '--align-content': 'center',
          '--justify-items': 'center',
          '--gap': 5,
          '--min-height': '13.875rem',
          '--background': 'var(--gradient_demoButtonDots)',
          '--stackControls_min-height': '11.5rem',
        })}
        className="canvas"
      >
        <Button size={size} tone={tone}>
          New release
        </Button>
      </div>
    </div>
  )
}
export function Code({ rows }: { rows: Row[] }) {
  const { size, tone } = useRequiredContext(Context)
  const [expanded, setExpanded] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!expanded && toggle.current === document.activeElement)
      toggle.current?.scrollIntoView({ block: 'nearest' })
  }, [expanded])
  return (
    <div style={css({ '--border-top': 'var(--border_panel)' })} className="recipe">
      <div
        style={css({
          '--justify-content': 'space-between',
          '--min-height': '3.75rem',
          '--padding-block': 0,
          '--padding-inline': 6.5,
          '--border-bottom': '0.0625rem solid var(--color_line)',
          '--font-weight': 'var(--weight_medium)',
          '--display': 'flex',
          '--align-items': 'center',
          '--gap': 2.5,
          '--stackControls_padding-inline': 4,
        })}
        className="cap"
      >
        <span style={css({ '--display': 'flex', '--align-items': 'center', '--gap': 2.5 })}>
          <svg
            style={css({
              '--width': '1.5rem',
              '--height': '1.125rem',
              '--color': 'var(--color_peach)',
            })}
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
          Button.jsx
        </span>
      </div>
      <div
        style={css({ '--position': 'relative', '--background': 'var(--color_code)' })}
        className="snippet"
      >
        <pre
          style={css(
            {
              '--padding-block': 5,
              '--padding-inline': 6.5,
              '--margin': '0',
              '--background': 'var(--color_clear)',
              '--border': 'var(--border_none)',
              '--border-radius': 'var(--radius_square)',
              '--color': 'var(--color_syntax)',
              '--font': 'clamp(0.8125rem,1.12vw,1rem)/1.55 var(--font_mono)',
              '--min-height': '0',
              '--white-space': 'pre',
              '--overflow-wrap': 'anywhere',
              '--line-height': '1.55',
              '--overflow-x': 'auto',
              '--stack_padding-block': 3.5,
              '--stack_padding-inline': 3.5,
              '--stack_min-height': 'auto',
              '--stackControls_padding-block': 4,
              '--stackControls_padding-inline': 4,
              '--stackControls_font-size': 'var(--font-size_xs)',
            },
            !expanded && {
              '--height': '10.375rem',
              '--overflow': 'hidden',
              '--mask-image': 'linear-gradient(black 30%,transparent 85%)',
              '--stackControls_height': '8.75rem',
            },
          )}
          id="buttonCode"
          inert={!expanded}
        >
          {rows.map(({ key, parts }, index) => (
            <span
              style={css(
                {
                  '--display': 'block',
                  '--min-height': '1lh',
                  '--width': 'max-content',
                  '--min-width': '100%',
                  '--padding-block': 0,
                  '--padding-inline': 3,
                  '--margin': '0 -0.75rem',
                  '--border-radius': 'var(--radius_2xs)',
                },
                (key === size || key === tone) && {
                  '--background': 'var(--mix-bg_opacity)',
                  '--mix-bg-color': 'var(--color_coral)',
                  '--mix-bg-percent': 14,
                  '--box-shadow': 'inset 0.1875rem 0 #ff9168',
                },
              )}
              key={index}
              className={key === size || key === tone ? 'active' : ''}
            >
              {parts}
            </span>
          ))}
        </pre>
        <div
          style={css(
            {
              '--display': 'flex',
              '--justify-content': 'center',
              '--padding': 'var(--space_demoDisclosureInset)',
            },
            !expanded && { '--position': 'absolute', '--inset': 'auto 0 0' },
          )}
          className="disclosure"
        >
          <button
            style={css({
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
              '--font': 'inherit',
              '--padding-block': 1.75,
              '--padding-inline': 4,
              '--border-radius': 'var(--radius_pill)',
              '--white-space': 'nowrap',
              '--box-shadow': '0 0.1875rem 0.75rem #05081355',
              '--pressed_background': 'var(--color_soft)',
              '--pressed_border-color': 'var(--color_edgeCoral)',
              '--pressed_color': 'var(--color_peach)',
              '--hover_background': 'var(--color_hover)',
            })}
            id="toggleButtonCode"
            type="button"
            aria-controls="buttonCode"
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
            ref={toggle}
          >
            <span>{expanded ? 'Hide code' : 'Show code'}</span>
            <svg
              style={css(
                { '--color': 'var(--color_peach)', '--width': '0.875rem', '--height': '0.875rem' },
                expanded && { '--transform': 'rotate(180deg)' },
              )}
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

const choiceGroupStyle = css({
  '--color': 'var(--color_dim)',
  '--font-size': 'var(--font-size_md)',
  '--font-weight': 'var(--weight_regular)',
  '--gap': 2.5,
  '--display': 'flex',
  '--align-items': 'center',
  '--wrapChoices_display': 'grid',
  '--wrapChoices_grid-template-columns': '1fr 1.5fr 1.5fr',
})

const choiceStyle = css({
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
  '--gap': 2.25,
  '--font': 'inherit',
  '--padding-block': 1.5,
  '--padding-inline': 3,
  '--border-radius': 'var(--radius_xs)',
  '--min-width': '4.75rem',
  '--firstChoice_margin-left': '0.5rem',
  '--wrapChoices_firstChoice_margin-left': '0',
  '--pressed_background': 'var(--color_soft)',
  '--pressed_border-color': 'var(--color_edgeCoral)',
  '--pressed_color': 'var(--color_peach)',
  '--hover_background': 'var(--color_hover)',
  '--wrapChoices_min-width': '0',
  '--wrapChoices_padding-block': 1.5,
  '--wrapChoices_padding-inline': 1.5,
})
