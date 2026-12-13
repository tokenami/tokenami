'use client'
import { createContext, use } from 'react'
import { useState } from 'react'
import { css } from '@/css'
import { panel, section } from '@/css'

const stage = css({
  '--display': 'grid',
  '--place-items': 'center',
  '--height': '120px',
  '--stack_height': '110px',
  '--border-block': '1px solid var(--color_line)',
  '--background': 'var(--gradient_dots)',
})
function Menu({
  hovered,
  focused,
  tokenami,
}: {
  hovered: boolean
  focused: boolean
  tokenami: boolean
}) {
  return (
    <button
      inert
      className={tokenami ? 'tkMenu' : 'plainMenu'}
      data-hover={hovered ? '' : undefined}
      data-focus={focused ? '' : undefined}
      style={tokenami ? css({ '--pointer_color': 'coral', '--keyboard_color': 'plum' }) : undefined}
    >
      Menu
      <svg viewBox="0 0 10 10" fill="none" style={css({ '--width': '10px', '--height': '10px' })}>
        <path
          d="M1.5 3.25 5 6.75 8.5 3.25"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  )
}
const status = (winner: string) =>
  css({
    '--color': winner === 'Hover' ? 'coral' : winner === 'Focus' ? 'plum' : 'var(--color_paper)',
  })

function useStates() {
  const [hovered, setHovered] = useState(true),
    [focused, setFocused] = useState(true)
  return { hovered, focused, setHovered, setFocused }
}
const Context = createContext<ReturnType<typeof useStates> | null>(null)
export function Root({ children }: React.PropsWithChildren) {
  const state = useStates()
  return (
    <section style={section} id="specificity" aria-labelledby="specificTitle">
      <header>
        <h2 id="specificTitle">Scale without specificity creep</h2>
        <p>
          Define selectors in your Tokenami config to flatten their specificity. When multiple
          selectors set the same property, the last match in your theme wins, even as you add
          conditions.
        </p>
      </header>
      <Context.Provider value={state}>{children}</Context.Provider>{' '}
    </section>
  )
}

export function Controls() {
  const { hovered, focused, setHovered, setFocused } = use(Context)!
  return (
    <div className="toggles" role="group" aria-label="Preview button states">
      <label>
        <input
          type="checkbox"
          id="hovered"
          checked={hovered}
          onChange={(e) => setHovered(e.target.checked)}
        />
        Hover
      </label>
      <label>
        <input
          type="checkbox"
          id="focused"
          checked={focused}
          onChange={(e) => setFocused(e.target.checked)}
        />
        Focus
      </label>
    </div>
  )
}
export function Panels({ children }: React.PropsWithChildren) {
  return (
    <div
      className="meters"
      style={css({
        '--display': 'grid',
        '--grid-template-columns': 'repeat(2,minmax(0,1fr))',
        '--stack_grid-template-columns': '100%',
        '--gap': '22px',
      })}
    >
      {children}
    </div>
  )
}
export function Plain() {
  const { hovered, focused } = use(Context)!
  const cssWin = hovered ? 'Hover' : focused ? 'Focus' : 'Base'
  return (
    <article style={panel}>
      <h3>
        Plain CSS{' '}
        <span id="cssWin" aria-live="polite" style={status(cssWin)}>
          {cssWin} color
        </span>
      </h3>
      <div className="stage" id="cssStage" style={stage}>
        <Menu hovered={hovered} focused={focused} tokenami={false} />
      </div>
      <div className="details">
        <div className="metric">
          Hover color specificity{' '}
          <span id="weights">
            <i></i>
            <i></i>
            <i></i>
            <b>0,2,0</b>
          </span>
        </div>
        <pre id="cssCode">
          <mark>{':not(:disabled)'}</mark>
          {':hover {\n  color: '}
          <em>{'coral'}</em>
          {';\n}\n\n:focus {\n  color: '}
          <em>{'plum'}</em>
          {';\n}'}
        </pre>
      </div>
    </article>
  )
}
export function Tokenami() {
  const { hovered, focused } = use(Context)!
  const tkWin = focused ? 'Focus' : hovered ? 'Hover' : 'Base'
  return (
    <article style={panel}>
      <h3>
        Tokenami{' '}
        <span id="tkWin" aria-live="polite" style={status(tkWin)}>
          {tkWin} color
        </span>
      </h3>
      <div className="stage" id="tkStage" style={stage}>
        <Menu hovered={hovered} focused={focused} tokenami={true} />
      </div>
      <div className="details">
        <div className="metric">
          Color rule specificity{' '}
          <span id="flat">
            <i></i>
            <i></i>
            <i></i>
            <b>0,1,0</b>
          </span>
        </div>
        <pre id="tkCode">
          {"selectors: {\n  hover: '&"}
          <mark>{':not(:disabled)'}</mark>
          {":hover',\n  focus: '&:focus',\n}\n\ncss({\n  '--hover_color': "}
          <em>{"'coral'"}</em>
          {",\n  '--focus_color': "}
          <em>{"'plum'"}</em>
          {',\n})'}
        </pre>
      </div>
    </article>
  )
}
