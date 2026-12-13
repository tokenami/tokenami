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
        '--border-top': 'var(--border_header)',
        '--padding': 'var(--space_section)',
        '--font': '1rem var(--font_sans)',
        '--color': 'var(--color_paper)',
      })}
      aria-label="From classes to properties"
    >
      <header>
        <div>
          <h2>From classes to properties</h2>
          <p>Pass a hover color through props. Watch what changes in the code.</p>
        </div>
        <div className="modes" role="group" aria-label="Styling approach">
          <button id="before" aria-pressed={!after} onClick={() => choose(false)}>
            Classes
          </button>
          <span aria-hidden="true">→</span>
          <button id="after" aria-pressed={after} onClick={() => choose(true)}>
            <svg viewBox="69 36 68 135" aria-hidden="true">
              <path
                fill={'var(--color_lightCoral)' satisfies TokenValue<'color'>}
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
      <div className="sources">
        <Context.Provider value={after}>{children}</Context.Provider>{' '}
      </div>
    </section>
  )
}

export function Intro() {
  const after = use(Context)
  return (
    <article>
      <h3>
        Intro.jsx<small>{after ? 'Tokenami' : 'Classes'}</small>
      </h3>
      <pre hidden={after}>
        <span className="ln">
          <u>{'import'}</u>
          {' { '}
          <b>{'DocsLink'}</b>
          {' } '}
          <u>{'from'}</u> <i>{"'./DocsLink'"}</i>
        </span>
        <span className="ln"></span>
        <span className="ln">
          <u>{'function'}</u> <b>{'Intro'}</b>
          {'({ '}
          <em>{'accent'}</em>
          {' }) {'}
        </span>
        <span className="ln">
          {'  '}
          <u>{'return'}</u>
          {' ('}
        </span>
        <span className="ln">
          {'    <'}
          <b>{'DocsLink'}</b>
        </span>
        <span className="ln">
          {'      '}
          <em>{'href'}</em>
          {'='}
          <i>{'"/docs"'}</i>
        </span>
        <span className="ln hi">
          {'      '}
          <em>{'className'}</em>
          {'='}
          <i>{'"hover:text-(color:--accent)"'}</i>
        </span>
        <span className="ln hi">
          {'      '}
          <em>{'style'}</em>
          {'={{ '}
          <i>{"'--accent'"}</i>
          {': '}
          <em>{'accent'}</em>
          {' }}'}
        </span>
        <span className="ln">{'    />'}</span>
        <span className="ln">{'  )'}</span>
        <span className="ln">{'}'}</span>
      </pre>
      <pre hidden={!after}>
        <span className="ln">
          <u>{'import'}</u>
          {' { '}
          <b>{'DocsLink'}</b>
          {' } '}
          <u>{'from'}</u> <i>{"'./DocsLink'"}</i>
        </span>
        <span className="ln"></span>
        <span className="ln">
          <u>{'function'}</u> <b>{'Intro'}</b>
          {'({ '}
          <em>{'accent'}</em>
          {' }) {'}
        </span>
        <span className="ln">
          {'  '}
          <u>{'return'}</u>
          {' ('}
        </span>
        <span className="ln">
          {'    <'}
          <b>{'DocsLink'}</b>
        </span>
        <span className="ln">
          {'      '}
          <em>{'href'}</em>
          {'='}
          <i>{'"/docs"'}</i>
        </span>
        <span className="ln hi">
          {'      '}
          <em>{'style'}</em>
          {'={{ '}
          <i>{"'--hover_color'"}</i>
          {': '}
          <em>{'accent'}</em>
          {' }}'}
        </span>
        <span className="ln">{'    />'}</span>
        <span className="ln">{'  )'}</span>
        <span className="ln">{'}'}</span>
      </pre>
    </article>
  )
}
export function DocsLink() {
  const after = use(Context)
  return (
    <article>
      <h3>
        DocsLink.jsx<small>{after ? 'Tokenami' : 'Classes'}</small>
      </h3>
      <pre hidden={after}>
        <span className="ln hi">
          <u>{'import'}</u>
          {' { '}
          <b>{'clsx'}</b>
          {' } '}
          <u>{'from'}</u> <i>{"'clsx'"}</i>
        </span>
        <span className="ln"></span>
        <span className="ln">
          <u>{'export'}</u> <u>{'function'}</u> <b>{'DocsLink'}</b>
          {'({ '}
          <em>{'href'}</em>
          {', '}
          <em>{'className'}</em>
          {', '}
          <em>{'style'}</em>
          {' }) {'}
        </span>
        <span className="ln">
          {'  '}
          <u>{'return'}</u>
          {' ('}
        </span>
        <span className="ln">{'    <a'}</span>
        <span className="ln">
          {'      '}
          <em>{'href'}</em>
          {'={'}
          <em>{'href'}</em>
          {'}'}
        </span>
        <span className="ln hi">
          {'      '}
          <em>{'className'}</em>
          {'={'}
          <b>{'clsx'}</b>
          {'('}
          <i>{"'inline-flex'"}</i>
          {', '}
          <em>{'className'}</em>
          {')}'}
        </span>
        <span className="ln hi">
          {'      '}
          <em>{'style'}</em>
          {'={'}
          <em>{'style'}</em>
          {'}'}
        </span>
        <span className="ln">{'    >'}</span>
        <span className="ln">{'      Read the docs'}</span>
        <span className="ln">{'    </a>'}</span>
        <span className="ln">{'  )'}</span>
        <span className="ln">{'}'}</span>
      </pre>
      <pre hidden={!after}>
        <span className="ln hi">
          <u>{'import'}</u>
          {' { '}
          <b>{'css'}</b>
          {' } '}
          <u>{'from'}</u> <i>{"'@tokenami/css'"}</i>
        </span>
        <span className="ln"></span>
        <span className="ln">
          <u>{'export'}</u> <u>{'function'}</u> <b>{'DocsLink'}</b>
          {'({ '}
          <em>{'href'}</em>
          {', '}
          <em>{'style'}</em>
          {' }) {'}
        </span>
        <span className="ln">
          {'  '}
          <u>{'return'}</u>
          {' ('}
        </span>
        <span className="ln">{'    <a'}</span>
        <span className="ln">
          {'      '}
          <em>{'href'}</em>
          {'={'}
          <em>{'href'}</em>
          {'}'}
        </span>
        <span className="ln hi">
          {'      '}
          <em>{'style'}</em>
          {'={'}
          <b>{'css'}</b>
          {'({ '}
          <i>{"'--display'"}</i>
          {': '}
          <i>{"'inline-flex'"}</i>
          {' }, '}
          <em>{'style'}</em>
          {')}'}
        </span>
        <span className="ln">{'    >'}</span>
        <span className="ln">{'      Read the docs'}</span>
        <span className="ln">{'    </a>'}</span>
        <span className="ln">{'  )'}</span>
        <span className="ln">{'}'}</span>
      </pre>
    </article>
  )
}
