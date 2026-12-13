'use client'
import type { TokenValue } from '@tokenami/css'
import { createContext, use } from 'react'
import { useRef, useEffect, useState } from 'react'
import { css } from '@/css'

const Context = createContext(false)
export function Root({ children }: React.PropsWithChildren) {
  const [after, setAfter] = useState(false)
  const section = useRef<HTMLElement>(null)
  const stop = useRef<() => void>(() => {})
  const cancel = () => stop.current()
  function choose(next: boolean) {
    cancel()
    setAfter(next)
  }
  useEffect(() => {
    if (
      !section.current ||
      matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !('IntersectionObserver' in window)
    )
      return
    let timer: number | undefined
    const observer = new IntersectionObserver(
      ([entry]) => {
        window.clearTimeout(timer)
        if (entry.intersectionRatio >= 0.55) timer = window.setTimeout(() => choose(true), 3400)
      },
      { threshold: 0.55 },
    )
    observer.observe(section.current)
    stop.current = () => {
      window.clearTimeout(timer)
      observer.disconnect()
    }
    return stop.current
  }, [])
  return (
    <section
      id="compare"
      ref={section}
      onPointerDown={cancel}
      onFocus={cancel}
      className={after ? 'after' : ''}
      style={css({
        '--max-width': '78rem',
        '--width': '86.66%',
        '--phone_width': '92%',
        '--margin': 'auto',
        '--border-top': 'var(--border_panel)',
        '--padding': 'var(--space_section)',
        '--font': '1rem var(--font_sans)',
        '--color': 'var(--color_paper)',
      })}
      aria-label="From classes to properties"
    >
      <header
        style={css({
          '--display': 'flex',
          '--align-items': 'center',
          '--justify-content': 'space-between',
          '--gap': 6,
          '--flex-wrap': 'wrap',
          '--margin-bottom': '2.625rem',
        })}
      >
        <div>
          <h2
            style={css({
              '--margin': '0',
              '--font-size': 'var(--font-size_title)',
              '--font-weight': 'var(--weight_title)',
              '--letter-spacing': 'var(--tracking_title)',
              '--line-height': '1.14',
            })}
          >
            From classes to properties
          </h2>
          <p
            style={css({
              '--font-size': 'var(--font-size_description)',
              '--color': 'var(--color_dim)',
              '--margin': '0.9375rem 0 0',
              '--letter-spacing': 'var(--tracking_copy)',
            })}
          >
            Pass a hover color through props. Watch what changes in the code.
          </p>
        </div>
        <div
          style={css({
            '--display': 'flex',
            '--align-items': 'center',
            '--background': 'var(--mix-bg_shade)',
            '--mix-bg-color': 'var(--color_night)',
            '--mix-bg-percent': 14,
            '--border': 'var(--border_panel)',
            '--border-radius': 'var(--radius_xl)',
            '--padding-block': 1.5,
            '--padding-inline': 1.5,
            '--color': 'var(--color_muted)',
          })}
          className="modes"
          role="group"
          aria-label="Styling approach"
        >
          <button
            style={modeButtonStyle}
            id="before"
            aria-pressed={!after}
            onClick={() => choose(false)}
          >
            Classes
          </button>
          <span
            style={css({ '--font-size': 'var(--font-size_4xl)', '--margin': '0 0.375rem' })}
            aria-hidden="true"
          >
            →
          </span>
          <button
            style={modeButtonStyle}
            id="after"
            aria-pressed={after}
            onClick={() => choose(true)}
          >
            <svg
              style={css({ '--width': '0.875rem', '--height': '1.625rem' })}
              viewBox="69 36 68 135"
              aria-hidden="true"
            >
              <path
                fill={'var(--color_peach)' satisfies TokenValue<'color'>}
                d="M102.75 70h33.4v33.4h-33.4Z"
              />
              <path
                fill={'var(--color_coral)' satisfies TokenValue<'color'>}
                d="M69.35 36.6h33.4v66.8L69.35 70ZM69.35 103.4h33.4a33.4 33.4 0 0 0 33.4 33.4v33.4a66.8 66.8 0 0 1-66.8-66.8Z"
              />
            </svg>
            Tokenami
          </button>
        </div>
      </header>
      <div
        style={css({
          '--display': 'grid',
          '--grid-template-columns': 'repeat(2,minmax(0,1fr))',
          '--background': 'var(--color_panel)',
          '--border': 'var(--border_panel)',
          '--border-radius': 'var(--radius_panel)',
          '--overflow': 'hidden',
          '--stackSources_grid-template-columns': '100%',
        })}
        className="sources"
      >
        <Context.Provider value={after}>{children}</Context.Provider>{' '}
      </div>
    </section>
  )
}

export function Intro() {
  const after = use(Context)
  return (
    <article>
      <h3 style={fileHeadingStyle}>
        Intro.jsx
        <small
          style={css(
            {
              '--margin-left': 'auto',
              '--color': 'var(--color_prop)',
              '--font-size': 'var(--font-size_md)',
            },
            after && { '--color': 'var(--color_peach)' },
          )}
        >
          {after ? 'Tokenami' : 'Classes'}
        </small>
      </h3>
      <pre style={sourceBlockStyle} hidden={after}>
        <span style={codeLineStyle} className="ln">
          <u style={keywordStyle}>{'import'}</u>
          {' { '}
          <b style={functionNameStyle}>{'DocsLink'}</b>
          {' } '}
          <u style={keywordStyle}>{'from'}</u> <i style={stringLiteralStyle}>{"'./DocsLink'"}</i>
        </span>
        <span style={codeLineStyle} className="ln"></span>
        <span style={codeLineStyle} className="ln">
          <u style={keywordStyle}>{'function'}</u> <b style={functionNameStyle}>{'Intro'}</b>
          {'({ '}
          <em style={propertyNameStyle}>{'accent'}</em>
          {' }) {'}
        </span>
        <span style={codeLineStyle} className="ln">
          {'  '}
          <u style={keywordStyle}>{'return'}</u>
          {' ('}
        </span>
        <span style={codeLineStyle} className="ln">
          {'    <'}
          <b style={functionNameStyle}>{'DocsLink'}</b>
        </span>
        <span style={codeLineStyle} className="ln">
          {'      '}
          <em style={propertyNameStyle}>{'href'}</em>
          {'='}
          <i style={stringLiteralStyle}>{'"/docs"'}</i>
        </span>
        <span style={after ? tokenamiLineStyle : classesLineStyle} className="ln hi">
          {'      '}
          <em style={propertyNameStyle}>{'className'}</em>
          {'='}
          <i style={stringLiteralStyle}>{'"hover:text-(color:--accent)"'}</i>
        </span>
        <span style={after ? tokenamiLineStyle : classesLineStyle} className="ln hi">
          {'      '}
          <em style={propertyNameStyle}>{'style'}</em>
          {'={{ '}
          <i style={stringLiteralStyle}>{"'--accent'"}</i>
          {': '}
          <em style={propertyNameStyle}>{'accent'}</em>
          {' }}'}
        </span>
        <span style={codeLineStyle} className="ln">
          {'    />'}
        </span>
        <span style={codeLineStyle} className="ln">
          {'  )'}
        </span>
        <span style={codeLineStyle} className="ln">
          {'}'}
        </span>
      </pre>
      <pre style={sourceBlockStyle} hidden={!after}>
        <span style={codeLineStyle} className="ln">
          <u style={keywordStyle}>{'import'}</u>
          {' { '}
          <b style={functionNameStyle}>{'DocsLink'}</b>
          {' } '}
          <u style={keywordStyle}>{'from'}</u> <i style={stringLiteralStyle}>{"'./DocsLink'"}</i>
        </span>
        <span style={codeLineStyle} className="ln"></span>
        <span style={codeLineStyle} className="ln">
          <u style={keywordStyle}>{'function'}</u> <b style={functionNameStyle}>{'Intro'}</b>
          {'({ '}
          <em style={propertyNameStyle}>{'accent'}</em>
          {' }) {'}
        </span>
        <span style={codeLineStyle} className="ln">
          {'  '}
          <u style={keywordStyle}>{'return'}</u>
          {' ('}
        </span>
        <span style={codeLineStyle} className="ln">
          {'    <'}
          <b style={functionNameStyle}>{'DocsLink'}</b>
        </span>
        <span style={codeLineStyle} className="ln">
          {'      '}
          <em style={propertyNameStyle}>{'href'}</em>
          {'='}
          <i style={stringLiteralStyle}>{'"/docs"'}</i>
        </span>
        <span style={after ? tokenamiLineStyle : classesLineStyle} className="ln hi">
          {'      '}
          <em style={propertyNameStyle}>{'style'}</em>
          {'={{ '}
          <i style={stringLiteralStyle}>{"'--hover_color'"}</i>
          {': '}
          <em style={propertyNameStyle}>{'accent'}</em>
          {' }}'}
        </span>
        <span style={codeLineStyle} className="ln">
          {'    />'}
        </span>
        <span style={codeLineStyle} className="ln">
          {'  )'}
        </span>
        <span style={codeLineStyle} className="ln">
          {'}'}
        </span>
      </pre>
    </article>
  )
}
export function DocsLink() {
  const after = use(Context)
  return (
    <article
      style={css({
        '--border-left': '0.0625rem solid var(--color_line)',
        '--stackSources_border-left': '0',
        '--stackSources_border-top': 'var(--border_panel)',
      })}
    >
      <h3 style={fileHeadingStyle}>
        DocsLink.jsx
        <small
          style={css(
            {
              '--margin-left': 'auto',
              '--color': 'var(--color_prop)',
              '--font-size': 'var(--font-size_md)',
            },
            after && { '--color': 'var(--color_peach)' },
          )}
        >
          {after ? 'Tokenami' : 'Classes'}
        </small>
      </h3>
      <pre style={sourceBlockStyle} hidden={after}>
        <span style={after ? tokenamiLineStyle : classesLineStyle} className="ln hi">
          <u style={keywordStyle}>{'import'}</u>
          {' { '}
          <b style={functionNameStyle}>{'clsx'}</b>
          {' } '}
          <u style={keywordStyle}>{'from'}</u> <i style={stringLiteralStyle}>{"'clsx'"}</i>
        </span>
        <span style={codeLineStyle} className="ln"></span>
        <span style={codeLineStyle} className="ln">
          <u style={keywordStyle}>{'export'}</u> <u style={keywordStyle}>{'function'}</u>{' '}
          <b style={functionNameStyle}>{'DocsLink'}</b>
          {'({ '}
          <em style={propertyNameStyle}>{'href'}</em>
          {', '}
          <em style={propertyNameStyle}>{'className'}</em>
          {', '}
          <em style={propertyNameStyle}>{'style'}</em>
          {' }) {'}
        </span>
        <span style={codeLineStyle} className="ln">
          {'  '}
          <u style={keywordStyle}>{'return'}</u>
          {' ('}
        </span>
        <span style={codeLineStyle} className="ln">
          {'    <a'}
        </span>
        <span style={codeLineStyle} className="ln">
          {'      '}
          <em style={propertyNameStyle}>{'href'}</em>
          {'={'}
          <em style={propertyNameStyle}>{'href'}</em>
          {'}'}
        </span>
        <span style={after ? tokenamiLineStyle : classesLineStyle} className="ln hi">
          {'      '}
          <em style={propertyNameStyle}>{'className'}</em>
          {'={'}
          <b style={functionNameStyle}>{'clsx'}</b>
          {'('}
          <i style={stringLiteralStyle}>{"'inline-flex'"}</i>
          {', '}
          <em style={propertyNameStyle}>{'className'}</em>
          {')}'}
        </span>
        <span style={after ? tokenamiLineStyle : classesLineStyle} className="ln hi">
          {'      '}
          <em style={propertyNameStyle}>{'style'}</em>
          {'={'}
          <em style={propertyNameStyle}>{'style'}</em>
          {'}'}
        </span>
        <span style={codeLineStyle} className="ln">
          {'    >'}
        </span>
        <span style={codeLineStyle} className="ln">
          {'      Read the docs'}
        </span>
        <span style={codeLineStyle} className="ln">
          {'    </a>'}
        </span>
        <span style={codeLineStyle} className="ln">
          {'  )'}
        </span>
        <span style={codeLineStyle} className="ln">
          {'}'}
        </span>
      </pre>
      <pre style={sourceBlockStyle} hidden={!after}>
        <span style={after ? tokenamiLineStyle : classesLineStyle} className="ln hi">
          <u style={keywordStyle}>{'import'}</u>
          {' { '}
          <b style={functionNameStyle}>{'css'}</b>
          {' } '}
          <u style={keywordStyle}>{'from'}</u> <i style={stringLiteralStyle}>{"'@tokenami/css'"}</i>
        </span>
        <span style={codeLineStyle} className="ln"></span>
        <span style={codeLineStyle} className="ln">
          <u style={keywordStyle}>{'export'}</u> <u style={keywordStyle}>{'function'}</u>{' '}
          <b style={functionNameStyle}>{'DocsLink'}</b>
          {'({ '}
          <em style={propertyNameStyle}>{'href'}</em>
          {', '}
          <em style={propertyNameStyle}>{'style'}</em>
          {' }) {'}
        </span>
        <span style={codeLineStyle} className="ln">
          {'  '}
          <u style={keywordStyle}>{'return'}</u>
          {' ('}
        </span>
        <span style={codeLineStyle} className="ln">
          {'    <a'}
        </span>
        <span style={codeLineStyle} className="ln">
          {'      '}
          <em style={propertyNameStyle}>{'href'}</em>
          {'={'}
          <em style={propertyNameStyle}>{'href'}</em>
          {'}'}
        </span>
        <span style={after ? tokenamiLineStyle : classesLineStyle} className="ln hi">
          {'      '}
          <em style={propertyNameStyle}>{'style'}</em>
          {'={'}
          <b style={functionNameStyle}>{'css'}</b>
          {'({ '}
          <i style={stringLiteralStyle}>{"'--display'"}</i>
          {': '}
          <i style={stringLiteralStyle}>{"'inline-flex'"}</i>
          {' }, '}
          <em style={propertyNameStyle}>{'style'}</em>
          {')}'}
        </span>
        <span style={codeLineStyle} className="ln">
          {'    >'}
        </span>
        <span style={codeLineStyle} className="ln">
          {'      Read the docs'}
        </span>
        <span style={codeLineStyle} className="ln">
          {'    </a>'}
        </span>
        <span style={codeLineStyle} className="ln">
          {'  )'}
        </span>
        <span style={codeLineStyle} className="ln">
          {'}'}
        </span>
      </pre>
    </article>
  )
}

const modeButtonStyle = css({
  '--display': 'flex',
  '--align-items': 'center',
  '--justify-content': 'center',
  '--gap': 2.5,
  '--color': 'var(--color_paper)',
  '--position': 'static',
  '--font': '520 var(--font-size_lg) var(--font_sans)',
  '--width': 'clamp(7.5rem,11.6vw,10.4375rem)',
  '--height': '3.25rem',
  '--pressed_background': 'var(--mix-bg_tint)',
  '--mix-bg-color': 'var(--color_night)',
  '--mix-bg-percent': 13,
  '--pressed_box-shadow': 'inset 0 0 0 0.0625rem #474d59',
  '--phone_width': '33vw',
  '--phone_height': '2.625rem',
  '--phone_font-size': 'var(--font-size_md)',
})

const fileHeadingStyle = css({
  '--display': 'flex',
  '--align-items': 'center',
  '--margin': '0',
  '--padding-block': 5,
  '--padding-inline': 6.5,
  '--border-bottom': '0.0625rem solid var(--color_line)',
  '--font': '480 var(--font-size_lg) var(--font_sans)',
  '--gap': 3.5,
  '--before_content': "'</>'",
  '--before_font': '600 var(--font-size_xl) monospace',
  '--before_color': 'var(--color_demoAngle)',
  '--phone_padding-block': 4,
  '--phone_padding-inline': 4,
})

const sourceBlockStyle = css({
  '--min-height': '13lh',
  '--margin': '0',
  '--padding': 'var(--space_demoComparisonCodeInset)',
  '--counter-reset': 'ln',
  '--color': 'var(--color_syntax)',
  '--font': 'min(1.065vw,0.9625rem)/1.92 var(--font_mono)',
  '--white-space': 'pre-wrap',
  '--overflow-wrap': 'anywhere',
  '--motion_animation': 'revealCode .24s ease-out',
  '--stackSources_font-size': 'var(--font-size_demoSmallCode)',
  '--phone_padding-block': 4,
  '--phone_font-size': 'var(--font-size_demoCompactCode)',
})

const codeLine = {
  '--display': 'block',
  '--position': 'relative',
  '--padding-left': 'var(--space_demoIndent)',
  '--min-height': '1lh',
  '--counter-increment': 'ln',
  '--before_content': 'counter(ln)',
  '--before_white-space': 'nowrap',
  '--before_position': 'absolute',
  '--before_right': '103%',
  '--before_color': 'var(--color_demoLineNumber)',
  '--before_font-size': 'var(--font-size_demoLineNumber)',
  '--before_line-height': '2.23',
} as const

const codeLineStyle = css(codeLine)
const classesLineStyle = css(codeLine, {
  '--background': 'var(--color_demoHighlight)',
  '--box-shadow': 'inset 0.1875rem 0 var(--color_prop)',
})
const tokenamiLineStyle = css(codeLine, {
  '--background': 'var(--color_soft)',
  '--box-shadow': 'inset 0.1875rem 0 var(--color_peach)',
})

const keywordStyle = css({ '--text-decoration': 'none', '--color': 'var(--color_keyword)' })

const functionNameStyle = css({
  '--font-weight': 'var(--weight_regular)',
  '--color': 'var(--color_function)',
})

const stringLiteralStyle = css({ '--font-style': 'normal', '--color': 'var(--color_string)' })

const propertyNameStyle = css({ '--font-style': 'normal', '--color': 'var(--color_prop)' })
