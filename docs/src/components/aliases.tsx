'use client'
import { ConfigCode } from './config-code'
import { createContext } from 'react'
import { useRequiredContext } from './use-required-context'
import { useState } from 'react'
import { css, createCss } from '@tokenami/css'
import { Panel } from './panel'
import { aliases } from '../aliases'
const logicalCss = createCss({ aliases })
function useAliasState() {
  const [rtl, setRtl] = useState(true)
  const [logical, setLogical] = useState(true)
  return { rtl, setRtl, logical, setLogical }
}
const Context = createContext<ReturnType<typeof useAliasState> | null>(null)
export function Aliases({ children }: { children: React.ReactNode }) {
  const state = useAliasState()
  return (
    <section
      style={css({ '--padding': 'var(--space_demoPanelInset)' })}
      id="aliases"
      className="studio"
      aria-labelledby="aliasTitle"
    >
      <header style={css({ '--gap': 5.5, '--margin-bottom': 'clamp(1.75rem,3.3vw,3rem)' })}>
        <h2
          style={css({
            '--margin': '0',
            '--font-size': 'var(--font-size_title)',
            '--line-height': '1.14',
            '--font-weight': 'var(--weight_title)',
            '--letter-spacing': 'var(--tracking_title)',
            '--text-wrap': 'balance',
          })}
          id="aliasTitle"
        >
          Define your own property aliases
        </h2>
        <p
          style={css({
            '--margin': '0.9375rem 0 0',
            '--color': 'var(--color_dim)',
            '--font-size': 'var(--font-size_description)',
            '--letter-spacing': 'var(--tracking_copy)',
            '--max-width': '59.375rem',
            '--text-wrap': 'pretty',
          })}
        >
          Give one or more CSS properties a shorthand, or remap a name your components already use.
          Here, <code style={inlineCodeStyle}>--padding-left</code> maps to{' '}
          <code style={inlineCodeStyle}>padding-inline-start</code> so spacing follows the text
          direction.
        </p>
      </header>
      <Panel
        style={{
          '--display': 'grid',
          '--grid-template-columns': '55% 45%',
          '--stack_grid-template-columns': '100%',
        }}
      >
        <Context.Provider value={state}>{children}</Context.Provider>{' '}
      </Panel>
    </section>
  )
}

function AliasEditor() {
  const { logical, setLogical } = useRequiredContext(Context)
  return (
    <div
      style={css({
        '--border-right': '0.0625rem solid var(--color_line)',
        '--background': 'var(--color_panel)',
        '--min-width': '0',
        '--stack_border': 'var(--border_none)',
      })}
      className="editor"
    >
      <div style={sourcePanelStyle} className="bar">
        <div
          style={css({
            '--display': 'flex',
            '--align-items': 'center',
            '--gap': 3,
            '--smallStudio_gap': 1.5,
            '--stack_gap': 1.75,
            '--narrow_font-size': 'var(--font-size_2xs)',
          })}
        >
          <span
            style={css({
              '--font': '600 var(--font-size_xl) monospace',
              '--color': 'var(--color_demoAngle)',
              '--smallPhone_display': 'none',
            })}
            className="braces"
            aria-hidden="true"
          >
            {'{}'}
          </span>
          tokenami.config.ts
        </div>
        <label
          style={css({
            '--cursor': 'pointer',
            '--gap': 3,
            '--font': '450 var(--font-size_md) var(--font_sans)',
            '--color': 'var(--color_dim)',
            '--display': 'flex',
            '--align-items': 'center',
            '--flex-wrap': 'wrap',
            '--justify-content': 'space-between',
            '--smallStudio_font-size': 'var(--font-size_xs)',
            '--smallStudio_gap': 1.5,
            '--smallPhone_font-size': 'var(--font-size_2xs)',
            '--narrow_font-size': 'var(--font-size_3xs)',
            '--narrow_gap': 1,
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
            id="logical"
            type="checkbox"
            checked={logical}
            onChange={(e) => setLogical(e.target.checked)}
          />
          Logical alias
        </label>
      </div>
      <pre
        style={css({
          '--padding': 'var(--space_demoAliasCodeInset)',
          '--margin': '0',
          '--background': 'var(--gradient_none)',
          '--border': 'var(--border_none)',
          '--border-radius': 'var(--radius_square)',
          '--color': 'var(--color_syntax)',
          '--font': 'clamp(0.8125rem,1.12vw,1rem)/1.55 var(--font_mono)',
          '--min-height': 'auto',
          '--white-space': 'pre-wrap',
          '--overflow-wrap': 'anywhere',
          '--line-height': '1.59',
          '--font-size': 'var(--font-size_demoStudio)',
          '--stack_padding': 'var(--space_demoAliasCodeInsetStack)',
          '--stack_min-height': 'auto',
          '--smallPhone_font-size': 'var(--font-size_demoMobileFluid)',
          '--tiny_min-height': 'calc(4lh + 2.3125rem)',
        })}
        id="aliasConfig"
        aria-label="Tokenami alias configuration"
      >
        <ConfigCode>
          <b
            style={css({
              '--color': 'var(--color_prop)',
              '--font-weight': 'var(--weight_regular)',
            })}
          >
            {'aliases'}
          </b>
          {': {\n'}
          {logical ? (
            <span
              style={css({
                '--display': 'inline-block',
                '--background': 'var(--color_soft)',
                '--box-shadow': '-0.1875rem 0 var(--color_coral)',
                '--padding-block': 0,
                '--padding-inline': 2.25,
                '--margin': '0 -0.5625rem',
                '--border-radius': 'var(--radius_demoChange)',
                '--smallPhone_padding-inline': 1.25,
                '--smallPhone_margin-inline': '-0.3125rem',
              })}
              id="aliasLine"
              className="changed"
            >
              {'    '}
              <u style={codeKeyStyle}>{"'padding-left'"}</u>
              {': ['}
              <em
                style={css({
                  '--font-style': 'normal',
                  '--color': 'var(--color_string)',
                  '--tiny_before_content': "'\\A  '",
                })}
              >
                {"'padding-inline-start'"}
              </em>
              {'],'}
            </span>
          ) : (
            <small style={css({ '--color': 'var(--color_muted)', '--font': 'inherit' })}>
              {'    // No aliases'}
            </small>
          )}
          {'\n  },'}
        </ConfigCode>
      </pre>
      <div
        style={css({
          '--border-top': 'var(--border_panel)',
          '--padding': 'var(--space_demoFileInset)',
          '--font-size': 'var(--font-size_base)',
          '--font-weight': 'var(--weight_medium)',
          '--display': 'flex',
          '--align-items': 'center',
          '--gap': 3,
          '--stack_padding': 'var(--space_demoFileInsetStack)',
        })}
        className="file"
      >
        <span
          style={css({
            '--font': '600 var(--font-size_xl) monospace',
            '--color': 'var(--color_demoAngle)',
          })}
          aria-hidden="true"
        >
          &lt;/&gt;
        </span>{' '}
        Lesson.tsx
      </div>
      <pre
        style={css({
          '--padding': 'var(--space_demoAliasCodeInset)',
          '--margin': '0',
          '--background': 'var(--gradient_none)',
          '--border': 'var(--border_none)',
          '--border-radius': 'var(--radius_square)',
          '--color': 'var(--color_syntax)',
          '--font': 'clamp(0.8125rem,1.12vw,1rem)/1.55 var(--font_mono)',
          '--min-height': 'auto',
          '--white-space': 'pre-wrap',
          '--overflow-wrap': 'anywhere',
          '--line-height': '1.59',
          '--font-size': 'var(--font-size_demoStudio)',
          '--stack_padding': 'var(--space_demoAliasCodeInsetStack)',
          '--stack_min-height': 'auto',
          '--smallPhone_font-size': 'var(--font-size_demoMobileFluid)',
        })}
        id="aliasUse"
        aria-label="Lesson component"
      >
        {'<'}
        <u style={codeKeyStyle}>{'div'}</u>{' '}
        <b
          style={css({
            '--color': 'var(--color_prop)',
            '--font-weight': 'var(--weight_regular)',
            '--tiny_before_content': "'\\A  '",
          })}
        >
          {'style'}
        </b>
        {'={'}
        <strong
          style={css({
            '--font-size': 'var(--font-size_2xl)',
            '--font-weight': 'var(--weight_subheading)',
            '--color': 'var(--color_function)',
            '--font': 'inherit',
          })}
        >
          {'css'}
        </strong>
        {'({ '}
        <u style={codeKeyStyle}>{"'--padding-left'"}</u>
        {': '}
        <i style={css({ '--font-style': 'normal', '--color': 'var(--color_keyword)' })}>{'6'}</i>
        {' })}>\n  <'}
        <u style={codeKeyStyle}>{'h3'}</u>
        {'>{title}</'}
        <u style={codeKeyStyle}>{'h3'}</u>
        {'>\n  <'}
        <u style={codeKeyStyle}>{'p'}</u>
        {'>{difficulty} · {folds}</'}
        <u style={codeKeyStyle}>{'p'}</u>
        {'>\n</'}
        <u style={codeKeyStyle}>{'div'}</u>
        {'>'}
      </pre>
    </div>
  )
}
function AliasPreview() {
  const { rtl, setRtl, logical } = useRequiredContext(Context)
  const flip = rtl && logical
  const padding = logical
    ? logicalCss({ '--padding-left': 6 })
    : css({ '--padding': 'var(--space_demoPhysical)' })
  return (
    <div
      style={css({
        '--display': 'flex',
        '--flex-direction': 'column',
        '--min-width': '0',
        '--stack_border-top': 'var(--border_panel)',
      })}
      className="live"
    >
      <div style={sourcePanelStyle} className="bar">
        <div
          style={css({
            '--display': 'flex',
            '--align-items': 'center',
            '--gap': 3,
            '--smallStudio_gap': 1.5,
            '--stack_gap': 1.75,
          })}
        >
          <i
            style={css({
              '--width': '0.5rem',
              '--height': '0.5rem',
              '--border-radius': 'var(--radius_round)',
              '--background': 'var(--color_mint)',
            })}
          ></i>
          Live preview
        </div>
        <div
          style={css({
            '--display': 'flex',
            '--align-items': 'center',
            '--gap': 0.25,
            '--padding-block': 0.75,
            '--padding-inline': 0.75,
            '--border': 'var(--border_panel)',
            '--border-radius': 'var(--radius_lg)',
            '--background': 'var(--color_night)',
            '--smallStudio_gap': 1.5,
            '--stack_gap': 1.75,
          })}
          className="names"
          role="group"
          aria-label="Lesson language"
        >
          <button
            style={css({
              '--background': 'var(--color_clear)',
              '--border': 'var(--border_none)',
              '--font-weight': 'var(--weight_medium)',
              '--font-size': 'var(--font-size_md)',
              '--position': 'static',
              '--display': 'inline-flex',
              '--align-items': 'center',
              '--justify-content': 'center',
              '--color': 'var(--color_dim)',
              '--text-decoration': 'none',
              '--gap': 2.25,
              '--font': '500 var(--font-size_sm) var(--font_sans)',
              '--padding-block': 1.5,
              '--padding-inline': 3.5,
              '--border-radius': 'var(--radius_xs)',
              '--min-width': '4.875rem',
              '--font-family': 'var(--font_demoRtl)',
              '--line-height': '1.25rem',
              '--pressed_background': 'var(--color_soft)',
              '--pressed_border-color': 'var(--color_edgeCoral)',
              '--pressed_color': 'var(--color_peach)',
              '--pressed_box-shadow': 'inset 0 0 0 0.0625rem var(--color_edgeCoral)',
              '--hover_background': 'var(--color_hover)',
              '--smallStudio_min-width': '3.75rem',
              '--smallStudio_padding-block': 1.25,
              '--smallStudio_padding-inline': 2.25,
              '--smallPhone_font-size': 'var(--font-size_xs)',
              '--tiny_padding-block': 1.25,
              '--tiny_padding-inline': 1.75,
            })}
            type="button"
            aria-pressed={rtl}
            onClick={() => setRtl(true)}
            id="arabic"
            lang="ar"
            dir="rtl"
            aria-label="Arabic"
          >
            العربية
          </button>
          <button
            style={css({
              '--background': 'var(--color_clear)',
              '--border': 'var(--border_none)',
              '--font-weight': 'var(--weight_medium)',
              '--font-size': 'var(--font-size_md)',
              '--position': 'static',
              '--display': 'inline-flex',
              '--align-items': 'center',
              '--justify-content': 'center',
              '--color': 'var(--color_dim)',
              '--text-decoration': 'none',
              '--gap': 2.25,
              '--font': '500 var(--font-size_sm) var(--font_sans)',
              '--padding-block': 1.5,
              '--padding-inline': 3.5,
              '--border-radius': 'var(--radius_xs)',
              '--min-width': '4.875rem',
              '--line-height': '1.25rem',
              '--pressed_background': 'var(--color_soft)',
              '--pressed_border-color': 'var(--color_edgeCoral)',
              '--pressed_color': 'var(--color_peach)',
              '--pressed_box-shadow': 'inset 0 0 0 0.0625rem var(--color_edgeCoral)',
              '--hover_background': 'var(--color_hover)',
              '--smallStudio_min-width': '3.75rem',
              '--smallStudio_padding-block': 1.25,
              '--smallStudio_padding-inline': 2.25,
              '--smallPhone_font-size': 'var(--font-size_xs)',
              '--tiny_padding-block': 1.25,
              '--tiny_padding-inline': 1.75,
            })}
            type="button"
            aria-pressed={!rtl}
            onClick={() => setRtl(false)}
            id="english"
          >
            English
          </button>
        </div>
      </div>
      <div
        className="canvas"
        style={css({
          '--padding-block': 11.5,
          '--smallPhone_padding-block': 7.5,
          '--display': 'flex',
          '--flex-direction': 'column',
          '--align-items': 'center',
          '--justify-content': 'center',
          '--flex': 1,
          '--gap': 6.5,
          '--padding': 'var(--space_demoCanvas)',
          '--stack_padding': 'var(--space_demoCanvasSmall)',
          '--background': 'var(--gradient_demoDots)',
        })}
      >
        <div
          id="lessonFrame"
          style={css({ '--width': 'min(100%,24.5rem)', '--container-type': 'inline-size' })}
        >
          <div
            dir={rtl ? 'rtl' : 'ltr'}
            lang={rtl ? 'ar' : 'en'}
            style={css({
              '--display': 'flex',
              '--align-items': 'center',
              '--justify-content': 'center',
              '--padding': 'var(--space_demoLesson)',
              '--border-radius': 'var(--radius_xl)',
              '--background': 'var(--color_tile)',
              '--color': 'var(--color_paper)',
              '--box-shadow': 'inset 0 0 0 0.0625rem #ffffff20,0 0.3125rem 0.625rem #060c161f',
              '--position': 'relative',
            })}
          >
            <img
              alt=""
              src="/variant-cat.svg"
              style={css({
                '--width': '26%',
                '--border-radius': 'var(--radius_round)',
                '--box-shadow': '0 0.1875rem 0.4375rem #672d411f',
              })}
            />
            <div
              style={css(
                {
                  '--position': 'relative',
                  '--display': 'grid',
                  '--gap': 0.75,
                  '--white-space': 'nowrap',
                  '--line-height': 1.4,
                  '--font-family': rtl ? 'var(--font_demoRtl)' : 'var(--font_sans)',
                },
                padding,
              )}
            >
              <h3
                style={css({
                  '--padding-block': 4.5,
                  '--padding-inline': 6.5,
                  '--align-items': 'center',
                  '--flex-wrap': 'wrap',
                  '--justify-content': 'space-between',
                  '--gap': 3,
                  '--stack_padding-block': 4.5,
                  '--stack_padding-inline': 4.5,
                  '--display': 'block',
                  '--padding': 0,
                  '--margin': '0',
                  '--font-size': 'var(--font-size_demoLesson)',
                  '--font-weight': 'var(--weight_demoLesson)',
                  '--letter-spacing': rtl ? 'var(--tracking_normal)' : 'var(--tracking_demoLesson)',
                })}
              >
                {rtl ? 'قط ورقي' : 'Paper cat'}
              </h3>
              <p
                style={css({
                  '--max-width': '52.8125rem',
                  '--text-wrap': 'pretty',
                  '--margin': '0',
                  '--font-size': 'var(--font-size_demoLessonMeta)',
                  '--letter-spacing': 'var(--tracking_normal)',
                  '--color': 'var(--color_dim)',
                })}
              >
                {rtl ? 'سهل · ١٢ طيّة' : 'Easy · 12 folds'}
              </p>
              <div
                aria-hidden="true"
                style={css({
                  '--position': 'absolute',
                  '--inset': flip ? '-0.375rem 0 -0.375rem auto' : '-0.375rem auto -0.375rem 0',
                  '--background': 'var(--gradient_demoSpacing)',
                  '--border-inline': '0.0625rem dashed var(--color_edgeCoral)',
                  '--width': '1.5rem',
                  '--pointer-events': 'none',
                })}
              />
            </div>
          </div>
        </div>
        <div
          style={css({
            '--display': 'flex',
            '--align-items': 'center',
            '--justify-content': 'center',
            '--gap': 3,
            '--font-size': 'var(--font-size_base)',
            '--color': 'var(--color_dim)',
            '--flex-wrap': 'wrap',
            '--smallPhone_font-size': 'var(--font-size_sm)',
            '--smallPhone_gap': 2.25,
          })}
          className="dirReadout"
          aria-live="polite"
        >
          <code
            style={css({
              '--font': '.92em var(--font_mono)',
              '--color': 'var(--color_peach)',
              '--white-space': 'nowrap',
            })}
            id="direction"
          >
            dir="{rtl ? 'rtl' : 'ltr'}"
          </code>
          <span aria-hidden="true">→</span>
          <span id="padResult">1.5rem on the {flip ? 'right' : 'left'}</span>
        </div>
      </div>
    </div>
  )
}
export { Aliases as Root, AliasEditor as Editor, AliasPreview as Preview }

const inlineCodeStyle = css({
  '--font': '.92em var(--font_mono)',
  '--color': 'var(--color_peach)',
  '--white-space': 'nowrap',
})

const sourcePanelStyle = css({
  '--height': '4.25rem',
  '--padding-inline': 'var(--space_demoFluidInset)',
  '--background': 'var(--color_panel)',
  '--justify-content': 'space-between',
  '--font-size': 'var(--font-size_lg)',
  '--font-weight': 'var(--weight_medium)',
  '--letter-spacing': 'var(--tracking_nav)',
  '--border-bottom': '0.0625rem solid var(--color_line)',
  '--display': 'flex',
  '--align-items': 'center',
  '--gap': 3,
  '--smallStudio_font-size': 'var(--font-size_md)',
  '--smallStudio_gap': 1.5,
  '--stack_height': '3.75rem',
  '--smallPhone_padding-inline': 3,
  '--smallPhone_font-size': 'var(--font-size_sm)',
  '--smallPhone_padding-block': 2.5,
  '--smallPhone_height': 'auto',
  '--smallPhone_min-height': '3.75rem',
  '--smallPhone_flex-wrap': 'wrap',
  '--tiny_font-size': 'var(--font-size_xs)',
})

const codeKeyStyle = css({ '--color': 'var(--color_peach)', '--text-decoration': 'none' })
