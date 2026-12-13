'use client'
import type { TokenValue, TokenamiStyle } from '@tokenami/css'
import { createContext } from 'react'
import { useRequiredContext } from './use-required-context'
import * as TokenSelect from './token-select'
import {
  useRef,
  useState,
  useEffect,
  Fragment,
  type ReactNode,
  type PointerEvent,
  type KeyboardEvent,
} from 'react'
import { css } from '@/css'
import { Panel } from './panel'
import { skyColors } from '../skyColors'

const sizes = {
  xl: 'var(--fluid-text-size_xl)',
  '2xl': 'var(--fluid-text-size_2xl)',
  '3xl': 'var(--fluid-text-size_3xl)',
  '4xl': 'var(--fluid-text-size_4xl)',
  '5xl': 'var(--fluid-text-size_5xl)',
  '6xl': 'var(--fluid-text-size_6xl)',
} as const satisfies Record<string, TokenValue<'fluid-text-size'>>
type Size = keyof typeof sizes
const skyNames = ['ink', 'iris', 'lagoon', 'mint', 'coral', 'honey', 'rose'] as const
const colors = {
  ink: 'var(--sky-color_ink)',
  iris: 'var(--sky-color_iris)',
  lagoon: 'var(--sky-color_lagoon)',
  mint: 'var(--sky-color_mint)',
  coral: 'var(--sky-color_coral)',
  honey: 'var(--sky-color_honey)',
  rose: 'var(--sky-color_rose)',
} as const satisfies Record<keyof typeof skyColors, TokenValue<'sky-color'>>
type Color = keyof typeof colors
const stops = ['from', 'via', 'to'] as const
type Stop = (typeof stops)[number]
const defaults: Record<Stop, Color> = { from: 'ink', via: 'coral', to: 'honey' }

function Editor({
  file,
  name,
  children,
  config,
  style,
  className,
}: TokenamiStyle<{
  className?: string
  file: 'type' | 'sky'
  name: string
  children: ReactNode
  config: ReactNode
}>) {
  const [cn, sx] = editor()
  const [index, setIndex] = useState(0)
  const tabs = [name, 'tokenami.config.ts']
  const tabId = (i: number) => file + (i ? 'ConfigFile' : 'File')
  const panelId = (i: number) => file + (i ? 'Config' : 'Component')
  function navigate(e: KeyboardEvent) {
    const next: Record<string, number> = {
      ArrowRight: 1 - index,
      ArrowLeft: 1 - index,
      Home: 0,
      End: 1,
    }
    if (!(e.key in next)) return
    e.preventDefault()
    setIndex(next[e.key])
    document.getElementById(tabId(next[e.key]))?.focus()
  }
  return (
    <div className={cn('codeBox', className)} style={sx(style)}>
      <div role="tablist" aria-label={name + ' files'} onKeyDown={navigate}>
        {tabs.map((title, i) => (
          <button
            key={title}
            role="tab"
            id={tabId(i)}
            aria-selected={index === i}
            aria-controls={panelId(i)}
            tabIndex={index === i ? 0 : -1}
            onClick={() => setIndex(i)}
          >
            <span aria-hidden="true">{i ? '{ }' : '</>'}</span>
            {title}
          </button>
        ))}
      </div>
      {[children, config].map((content, i) => (
        <div
          key={i}
          role="tabpanel"
          id={panelId(i)}
          aria-labelledby={tabId(i)}
          hidden={index !== i}
          tabIndex={i ? 0 : undefined}
        >
          {content}
        </div>
      ))}
    </div>
  )
}

function Pick<T extends string>({
  id,
  label,
  value,
  options,
  change,
  disabled,
  chip,
  style,
  className,
}: TokenamiStyle<{
  className?: string
  id: string
  label: string
  value: T
  options: Record<T, string>
  change: (v: T) => void
  disabled?: (i: number) => boolean
  chip?: TokenValue<'sky-color'>
}>) {
  const [cn, sx] = pick()
  return (
    <TokenSelect.Root value={value} onValueChange={(v) => v && change(v)}>
      <TokenSelect.Trigger
        className={cn('tokenPick', className)}
        style={sx(style)}
        id={id}
        aria-label={label}
        title={label}
      >
        {chip && (
          <span className="chip" aria-hidden="true" style={css({ '--background-color': chip })} />
        )}
        <span aria-hidden="true">{value}</span>
      </TokenSelect.Trigger>
      <TokenSelect.Popup>
        {Object.keys(options).map((key, i) => (
          <TokenSelect.Item key={key} value={key} disabled={disabled?.(i)}>
            {key}
          </TokenSelect.Item>
        ))}
      </TokenSelect.Popup>
    </TokenSelect.Root>
  )
}
function Fluid() {
  const { width } = useRequiredContext(Context)
  const [min, setMin] = useState<Size>('2xl')
  const [max, setMax] = useState<Size>('6xl')
  const heading = useRef<HTMLHeadingElement>(null)
  const [px, setPx] = useState(0)
  useEffect(() => {
    const el = heading.current
    if (!el) return
    const measure = () => setPx(+parseFloat(getComputedStyle(el).fontSize).toFixed(1))
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [min, max, width])
  return (
    <Panel as="section" id="fluid" aria-labelledby="fluidTitle">
      <header>
        <h3 id="fluidTitle">Fluid type</h3>
        <p>
          <span className="resizeHint">Drag the divider to resize the preview. </span>Set the type
          range in the code.
        </p>
      </header>
      <div className="nightPrint">
        <img alt="" className="orbitArt" src="/paper-crane.svg" />
        <div id="typePreview">
          <h2
            ref={heading}
            style={css({
              '--font-size': 'var(--fluid-text-size-clamp_sm-lg)',
              '--fluid-text-size-min': sizes[min],
              '--fluid-text-size-max': sizes[max],
              '--preview-width': width / 4,
              '--stack_preview-width': 'var(--size_stackedPreview)',
              '--margin': '0',
              '--font-weight': 'var(--weight_sample)',
              '--line-height': 1.1,
              '--letter-spacing': 'var(--tracking_sample)',
              '--text-align': 'center',
              '--white-space': 'nowrap',
              '--color': 'var(--color_paper)',
            })}
          >
            Fold by fold
          </h2>
        </div>
        <div id="sizeReadout" aria-hidden="true">
          {width}px → {px}px
        </div>
      </div>
      <Editor file="type" name="Heading.tsx" config={<FluidConfig />}>
        <pre id="fluidCode">
          {'<'}
          <u>h2</u> <b>style</b>
          {'={'}
          <strong>css</strong>
          {'({\n  '}
          <u>'--font-size'</u>
          {':\n  '}
          <span className="indent">{'  '}</span>
          <em>'var(--fluid-text-size-clamp_sm-lg)'</em>
          {',\n  '}
          <u>'--fluid-text-size-min'</u>
          {':\n    '}
          <em>
            'var(--fluid-text-size_
            <Pick
              id="minSize"
              label="Minimum size token"
              options={sizes}
              value={min}
              change={setMin}
              disabled={(i) => i >= Object.keys(sizes).indexOf(max)}
            />
            )'
          </em>
          {',\n  '}
          <u>'--fluid-text-size-max'</u>
          {':\n    '}
          <em>
            'var(--fluid-text-size_
            <Pick
              id="maxSize"
              label="Maximum size token"
              options={sizes}
              value={max}
              change={setMax}
              disabled={(i) => i <= Object.keys(sizes).indexOf(min)}
            />
            )'
          </em>
          {',\n})}>\n  Fold by fold\n</'}
          <u>h2</u>
          {'>'}
        </pre>
      </Editor>
    </Panel>
  )
}

function Sky() {
  const [palette, setPalette] = useState(defaults)
  const [active, setActive] = useState<Stop>()
  const reset = () => {
    setPalette(defaults)
    setActive(undefined)
  }
  return (
    <Panel as="section" id="gradients" aria-labelledby="skyTitle">
      <header>
        <h3 id="skyTitle">Gradient stops</h3>
        <p>Change the sky colors in the code. Each stop keeps its position.</p>
      </header>
      <div className="skyArtwork">
        <div
          id="skyFrame"
          role="img"
          aria-label="A folded paper boat on a lake below a gradient sky"
          style={css({
            '--background-image': 'var(--gradient_sky)',
            '--gradient-from': colors[palette.from],
            '--gradient-via': colors[palette.via],
            '--gradient-to': colors[palette.to],
          })}
        >
          <img
            alt=""
            src="/sail.svg"
            style={css({
              '--display': 'block',
              '--width': '100%',
              '--height': '100%',
              '--object-fit': 'cover',
            })}
          />
        </div>
        <button
          type="button"
          id="resetSky"
          disabled={stops.every((k) => palette[k] === defaults[k])}
          onClick={reset}
          aria-label="Reset sky colors"
        >
          <svg
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M3 3v5h5M3 8a7.2 7.2 0 1 1 .1 4.5" />
          </svg>
          Reset
        </button>
      </div>
      <Editor
        name="Sky.tsx"
        file="sky"
        config={
          <pre id="skyConfigCode">
            <b>customProperties</b>
            {': {\n'}
            {stops.map((k) => (
              <span key={k} className={active === k ? 'changed' : ''}>
                {"  'gradient-" + k + "': ["}
                <em>'sky-color'</em>
                {'],\n'}
              </span>
            ))}
            {'},\n'}
            <b>theme</b>
            {': {\n  '}
            <b>'sky-color'</b>
            {': {\n'}
            {skyNames.map((name) => (
              <Fragment key={name}>
                {'    '}
                <span className={active && name === palette[active] ? 'changed' : ''}>
                  <b>{name}</b>
                  {': '}
                  <em>'{skyColors[name]}'</em>,
                </span>{' '}
                <span className="chip" style={css({ '--background-color': colors[name] })} />
                {'\n'}
              </Fragment>
            ))}
            {'  },\n  '}
            <b>gradient</b>
            {': {\n    '}
            <b>sky</b>
            {': '}
            <em>
              {
                '`linear-gradient(165deg,\n      var(--gradient-from),\n      var(--gradient-via) 48%,\n      var(--gradient-to) 85%)`'
              }
            </em>
            {',\n  },\n},\n'}
            <b>properties</b>
            {': {'}
            <span className="wrap"> </span>
            <em>'background-image'</em>
            {': ['}
            <em>'gradient'</em>
            {'] }'}
          </pre>
        }
      >
        <pre id="skyUse">
          {'<'}
          <u>div</u> <b>style</b>
          {'={'}
          <strong>css</strong>
          {'({\n  '}
          <u>'--background-image'</u>:<span className="wrap"> </span>
          <em>'var(--gradient_sky)'</em>
          {',\n'}
          {stops.map((k) => (
            <Fragment key={k}>
              {'  '}
              <u>'--gradient-{k}'</u>
              {':\n    '}
              <em>
                'var(--sky-color_
                <Pick
                  id={'stop-' + k}
                  label={k + ' color token'}
                  value={palette[k]}
                  chip={colors[palette[k]]}
                  options={colors}
                  change={(value) => {
                    setPalette({ ...palette, [k]: value })
                    setActive(k)
                  }}
                />
                )'
              </em>
              {',\n'}
            </Fragment>
          ))}
          {'})} />'}
        </pre>
      </Editor>
    </Panel>
  )
}

function useSplit() {
  const [split, setSplit] = useState(0.5)
  const width = Math.round(640 + 384 * split)
  return { split, setSplit, width }
}
const Context = createContext<ReturnType<typeof useSplit> | null>(null)
export function Properties({ children }: { children: ReactNode }) {
  const state = useSplit()
  const { split } = state
  const available = '100% - 2.375rem'
  const min = 'max(19.375rem, (100% - 2.375rem) * 0.3)'
  const left = `calc(${min} + ${split} * (${available} - 2 * ${min}))`
  return (
    <section
      id="custom-properties"
      className="studio"
      aria-labelledby="propertiesTitle"
      style={css({ '--padding-block': 'var(--space_propertiesBlock)' })}
    >
      <header>
        <h2 id="propertiesTitle">Connect custom properties to your theme</h2>
      </header>
      <div
        className="prints"
        style={css({ '--desktop_grid-template-columns': left + ' 2.375rem 1fr' })}
      >
        <Context.Provider value={state}>{children}</Context.Provider>{' '}
      </div>
    </section>
  )
}

function Divider() {
  const { width, split, setSplit } = useRequiredContext(Context)
  const [dragging, setDragging] = useState(false)
  const drag = useRef<{ id: number; x: number; start: number } | null>(null)
  const clamp = (value: number) => setSplit(Math.max(0, Math.min(1, value)))
  function move(e: PointerEvent<HTMLDivElement>) {
    if (drag.current?.id !== e.pointerId) return
    const parent = e.currentTarget.parentElement
    if (!parent) return
    const available = parent.clientWidth - e.currentTarget.offsetWidth
    const rootSize = parseFloat(getComputedStyle(document.documentElement).fontSize)
    const travel = available - 2 * Math.max(19.375 * rootSize, available * 0.3)
    if (travel <= 0) return
    clamp(drag.current.start + (e.clientX - drag.current.x) / travel)
  }
  function keyDown(e: KeyboardEvent) {
    const step = (e.shiftKey ? 64 : 16) / 384
    const values: Record<string, number> = {
      ArrowLeft: split - step,
      ArrowRight: split + step,
      Home: 0,
      End: 1,
      Enter: 0.5,
    }
    if (e.key in values) {
      e.preventDefault()
      clamp(values[e.key])
    }
  }
  return (
    <div
      id="resizeDemos"
      role="separator"
      tabIndex={0}
      aria-orientation="vertical"
      aria-controls="fluid gradients"
      aria-label="Resize fluid type preview"
      aria-valuemin={640}
      aria-valuemax={1024}
      aria-valuenow={width}
      title="Drag or use the arrow keys to resize. Double-click to center."
      data-dragging={dragging ? '' : undefined}
      onPointerDown={(e) => {
        if (!e.isPrimary || e.button) return
        e.currentTarget.setPointerCapture(e.pointerId)
        drag.current = { id: e.pointerId, x: e.clientX, start: split }
        setDragging(true)
      }}
      onPointerMove={move}
      onLostPointerCapture={() => {
        drag.current = null
        setDragging(false)
      }}
      onDoubleClick={() => setSplit(0.5)}
      onKeyDown={keyDown}
    >
      <span aria-hidden="true">
        <svg
          viewBox="0 0 28 28"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M8 10l-4 4 4 4m12-8 4 4-4 4M14 6v16" />
        </svg>
      </span>
    </div>
  )
}
export { Properties as Root, Fluid, Divider, Sky }
function FluidConfig() {
  return (
    <pre>
      <b>{'customProperties'}</b>
      {': {\n  '}
      <u>{"'fluid-text-size-min'"}</u>
      {': ['}
      <em>{"'fluid-text-size'"}</em>
      {'],\n  '}
      <u>{"'fluid-text-size-max'"}</u>
      {': ['}
      <em>{"'fluid-text-size'"}</em>
      {'],\n},\n'}
      <b>{'properties'}</b>
      {': {\n  '}
      <u>{"'font-size'"}</u>
      {': ['}
      <em>{"'fluid-text-size-clamp'"}</em>
      {'],\n},\n'}
      <b>{'theme'}</b>
      {': {\n  '}
      <u>{"'fluid-text-size'"}</u>
      {': {\n    '}
      <em>{"'xl'"}</em>
      {': 1.25, '}
      <em>{"'2xl'"}</em>
      {': 1.5, '}
      <em>{"'3xl'"}</em>
      {': 1.875,\n    '}
      <em>{"'4xl'"}</em>
      {': 2.25, '}
      <em>{"'5xl'"}</em>
      {': 3, '}
      <em>{"'6xl'"}</em>
      {': 3.75,\n  },\n  '}
      <u>{"'fluid-text-size-clamp'"}</u>
      {': {\n    '}
      <em>{"'sm-lg'"}</em>
      {': '}
      <strong>{'fluid'}</strong>
      {'({\n      property: '}
      <em>{"'fluid-text-size'"}</em>
      {',\n      from: 640, to: 1024, divider: 1,\n    }),\n  },\n},'}
    </pre>
  )
}

const editor = css.compose({
  '--border-top': 'var(--border_panel)',
  '--overflow': 'hidden',
  '--min-width': '0',
  '--background-color': 'var(--color_code)',
  '--align-self': 'start',
  '--desktop_align-self': 'stretch',
})
const pick = css.compose({
  '--display': 'inline-flex',
  '--align-items': 'center',
  '--position': 'relative',
})
