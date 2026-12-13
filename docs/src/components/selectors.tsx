'use client'
import { ConfigCode } from './config-code'
import { createContext, useRef, useState } from 'react'
import { useRequiredContext } from './use-required-context'
import { css } from '@/css'
import { Panel } from './panel'

const folds = [
  { name: 'Fox', accent: 'var(--color_peach)' },
  { name: 'Boat', accent: 'var(--color_mint)' },
  { name: 'Crane', accent: 'var(--color_demoCrane)' },
] as const
const Context = createContext<[boolean, React.Dispatch<React.SetStateAction<boolean>>] | null>(null)
export function Root({ children, guide }: React.PropsWithChildren<{ guide: React.ReactNode }>) {
  const state = useState(true)
  return (
    <section
      style={css({ '--padding': 'var(--space_section)' })}
      id="keyboard"
      aria-labelledby="keyboardTitle"
    >
      <header>
        <h2
          style={css({
            '--position': 'relative',
            '--margin': '0',
            '--font-size': 'var(--font-size_title)',
            '--line-height': '1.14',
            '--font-weight': 'var(--weight_title)',
            '--letter-spacing': 'var(--tracking_title)',
          })}
          id="keyboardTitle"
        >
          {guide}
          Group selectors under one name
        </h2>
        <p
          style={css({
            '--margin': '0.9375rem 0 0',
            '--color': 'var(--color_dim)',
            '--font-size': 'var(--font-size_description)',
            '--letter-spacing': 'var(--tracking_copy)',
            '--max-width': '54.0625rem',
            '--text-wrap': 'pretty',
          })}
        >
          Define a group once and reuse it across components. For example, pair{' '}
          <code style={inlineCodeStyle}>:hover</code> with{' '}
          <code style={inlineCodeStyle}>:focus-visible</code> so every{' '}
          <code style={inlineCodeStyle}>--hover_*</code> utility also styles keyboard focus.
        </p>
      </header>
      <Panel
        className="keyLab"
        style={{
          '--display': 'grid',
          '--grid-template-columns': '45% 55%',
          '--stack_grid-template-columns': '100%',
          '--margin-top': 9,
        }}
      >
        <Context.Provider value={state}>{children}</Context.Provider>{' '}
      </Panel>
    </section>
  )
}

export function Editor() {
  const [group, setGroup] = useRequiredContext(Context)
  return (
    <div
      style={css({
        '--border-right': '0.0625rem solid var(--color_line)',
        '--background': 'var(--color_panel)',
        '--stack_border': 'var(--border_none)',
        '--stack_border-bottom': '0.0625rem solid var(--color_line)',
      })}
      className="keyEditor"
    >
      <div style={fileHeadingStyle} className="keyBar">
        <div style={fileLabelStyle}>
          <svg
            style={css({
              '--width': '1.375rem',
              '--height': '1.25rem',
              '--smallPhone_display': 'none',
            })}
            width="22"
            height="20"
            viewBox="0 0 22 20"
            fill="none"
            stroke="#ff9672"
            strokeWidth="1.7"
            aria-hidden="true"
          >
            <path d="M6 5 1 10l5 5M16 5l5 5-5 5M13 2 9 18" />
          </svg>
          tokenami.config.ts
        </div>
        <label
          style={css({
            '--cursor': 'pointer',
            '--gap': 3,
            '--font': '400 var(--font-size_md) var(--font_sans)',
            '--color': 'var(--color_dim)',
            '--display': 'flex',
            '--align-items': 'center',
            '--flex-wrap': 'wrap',
            '--justify-content': 'space-between',
            '--smallPhone_font-size': 'var(--font-size_sm)',
          })}
        >
          <input
            style={css({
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
            })}
            type="checkbox"
            id="includeFocus"
            checked={group}
            onChange={(e) => setGroup(e.target.checked)}
          />
          Include focus
        </label>
      </div>
      <div
        style={css({
          '--padding': 'var(--space_demoKeyboardBodyInset)',
          '--background': 'var(--color_panel)',
          '--smallKeyboard_padding-block': 6.25,
          '--smallKeyboard_padding-inline': 4,
          '--stack_padding-block': 5.5,
          '--stack_padding-inline': 5.5,
          '--smallPhone_padding-block': 4.5,
          '--smallPhone_padding-inline': 3.25,
        })}
        className="keyBody"
      >
        <pre
          style={css({
            '--padding-block': 0,
            '--padding-inline': 0,
            '--margin': '0',
            '--background': 'var(--gradient_none)',
            '--border': 'var(--border_none)',
            '--border-radius': 'var(--radius_lg)',
            '--color': 'var(--color_syntax)',
            '--font': 'clamp(0.8125rem,1.12vw,1rem)/1.55 var(--font_mono)',
            '--min-height': '0',
            '--white-space': 'pre-wrap',
            '--overflow-wrap': 'anywhere',
            '--line-height': '1.7',
            '--font-size': 'var(--font-size_code)',
            '--stack_padding-block': 3.5,
            '--stack_padding-inline': 3.5,
            '--stack_min-height': 'auto',
            '--smallPhone_font-size': 'var(--font-size_2xs)',
          })}
        >
          <ConfigCode>
            <span style={focusTextStyle}>{'selectors'}</span>
            {': {\n    hover: '}
            <em style={stringLiteralStyle}>
              {"'&:hover"}
              <mark
                style={css({
                  '--color': 'var(--color_peach)',
                  '--background': 'var(--color_soft)',
                  '--border-radius': 'var(--radius_demoMeter)',
                })}
                id="focusEdit"
                hidden={!group}
              >
                {', &:focus-visible'}
              </mark>
              {"'"}
            </em>
            {',\n  }'}
          </ConfigCode>
        </pre>
        <div
          style={css({
            '--font-size': 'var(--font-size_md)',
            '--color': 'var(--color_subtle)',
            '--border-top': 'var(--border_panel)',
            '--padding': 'var(--space_demoUsageLabelInset)',
            '--margin-top': 7,
          })}
          className="usageLabel"
        >
          DownloadLink.tsx
        </div>
        <pre
          style={css({
            '--padding-block': 0,
            '--padding-inline': 0,
            '--margin': '0',
            '--background': 'var(--gradient_none)',
            '--border': 'var(--border_none)',
            '--border-radius': 'var(--radius_lg)',
            '--color': 'var(--color_syntax)',
            '--font': 'clamp(0.8125rem,1.12vw,1rem)/1.55 var(--font_mono)',
            '--min-height': '6.8em',
            '--white-space': 'pre-wrap',
            '--overflow-wrap': 'anywhere',
            '--line-height': '1.7',
            '--font-size': 'var(--font-size_code)',
            '--stack_padding-block': 3.5,
            '--stack_padding-inline': 3.5,
            '--stack_min-height': 'auto',
            '--smallPhone_font-size': 'var(--font-size_2xs)',
          })}
        >
          <span style={focusTextStyle}>{'css'}</span>
          {'({\n  '}
          <em style={stringLiteralStyle}>{"'--hover_background'"}</em>
          {': accent,\n  '}
          <em style={stringLiteralStyle}>{"'--hover_color'"}</em>
          {": 'var(--color_night)',\n})"}
        </pre>
      </div>
    </div>
  )
}
export function Preview() {
  const [group] = useRequiredContext(Context)
  const [hovered, setHovered] = useState<string | null>(null)
  const [focused, setFocused] = useState<string | null>(null)
  const links = useRef<HTMLElement>(null)
  const nextIndex = useRef(0)

  function focusNextLink() {
    const link = links.current?.querySelectorAll('a')[nextIndex.current]
    if (!link) return
    setHovered(null)
    link.focus({ preventScroll: true })
    // Touch-initiated focus doesn't always match :focus-visible.
    setFocused(folds[nextIndex.current].name)
    nextIndex.current = (nextIndex.current + 1) % folds.length
  }

  const active = Boolean(hovered || (group && focused))
  return (
    <div style={css({ '--display': 'flex', '--flex-direction': 'column' })} className="keyPreview">
      <div style={fileHeadingStyle} className="keyBar">
        <div style={fileLabelStyle}>
          <i
            style={css({
              '--height': '0.5rem',
              '--width': '0.5rem',
              '--border-radius': 'var(--radius_round)',
              '--background': 'var(--color_mint)',
            })}
          ></i>
          Live preview
        </div>
        <button
          type="button"
          aria-label="Next link (Tab)"
          aria-controls="origamiLinks"
          onClick={focusNextLink}
          style={css({
            '--display': 'none',
            '--stack_display': 'inline-flex',
            '--touch_display': 'inline-flex',
            '--align-items': 'center',
            '--gap': 2,
            '--padding-inline': 3,
            '--min-height': '2.5rem',
            '--narrow_padding-inline': 2,
            '--background': 'var(--color_tile)',
            '--hover_background': 'var(--color_hover)',
            '--border': 'var(--border_panel)',
            '--color': 'var(--color_paper)',
            '--font': 'inherit',
          })}
        >
          Next
          <kbd
            style={css({
              '--font': 'var(--font-size_2xs) var(--font_mono)',
              '--border': 'var(--border_demoControl)',
              '--border-radius': 'var(--radius_2xs)',
              '--padding-inline': 1.5,
              '--padding-block': 0.75,
            })}
          >
            Tab ⇥
          </kbd>
        </button>
      </div>
      <div
        style={css({
          '--display': 'flex',
          '--flex-direction': 'column',
          '--justify-content': 'center',
          '--align-items': 'center',
          '--gap': 9,
          '--padding': 'var(--space_demoKeyboardSurfaceInset)',
          '--flex': '1',
          '--background': 'var(--gradient_demoDots)',
          '--smallKeyboard_padding-block': 8,
          '--smallKeyboard_padding-inline': 5,
          '--stack_gap': 7,
          '--smallPhone_padding-inline': 3.5,
        })}
        className="keySurface"
      >
        <nav
          ref={links}
          id="origamiLinks"
          aria-label="Download origami SVGs"
          style={css({
            '--width': 'min(100%,32.5rem)',
            '--display': 'grid',
            '--grid-template-columns': 'repeat(3,minmax(0,1fr))',
            '--gap': 'var(--space_demoDownloads)',
          })}
        >
          {folds.map(({ name, accent }) => (
            <a
              key={name}
              href={'/' + name + '.svg'}
              download={'tokenami-' + name.toLowerCase() + '.svg'}
              aria-label={'Download ' + name + ' SVG'}
              data-focus={focused === name ? '' : undefined}
              onPointerEnter={() => setHovered(name)}
              onPointerLeave={() => setHovered(null)}
              onFocus={(e) => setFocused(e.currentTarget.matches(':focus-visible') ? name : null)}
              onBlur={() => setFocused(null)}
              style={css(
                {
                  '--display': 'flex',
                  '--align-items': 'center',
                  '--flex-direction': 'column',
                  '--justify-content': 'center',
                  '--gap': 3,
                  '--phone_gap': 1.5,
                  '--background': 'var(--color_tile)',
                  '--color': 'var(--color_paper)',
                  '--border-radius': 'var(--radius_xl)',
                  '--box-shadow': 'inset 0 0 0 0.0625rem #ffffff20,0 0.3125rem 0.625rem #060c161f',
                  '--padding': 'var(--space_demoDownload)',
                  '--font': '550 clamp(0.875rem,1.25vw,1.125rem) var(--font_sans)',
                  '--keyboard_outline': '0.125rem solid #f8f2df',
                  '--keyboard_outline-offset': '0.25rem',
                },
                group
                  ? {
                      '--interactive_background': accent,
                      '--keyboard_background': accent,
                      '--keyboard_color': 'var(--color_night)',
                      '--interactive_color': 'var(--color_night)',
                    }
                  : { '--hover_background': accent, '--hover_color': 'var(--color_night)' },
              )}
            >
              <img
                alt=""
                src={'/' + name + '.svg'}
                style={css({
                  '--width': '68%',
                  '--max-width': '7rem',
                  '--filter': 'drop-shadow(0 0.375rem 0.25rem #110d2538)',
                })}
              />
              <span
                style={css({
                  '--color': 'var(--color_current)',
                  '--display': 'flex',
                  '--align-items': 'center',
                  '--gap': 1.75,
                  '--phone_gap': 1,
                  '--phone_font-size': 'var(--font-size_xs)',
                })}
              >
                {name}
                <svg
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  aria-hidden="true"
                  style={css({
                    '--color': 'var(--color_current)',
                    '--width': '1rem',
                    '--height': '1rem',
                    '--phone_width': '0.75rem',
                  })}
                >
                  <path d="M8 1v9m-4-4 4 4 4-4M2 11v3h12v-3" />
                </svg>
              </span>
            </a>
          ))}
        </nav>
        <div
          style={css({
            '--font': 'var(--font-size_sm) var(--font_mono)',
            '--color': 'var(--color_dim)',
            '--justify-content': 'center',
            '--gap': 3,
            '--flex-wrap': 'wrap',
            '--display': 'flex',
            '--align-items': 'center',
            '--smallPhone_gap': 1.5,
            '--smallPhone_font-size': 'var(--font-size_2xs)',
          })}
          className="keyReadout"
          aria-live="polite"
        >
          <span style={css({ '--width': '20ch', '--text-align': 'right' })} id="keySource">
            {hovered
              ? hovered + ' :hover'
              : focused
                ? focused + ' :focus-visible'
                : 'No active link'}
          </span>
          <span aria-hidden="true">→</span>Hover styles
          <b
            style={css({
              '--font-weight': 'var(--weight_medium)',
              '--color': 'var(--color_dim)',
              '--background': 'var(--color_hover)',
              '--padding-block': 0.75,
              '--padding-inline': 2.25,
              '--border-radius': 'var(--radius_demoTag)',
              '--min-width': '2.8125rem',
              '--text-align': 'center',
              '--active_color': 'var(--color_string)',
              '--active_background': 'var(--color_demoEnabled)',
            })}
            id="keyState"
            data-on={active ? '' : undefined}
          >
            {active ? 'on' : 'off'}
          </b>
        </div>
      </div>
    </div>
  )
}

const inlineCodeStyle = css({
  '--font': '.92em var(--font_mono)',
  '--color': 'var(--color_peach)',
  '--white-space': 'nowrap',
})

const fileHeadingStyle = css({
  '--padding-block': 3.25,
  '--padding-inline': 6.5,
  '--min-height': '4.5rem',
  '--justify-content': 'space-between',
  '--border-bottom': '0.0625rem solid var(--color_line)',
  '--font': '500 var(--font-size_lg) var(--font_sans)',
  '--background': 'var(--color_panel)',
  '--display': 'flex',
  '--align-items': 'center',
  '--gap': 3,
  '--smallKeyboard_padding-block': 3,
  '--smallKeyboard_padding-inline': 4,
  '--smallKeyboard_font-size': 'var(--font-size_md)',
  '--stack_min-height': '3.875rem',
  '--stack_flex-wrap': 'wrap',
  '--smallPhone_gap': 1.75,
  '--smallPhone_font-size': 'var(--font-size_sm)',
  '--smallPhone_padding-block': 3,
  '--smallPhone_padding-inline': 3,
})

const fileLabelStyle = css({
  '--display': 'flex',
  '--align-items': 'center',
  '--gap': 3,
  '--smallPhone_gap': 1.5,
})

const focusTextStyle = css({ '--color': 'var(--color_demoCrane)' })

const stringLiteralStyle = css({ '--font-style': 'normal', '--color': 'var(--color_string)' })
