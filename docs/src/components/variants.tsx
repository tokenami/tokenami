'use client'
import { createContext } from 'react'
import { useRequiredContext } from './use-required-context'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { css } from '@/css'
import { panel } from '@/css'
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
      <header>
        <div>
          <h2 id="composeTitle">Build variants into your components</h2>
          <p>
            Give one button multiple sizes and colours. Tokenami’s <code>css.compose</code> lets you
            define variants alongside your base styles using the same theme tokens.
          </p>
        </div>
      </header>
      <article style={panel}>
        <Context.Provider value={state}>{children}</Context.Provider>{' '}
      </article>
    </section>
  )
}

export function Preview() {
  const { size, setSize, tone, setTone } = useRequiredContext(Context)
  return (
    <div className="sample">
      <div className="cap">
        <span>Live preview</span>
        <div className="choices">
          <div role="group" aria-label="Size" data-prop="size">
            Size
            <button value="sm" aria-pressed={size === 'sm'} onClick={() => setSize('sm')}>
              Small
            </button>
            <button value="lg" aria-pressed={size === 'lg'} onClick={() => setSize('lg')}>
              Large
            </button>
          </div>
          <div role="group" aria-label="Tone" data-prop="tone">
            Tone
            <button value="coral" aria-pressed={tone === 'coral'} onClick={() => setTone('coral')}>
              Coral
            </button>
            <button value="mint" aria-pressed={tone === 'mint'} onClick={() => setTone('mint')}>
              Mint
            </button>
          </div>
        </div>
      </div>
      <div className="canvas">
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
    <div className="recipe">
      <div className="cap">
        <span>
          <svg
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
      <div className="snippet">
        <pre id="buttonCode" inert={!expanded}>
          {rows.map(({ key, parts }, index) => (
            <span key={index} className={key === size || key === tone ? 'active' : ''}>
              {parts}
            </span>
          ))}
        </pre>
        <div className="disclosure">
          <button
            id="toggleButtonCode"
            type="button"
            aria-controls="buttonCode"
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
            ref={toggle}
          >
            <span>{expanded ? 'Hide code' : 'Show code'}</span>
            <svg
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
