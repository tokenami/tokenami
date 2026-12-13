'use client'
import { createContext, use } from 'react'
import { useState } from 'react'
import { css, createCss } from '@tokenami/css'
import { split } from '@/css'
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
    <section id="aliases" className="studio" aria-labelledby="aliasTitle">
      <header>
        <h2 id="aliasTitle">Define your own property aliases</h2>
        <p>
          Give one or more CSS properties a shorthand, or remap a name your components already use.
          Here, <code>--padding-left</code> maps to <code>padding-inline-start</code> so spacing
          follows the text direction.
        </p>
      </header>
      <article style={split}>
        <Context.Provider value={state}>{children}</Context.Provider>{' '}
      </article>
    </section>
  )
}

function AliasEditor() {
  const { logical, setLogical } = use(Context)!
  return (
    <div className="editor">
      <div className="bar">
        <div>
          <span className="braces" aria-hidden="true">
            {'{}'}
          </span>
          tokenami.config.ts
        </div>
        <label>
          <input
            id="logical"
            type="checkbox"
            checked={logical}
            onChange={(e) => setLogical(e.target.checked)}
          />
          Logical alias
        </label>
      </div>
      <pre id="aliasConfig" aria-label="Tokenami alias configuration">
        <b>{'aliases'}</b>
        {': {\n'}
        {logical ? (
          <span id="aliasLine" className="changed">
            {'  '}
            <u>{"'padding-left'"}</u>
            {': ['}
            <em>{"'padding-inline-start'"}</em>
            {'],'}
          </span>
        ) : (
          <small>{'  // No aliases'}</small>
        )}
        {'\n},'}
      </pre>
      <div className="file">
        <span aria-hidden="true">&lt;/&gt;</span> Lesson.tsx
      </div>
      <pre id="aliasUse" aria-label="Lesson component">
        {'<'}
        <u>{'div'}</u> <b>{'style'}</b>
        {'={'}
        <strong>{'css'}</strong>
        {'({ '}
        <u>{"'--padding-left'"}</u>
        {': '}
        <i>{'6'}</i>
        {' })}>\n  <'}
        <u>{'h3'}</u>
        {'>{title}</'}
        <u>{'h3'}</u>
        {'>\n  <'}
        <u>{'p'}</u>
        {'>{difficulty} · {folds}</'}
        <u>{'p'}</u>
        {'>\n</'}
        <u>{'div'}</u>
        {'>'}
      </pre>
    </div>
  )
}
function AliasPreview() {
  const { rtl, setRtl, logical } = use(Context)!
  const flip = rtl && logical
  const padding = logical ? logicalCss({ '--padding-left': 6 }) : css({ '--padding': '0 0 0 24px' })
  return (
    <div className="live">
      <div className="bar">
        <div>
          <i></i>Live preview
        </div>
        <div className="names" role="group" aria-label="Lesson language">
          <button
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
          <button type="button" aria-pressed={!rtl} onClick={() => setRtl(false)} id="english">
            English
          </button>
        </div>
      </div>
      <div
        className="canvas"
        style={css({
          '--display': 'flex',
          '--flex-direction': 'column',
          '--align-items': 'center',
          '--justify-content': 'center',
          '--flex': 1,
          '--gap': '26px',
          '--padding': '46px 7%',
          '--stack_padding': '30px 5%',
          '--background': 'var(--gradient_dots)',
        })}
      >
        <div
          id="lessonFrame"
          style={css({ '--width': 'min(100%,392px)', '--container-type': 'inline-size' })}
        >
          <div
            dir={rtl ? 'rtl' : 'ltr'}
            lang={rtl ? 'ar' : 'en'}
            style={css({
              '--display': 'flex',
              '--align-items': 'center',
              '--justify-content': 'center',
              '--padding': 'clamp(18px,7cqw,32px) 0',
              '--border-radius': '13px',
              '--background': 'var(--color_tile)',
              '--color': 'var(--color_paper)',
              '--box-shadow': 'inset 0 0 0 1px #ffffff20,0 5px 10px #060c161f',
              '--position': 'relative',
            })}
          >
            <img
              alt=""
              src="/variant-cat.svg"
              style={css({
                '--width': '26%',
                '--border-radius': '50%',
                '--box-shadow': '0 3px 7px #672d411f',
              })}
            />
            <div
              style={css(
                {
                  '--position': 'relative',
                  '--display': 'grid',
                  '--gap': '3px',
                  '--white-space': 'nowrap',
                  '--line-height': 1.4,
                  '--font-family': rtl ? 'Tahoma,Arial,sans-serif' : 'var(--font_sans)',
                },
                padding,
              )}
            >
              <h3
                style={css({
                  '--display': 'block',
                  '--padding': '0px',
                  '--margin': '0',
                  '--font-size': 'clamp(19px,7.4cqw,30px)',
                  '--font-weight': 620,
                  '--letter-spacing': rtl ? 'normal' : '-.04em',
                })}
              >
                {rtl ? 'قط ورقي' : 'Paper cat'}
              </h3>
              <p
                style={css({
                  '--margin': '0',
                  '--font-size': 'clamp(13px,4.5cqw,17px)',
                  '--letter-spacing': 'normal',
                  '--color': 'var(--color_dim)',
                })}
              >
                {rtl ? 'سهل · ١٢ طيّة' : 'Easy · 12 folds'}
              </p>
              <div
                aria-hidden="true"
                style={css({
                  '--position': 'absolute',
                  '--inset': flip ? '-6px 0 -6px auto' : '-6px auto -6px 0',
                  '--background':
                    'repeating-linear-gradient(-45deg,var(--color_soft) 0 3px,transparent 3px 6px)',
                  '--border-inline': '1px dashed var(--color_edgeCoral)',
                  '--width': '24px',
                  '--pointer-events': 'none',
                })}
              />
            </div>
          </div>
        </div>
        <div className="dirReadout" aria-live="polite">
          <code id="direction">dir="{rtl ? 'rtl' : 'ltr'}"</code>
          <span aria-hidden="true">→</span>
          <span id="padResult">24px on the {flip ? 'right' : 'left'}</span>
        </div>
      </div>
    </div>
  )
}
export { Aliases as Root, AliasEditor as Editor, AliasPreview as Preview }
