'use client'
import { createContext } from 'react'
import { useRequiredContext } from './use-required-context'
import { useState } from 'react'
import { css } from '@/css'
import { panel, section } from '@/css'

const folds = [
  { name: 'Fox', accent: 'var(--color_tag)' },
  { name: 'Boat', accent: 'var(--color_boat)' },
  { name: 'Crane', accent: 'var(--color_crane)' },
] as const
const Context = createContext<[boolean, React.Dispatch<React.SetStateAction<boolean>>] | null>(null)
export function Root({ children }: React.PropsWithChildren) {
  const state = useState(true)
  return (
    <section style={section} id="keyboard" aria-labelledby="keyboardTitle">
      <header>
        <h2 id="keyboardTitle">Group selectors under one name</h2>
        <p>
          Define a group once and reuse it across components. For example, pair <code>:hover</code>{' '}
          with <code>:focus-visible</code> so every <code>--hover_*</code> utility also styles
          keyboard focus.
        </p>
      </header>
      <article
        className="keyLab"
        style={css(
          {
            '--display': 'grid',
            '--grid-template-columns': '45% 55%',
            '--stack_grid-template-columns': '100%',
            '--margin-top': 9,
          },
          panel,
        )}
      >
        <Context.Provider value={state}>{children}</Context.Provider>{' '}
      </article>
    </section>
  )
}

export function Editor() {
  const [group, setGroup] = useRequiredContext(Context)
  return (
    <div className="keyEditor">
      <div className="keyBar">
        <div>
          <svg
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
        <label>
          <input
            type="checkbox"
            id="includeFocus"
            checked={group}
            onChange={(e) => setGroup(e.target.checked)}
          />
          Include focus
        </label>
      </div>
      <div className="keyBody">
        <pre>
          <span>{'selectors'}</span>
          {': {\n  hover: '}
          <em>
            {"'&:hover"}
            <mark id="focusEdit" hidden={!group}>
              {', &:focus-visible'}
            </mark>
            {"'"}
          </em>
          {',\n}'}
        </pre>
        <div className="usageLabel">DownloadLink.tsx</div>
        <pre>
          <span>{'css'}</span>
          {'({\n  '}
          <em>{"'--hover_background'"}</em>
          {': accent,\n  '}
          <em>{"'--hover_color'"}</em>
          {": 'var(--color_downloadInk)',\n})"}
        </pre>
      </div>
    </div>
  )
}
export function Preview() {
  const [group] = useRequiredContext(Context)
  const [hovered, setHovered] = useState<string | null>(null)
  const [focused, setFocused] = useState<string | null>(null)
  const active = Boolean(hovered || (group && focused))
  return (
    <div className="keyPreview">
      <div className="keyBar">
        <div>
          <i></i>Live preview
        </div>
      </div>
      <div className="keySurface">
        <nav
          id="origamiLinks"
          aria-label="Download origami SVGs"
          style={css({
            '--display': 'grid',
            '--grid-template-columns': 'repeat(3,minmax(0,1fr))',
            '--gap': 'var(--space_downloads)',
          })}
        >
          {folds.map(({ name, accent }) => (
            <a
              key={name}
              href={'/' + name + '.svg'}
              download={'tokenami-' + name.toLowerCase() + '.svg'}
              aria-label={'Download ' + name + ' SVG'}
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
                  '--border-radius': 'var(--radius_tile)',
                  '--box-shadow': 'inset 0 0 0 0.0625rem #ffffff20,0 0.3125rem 0.625rem #060c161f',
                  '--padding': 'var(--space_download)',
                  '--font': '550 clamp(0.875rem,1.25vw,1.125rem) var(--font_sans)',
                  '--focus_outline': '0.125rem solid #f8f2df',
                  '--focus_outline-offset': '0.25rem',
                },
                group
                  ? {
                      '--interactive_background': accent,
                      '--interactive_color': 'var(--color_downloadInk)',
                    }
                  : { '--hover_background': accent, '--hover_color': 'var(--color_downloadInk)' },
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
        <div className="keyReadout" aria-live="polite">
          <span id="keySource">
            {hovered
              ? hovered + ' :hover'
              : focused
                ? focused + ' :focus-visible'
                : 'No active link'}
          </span>
          <span aria-hidden="true">→</span>Hover styles
          <b id="keyState" data-on={active ? '' : undefined}>
            {active ? 'on' : 'off'}
          </b>
        </div>
      </div>
    </div>
  )
}
