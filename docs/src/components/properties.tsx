'use client'
import { ConfigCode } from './config-code'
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
const defaults: Record<Stop, Color> = { from: 'coral', via: 'honey', to: 'honey' }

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
      <div
        style={css({
          '--display': 'flex',
          '--background': 'var(--color_panel)',
          '--border-bottom': '0.0625rem solid var(--color_line)',
        })}
        role="tablist"
        aria-label={name + ' files'}
        onKeyDown={navigate}
      >
        {tabs.map((title, i) => (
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
              '--color': 'var(--color_subtle)',
              '--text-decoration': 'none',
              '--gap': 2.5,
              '--font': '500 clamp(0.8125rem,1.07vw,0.9375rem) var(--font_sans)',
              '--padding': 'var(--space_demoEditorTabInset)',
              '--border-radius': 'var(--radius_square)',
              '--border-right': '0.0625rem solid var(--color_line)',
              '--white-space': 'nowrap',
              '--hover_color': 'var(--color_paper)',
              '--hover_background': 'var(--color_tile)',
              '--selected_color': 'var(--color_paper)',
              '--selected_background': 'var(--color_code)',
              '--selected_box-shadow':
                'inset 0 0.125rem var(--color_coral),0 0.0625rem var(--color_code)',
              '--focus_outline': '0.125rem solid var(--color_coral)',
              '--focus_outline-offset': '-0.1875rem',
              '--desktop_padding': 'var(--space_demoEditorTabInsetDesktop)',
              '--desktop_height': '3.125rem',
              '--desktop_gap': 'var(--space_demoTabGap)',
              '--desktop_font-size': 'var(--font-size_demoTab)',
              '--smallEditor_padding-block': 3.25,
              '--smallEditor_padding-inline': 2.75,
              '--smallEditor_gap': 1.5,
              '--smallEditor_font-size': 'var(--font-size_xs)',
            })}
            key={title}
            role="tab"
            id={tabId(i)}
            aria-selected={index === i}
            aria-controls={panelId(i)}
            tabIndex={index === i ? 0 : -1}
            onClick={() => setIndex(i)}
          >
            <span
              style={css(
                {
                  '--font': '600 var(--font-size_md) monospace',
                  '--color': 'var(--color_muted)',
                  '--smallCard_display': 'none',
                  '--smallEditor_font-size': 'var(--font-size_2xs)',
                  '--narrow_display': 'none',
                },
                index === i && { '--color': 'var(--color_peach)' },
              )}
              aria-hidden="true"
            >
              {i ? '{ }' : '</>'}
            </span>
            {title}
          </button>
        ))}
      </div>
      {[children, config].map((content, i) => (
        <div
          style={css({
            '--font-size': 'var(--font-size_demoMobileSnippet)',
            '--line-height': '1.75',
            '--height': 'calc(8lh + max(3.5rem, 4em) + 3.25rem)',
            '--overflow': 'auto',
            '--scrollbar-width': 'thin',
            '--scrollbar-color': '#3b4558 transparent',
            '--color-scheme': 'dark',
            '--focus_outline': '0.125rem solid var(--color_coral)',
            '--focus_outline-offset': '-0.1875rem',
            '--desktop_height': '21.125rem',
            '--narrow_font-size': 'var(--font-size_tiny)',
            '--narrow_height': 'calc(9lh + 6.75rem)',
          })}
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
  return (
    <TokenSelect.Root value={value} onValueChange={(v) => v && change(v)}>
      <TokenSelect.Trigger
        className={className}
        style={style}
        id={id}
        aria-label={label}
        title={label}
      >
        {chip && (
          <span
            className="chip"
            aria-hidden="true"
            style={css({
              '--display': 'inline-block',
              '--width': '.84em',
              '--height': '.84em',
              '--border-radius': 'var(--radius_round)',
              '--border': 'var(--border_demoChip)',
              '--background-color': chip,
            })}
          />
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
    <Panel
      style={{
        '--display': 'grid',
        '--grid-template-rows': 'auto auto auto',
        '--min-width': '0',
        '--desktop_grid-column': '1',
        '--desktop_grid-row': '1/4',
        '--desktop_grid-template-columns': 'minmax(0,1fr)',
        '--desktop_grid-template-rows': 'subgrid',
        '--desktop_row-gap': 0,
        '--desktop_align-self': 'stretch',
      }}
      as="section"
      id="fluid"
      aria-labelledby="fluidTitle"
    >
      <header style={demoHeaderStyle}>
        <h3 style={demoTitleStyle} id="fluidTitle">
          Fluid type
        </h3>
        <p style={descriptionStyle}>
          <span
            style={css({ '--display': 'none', '--desktop_display': 'inline' })}
            className="resizeHint"
          >
            Drag the divider to resize the preview.{' '}
          </span>
          Set the type range in the code.
        </p>
      </header>
      <div
        style={css({
          '--background': 'var(--gradient_demoNight)',
          '--isolation': 'isolate',
          '--width': '100%',
          '--aspect-ratio': '500/324',
          '--position': 'relative',
          '--overflow': 'hidden',
          '--box-shadow': '0 0.0625rem var(--color_line),0 -0.0625rem var(--color_line)',
          '--container-type': 'inline-size',
          '--desktop_height': '100%',
          '--desktop_aspect-ratio': 'auto',
          '--desktop_min-height': '0',
        })}
        className="nightPrint"
      >
        <img
          style={css({
            '--position': 'absolute',
            '--inset': '0',
            '--z-index': '-1',
            '--width': '100%',
            '--height': 'auto',
            '--desktop_height': '100%',
            '--desktop_width': 'auto',
            '--desktop_max-width': 'none',
            '--desktop_left': '50%',
            '--desktop_transform': 'translateX(-50%)',
            '--desktop_overflow': 'visible',
          })}
          alt=""
          className="orbitArt"
          src="/paper-crane.svg"
        />
        <div
          style={css({
            '--position': 'absolute',
            '--top': '83%',
            '--left': '0',
            '--width': '100%',
            '--transform': 'translateY(-50%)',
            '--background': 'var(--color_clear)',
            '--color-scheme': 'dark',
            '--tinyPreview_transform': 'translateY(-50%) scale(.81)',
          })}
          id="typePreview"
        >
          <h2
            ref={heading}
            style={css({
              '--text-wrap': 'balance',
              '--font-size': 'var(--fluid-text-size-clamp_sm-lg)',
              '--fluid-text-size-min': sizes[min],
              '--fluid-text-size-max': sizes[max],
              '--preview-width': width / 4,
              '--stack_preview-width': 'var(--size_demoStackedPreview)',
              '--margin': '0',
              '--font-weight': 'var(--weight_bold)',
              '--line-height': 1.1,
              '--letter-spacing': 'var(--tracking_compact)',
              '--text-align': 'center',
              '--white-space': 'nowrap',
              '--color': 'var(--color_paper)',
            })}
          >
            Fold by fold
          </h2>
        </div>
        <div
          style={css({
            '--display': 'none',
            '--desktop_display': 'block',
            '--desktop_position': 'absolute',
            '--desktop_top': '0.875rem',
            '--desktop_left': '0.875rem',
            '--desktop_border-radius': 'var(--radius_sm)',
            '--desktop_padding-block': 2,
            '--desktop_padding-inline': 2.75,
            '--desktop_background': 'var(--color_demoReadout)',
            '--desktop_border': 'var(--border_demoOverlay)',
            '--desktop_color': 'var(--color_paper)',
            '--desktop_font': 'var(--font-size_xs)/1.4 var(--font_mono)',
            '--desktop_opacity': '0',
            '--desktop_pointer-events': 'none',
          })}
          data-readout=""
          id="sizeReadout"
          aria-hidden="true"
        >
          {width}px → {px}px
        </div>
      </div>
      <Editor file="type" name="Heading.tsx" config={<FluidConfig />}>
        <pre style={fluidSourceStyle} id="fluidCode">
          {'<'}
          <u style={codeKeyStyle}>h2</u> <b style={attributeStyle}>style</b>
          {'={'}
          <strong style={functionNameStyle}>css</strong>
          {'({\n  '}
          <u style={codeKeyStyle}>'--font-size'</u>
          {':\n  '}
          <span
            style={css({ '--tinyCard_display': 'none', '--narrow_display': 'none' })}
            className="indent"
          >
            {'  '}
          </span>
          <em style={stringLiteralStyle}>'var(--fluid-text-size-clamp_sm-lg)'</em>
          {',\n  '}
          <u style={codeKeyStyle}>'--fluid-text-size-min'</u>
          {':\n    '}
          <em style={stringLiteralStyle}>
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
          <u style={codeKeyStyle}>'--fluid-text-size-max'</u>
          {':\n    '}
          <em style={stringLiteralStyle}>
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
          <u style={codeKeyStyle}>h2</u>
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
    <Panel
      style={{
        '--display': 'grid',
        '--grid-template-rows': 'auto auto auto',
        '--min-width': '0',
        '--desktop_grid-column': '3',
        '--desktop_grid-row': '1/4',
        '--desktop_grid-template-columns': 'minmax(0,1fr)',
        '--desktop_grid-template-rows': 'subgrid',
        '--desktop_row-gap': 0,
        '--desktop_align-self': 'stretch',
      }}
      as="section"
      id="gradients"
      aria-labelledby="skyTitle"
    >
      <header style={demoHeaderStyle}>
        <h3 style={demoTitleStyle} id="skyTitle">
          Gradient stops
        </h3>
        <p style={descriptionStyle}>
          Change the sky colors in the code. Each stop keeps its position.
        </p>
      </header>
      <div
        style={css({
          '--position': 'relative',
          '--desktop_height': '100%',
          '--desktop_aspect-ratio': 'auto',
          '--desktop_min-height': '0',
        })}
        className="skyArtwork"
      >
        <div
          id="skyFrame"
          role="img"
          aria-label="A folded paper boat on a lake below a gradient sky"
          style={css({
            '--width': '100%',
            '--aspect-ratio': '500/324',
            '--position': 'relative',
            '--overflow': 'hidden',
            '--box-shadow': '0 0.0625rem var(--color_line),0 -0.0625rem var(--color_line)',
            '--desktop_height': '100%',
            '--desktop_aspect-ratio': 'auto',
            '--desktop_min-height': '0',
            '--background-image': 'var(--gradient_demoSky)',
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
          style={css({
            '--background': 'var(--color_demoReset)',
            '--border': 'var(--border_demoOverlay)',
            '--font-weight': 'var(--weight_medium)',
            '--font-size': 'var(--font-size_sm)',
            '--position': 'absolute',
            '--display': 'inline-flex',
            '--align-items': 'center',
            '--justify-content': 'center',
            '--color': 'var(--color_paper)',
            '--text-decoration': 'none',
            '--gap': 1.75,
            '--font': 'inherit',
            '--padding-block': 1.75,
            '--padding-inline': 3,
            '--border-radius': 'var(--radius_md)',
            '--z-index': '1',
            '--right': '0.875rem',
            '--top': '0.875rem',
            '--box-shadow': '0 0.125rem 0.5rem #11072426',
            '--backdrop-filter': 'blur(0.625rem)',
            '--disabled_cursor': 'default',
            '--disabled_background': 'var(--color_demoResetMuted)',
            '--hover_background': 'var(--color_panel)',
            '--hover_border-color': '#fff8',
            '--smallEditor_top': '0.5625rem',
            '--smallEditor_right': '0.5625rem',
            '--smallEditor_font-size': 'var(--font-size_2xs)',
            '--smallEditor_gap': 1.25,
            '--smallEditor_padding-block': 1.5,
            '--smallEditor_padding-inline': 2.25,
          })}
          type="button"
          id="resetSky"
          disabled={stops.every((k) => palette[k] === defaults[k])}
          onClick={reset}
          aria-label="Reset sky colors"
        >
          <svg
            style={css({ '--width': '1rem', '--height': '1rem' })}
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
          <pre style={skySourceStyle} id="skyConfigCode">
            <ConfigCode hasTheme>
              <b style={attributeStyle}>customProperties</b>
              {': {\n'}
              {stops.map((k) => (
                <span
                  style={css(
                    {},
                    active === k && {
                      '--display': 'inline-block',
                      '--background': 'var(--color_soft)',
                      '--box-shadow': '-0.1875rem 0 var(--color_coral)',
                      '--padding-block': 0,
                      '--padding-inline': 2.25,
                      '--margin': '0 -0.5625rem',
                      '--border-radius': 'var(--radius_demoChange)',
                    },
                  )}
                  key={k}
                  className={active === k ? 'changed' : ''}
                >
                  {"    'gradient-" + k + "': ["}
                  <em style={stringLiteralStyle}>'sky-color'</em>
                  {'],\n'}
                </span>
              ))}
              {'  },\n  '}
              <b style={attributeStyle}>theme</b>
              {': {\n    '}
              <b style={attributeStyle}>'sky-color'</b>
              {': {\n'}
              {skyNames.map((name) => (
                <Fragment key={name}>
                  {'      '}
                  <span
                    style={css(
                      {},
                      active &&
                        name === palette[active] && {
                          '--display': 'inline-block',
                          '--background': 'var(--color_soft)',
                          '--box-shadow': '-0.1875rem 0 var(--color_coral)',
                          '--padding-block': 0,
                          '--padding-inline': 2.25,
                          '--margin': '0 -0.5625rem',
                          '--border-radius': 'var(--radius_demoChange)',
                        },
                    )}
                    className={active && name === palette[active] ? 'changed' : ''}
                  >
                    <b style={attributeStyle}>{name}</b>
                    {': '}
                    <em style={stringLiteralStyle}>'{skyColors[name]}'</em>,
                  </span>{' '}
                  <span
                    className="chip"
                    style={css({
                      '--display': 'inline-block',
                      '--width': '.84em',
                      '--height': '.84em',
                      '--border-radius': 'var(--radius_round)',
                      '--border': 'var(--border_demoChip)',
                      '--background-color': colors[name],
                    })}
                  />
                  {'\n'}
                </Fragment>
              ))}
              {'    },\n    '}
              <b style={attributeStyle}>gradient</b>
              {': {\n      '}
              <b style={attributeStyle}>demoSky</b>
              {': '}
              <em style={stringLiteralStyle}>
                {
                  '`linear-gradient(165deg,\n        var(--gradient-from),\n        var(--gradient-via) 48%,\n        var(--gradient-to) 85%)`'
                }
              </em>
              {',\n    },\n  },\n  '}
              <b style={attributeStyle}>properties</b>
              {': {'}
              <span
                style={css({
                  '--smallCard_after_content': "'\\A  '",
                  '--smallEditor_after_content': "'\\A  '",
                })}
                className="wrap"
              >
                {' '}
              </span>
              <em style={stringLiteralStyle}>'background-image'</em>
              {': ['}
              <em style={stringLiteralStyle}>'gradient'</em>
              {'] }'}
            </ConfigCode>
          </pre>
        }
      >
        <pre style={skySourceStyle} id="skyUse">
          {'<'}
          <u style={codeKeyStyle}>div</u> <b style={attributeStyle}>style</b>
          {'={'}
          <strong style={functionNameStyle}>css</strong>
          {'({\n  '}
          <u style={codeKeyStyle}>'--background-image'</u>:
          <span
            style={css({
              '--tinyCard_after_content': "'\\A    '",
              '--narrow_after_content': "'\\A    '",
            })}
            className="wrap"
          >
            {' '}
          </span>
          <em style={stringLiteralStyle}>'var(--gradient_demoSky)'</em>
          {',\n'}
          {stops.map((k) => (
            <Fragment key={k}>
              {'  '}
              <u style={codeKeyStyle}>'--gradient-{k}'</u>
              {':\n    '}
              <em style={stringLiteralStyle}>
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
      style={css({
        '--padding': 'var(--space_demoPanelInset)',
        '--padding-block': 'var(--space_demoPropertiesBlock)',
      })}
    >
      <header
        style={css({
          '--gap': 5.5,
          '--margin-bottom': 'clamp(1.75rem,3.3vw,3rem)',
          '--text-align': 'center',
          '--max-width': '68.75rem',
          '--margin': 'auto',
          '--stack_text-align': 'left',
        })}
      >
        <h2
          style={css({
            '--margin': '0',
            '--font-size': 'var(--font-size_title)',
            '--line-height': '1.14',
            '--font-weight': 'var(--weight_title)',
            '--letter-spacing': 'var(--tracking_title)',
            '--text-wrap': 'balance',
          })}
          id="propertiesTitle"
        >
          Connect custom properties to your theme
        </h2>
        <p
          style={css({
            '--margin': '0.9375rem auto 0',
            '--max-width': '50em',
            '--color': 'var(--color_dim)',
            '--font-size': 'var(--font-size_description)',
            '--letter-spacing': 'var(--tracking_copy)',
            '--text-wrap': 'pretty',
            '--stack_margin-inline': '0',
          })}
        >
          Define your own custom properties in{' '}
          <code
            style={css({
              '--font': '.92em var(--font_mono)',
              '--color': 'var(--color_peach)',
              '--white-space': 'nowrap',
            })}
          >
            tokenami.config.ts
          </code>{' '}
          to control which theme tokens they accept. Here we use them to set the font size range and
          the color of each gradient stop.
        </p>
      </header>
      <div
        className="prints"
        style={css({
          '--display': 'grid',
          '--grid-template-columns': 'repeat(2,minmax(0,1fr))',
          '--gap': 5.5,
          '--margin-top': 'var(--space_demoCards)',
          '--align-items': 'start',
          '--position': 'relative',
          '--isolation': 'isolate',
          '--desktop_grid-template-rows': 'auto min(27.15vw,24.4375rem) auto',
          '--desktop_gap': 0,
          '--desktop_dragging_user-select': 'none',
          '--desktop_dragging_cursor': 'col-resize',
          '--desktop_resizing_opacity': '1',
          '--stack_grid-template-columns': '100%',
          '--stack_gap': 6,
          '--stack_max-width': '40rem',
          '--stack_margin-inline': 'auto',
          '--desktop_grid-template-columns': left + ' 2.375rem 1fr',
        })}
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
    const next = drag.current.start + (e.clientX - drag.current.x) / travel
    const snapDistance = Math.min(rootSize, travel * 0.06)
    clamp(Math.abs(next - 0.5) * travel <= snapDistance ? 0.5 : next)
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
      style={css({
        '--display': 'none',
        '--desktop_grid-column': '2',
        '--desktop_grid-row': '1/4',
        '--desktop_align-self': 'stretch',
        '--desktop_position': 'relative',
        '--desktop_display': 'grid',
        '--desktop_place-items': 'center',
        '--desktop_cursor': 'col-resize',
        '--desktop_touch-action': 'none',
        '--desktop_user-select': 'none',
        '--desktop_outline': 'none',
        '--desktop_z-index': '2',
        '--desktop_before_content': "''",
        '--desktop_before_position': 'absolute',
        '--desktop_before_inset': '0 auto',
        '--desktop_before_width': '0.0625rem',
        '--desktop_before_background': 'var(--gradient_demoDivider)',
        '--desktop_focusHandle_outline': '0.125rem solid #ffb28c',
        '--desktop_focusHandle_outline-offset': '0.1875rem',
        '--desktop_handle_color': 'var(--color_night)',
        '--desktop_handle_background': 'var(--color_coral)',
        '--desktop_handle_border-color': 'var(--color_peach)',
      })}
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
      <span
        style={css({
          '--desktop_position': 'relative',
          '--desktop_display': 'grid',
          '--desktop_place-items': 'center',
          '--desktop_width': '2rem',
          '--desktop_height': '3rem',
          '--desktop_border-radius': 'var(--radius_lg)',
          '--desktop_border': 'var(--border_demoControl)',
          '--desktop_color': 'var(--color_peach)',
          '--desktop_background': 'var(--color_tile)',
          '--desktop_box-shadow': '0 0.1875rem 0.75rem #080b164d',
        })}
        aria-hidden="true"
      >
        <svg
          style={css({ '--desktop_width': '1.625rem', '--desktop_height': '1.625rem' })}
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
    <pre style={fluidSourceStyle}>
      <ConfigCode hasTheme>
        <b style={attributeStyle}>{'customProperties'}</b>
        {': {\n    '}
        <u style={codeKeyStyle}>{"'fluid-text-size-min'"}</u>
        {': ['}
        <em style={stringLiteralStyle}>{"'fluid-text-size'"}</em>
        {'],\n    '}
        <u style={codeKeyStyle}>{"'fluid-text-size-max'"}</u>
        {': ['}
        <em style={stringLiteralStyle}>{"'fluid-text-size'"}</em>
        {'],\n  },\n  '}
        <b style={attributeStyle}>{'properties'}</b>
        {': {\n    '}
        <u style={codeKeyStyle}>{"'font-size'"}</u>
        {': ['}
        <em style={stringLiteralStyle}>{"'fluid-text-size-clamp'"}</em>
        {'],\n  },\n  '}
        <b style={attributeStyle}>{'theme'}</b>
        {': {\n    '}
        <u style={codeKeyStyle}>{"'fluid-text-size'"}</u>
        {': {\n      '}
        <em style={stringLiteralStyle}>{"'xl'"}</em>
        {': 1.25, '}
        <em style={stringLiteralStyle}>{"'2xl'"}</em>
        {': 1.5, '}
        <em style={stringLiteralStyle}>{"'3xl'"}</em>
        {': 1.875,\n      '}
        <em style={stringLiteralStyle}>{"'4xl'"}</em>
        {': 2.25, '}
        <em style={stringLiteralStyle}>{"'5xl'"}</em>
        {': 3, '}
        <em style={stringLiteralStyle}>{"'6xl'"}</em>
        {': 3.75,\n    },\n    '}
        <u style={codeKeyStyle}>{"'fluid-text-size-clamp'"}</u>
        {': {\n      '}
        <em style={stringLiteralStyle}>{"'sm-lg'"}</em>
        {': '}
        <em style={stringLiteralStyle}>
          {
            '`clamp(\n        var(--fluid-text-size-min) * 1rem,\n        var(--fluid-text-size-min) * 1rem +\n          (var(--fluid-text-size-max) - var(--fluid-text-size-min)) *\n          (var(--preview-width) - 40rem) / 24,\n        var(--fluid-text-size-max) * 1rem\n      )`'
          }
        </em>
        {',\n    },\n  },'}
      </ConfigCode>
    </pre>
  )
}

const editor = css.compose({
  '--desktop_container-type': 'inline-size',
  '--border-top': 'var(--border_panel)',
  '--overflow': 'hidden',
  '--min-width': '0',
  '--background-color': 'var(--color_code)',
  '--align-self': 'start',
  '--desktop_align-self': 'stretch',
})

const demoHeaderStyle = css({
  '--gap': 5.5,
  '--margin-bottom': 'clamp(1.75rem,3.3vw,3rem)',
  '--margin': '0',
  '--padding': 'var(--space_demoHeaderInset)',
  '--desktop_container-type': 'inline-size',
  '--desktop_padding': 'var(--space_demoHeaderInsetDesktop)',
})

const demoTitleStyle = css({
  '--font-size': 'var(--font-size_3xl)',
  '--margin': '0',
  '--padding-block': 0,
  '--padding-inline': 0,
  '--letter-spacing': 'var(--tracking_snug)',
  '--font-weight': 'var(--weight_subheading)',
  '--display': 'flex',
  '--line-height': '1.3',
  '--align-items': 'center',
  '--flex-wrap': 'wrap',
  '--justify-content': 'space-between',
  '--gap': 3,
  '--stack_padding-block': 4.5,
  '--stack_padding-inline': 4.5,
})

const descriptionStyle = css({
  '--margin': '0.4375rem 0 0',
  '--color': 'var(--color_dim)',
  '--font-size': 'var(--font-size_caption)',
  '--letter-spacing': 'var(--tracking_copy)',
  '--max-width': '52.8125rem',
  '--text-wrap': 'pretty',
  '--desktop_font-size': 'var(--font-size_caption)',
  '--desktop_min-height': '3em',
  '--desktop_max-width': '27.5rem',
  '--desktop_text-wrap': 'balance',
  '--smallCard_font-size': 'var(--font-size_md)',
  '--smallCard_letter-spacing': 'var(--tracking_button)',
})

const fluidSourceStyle = css({
  '--padding': 'var(--space_demoCodeInset)',
  '--margin': '0',
  '--background': 'var(--gradient_none)',
  '--border': 'var(--border_none)',
  '--border-radius': 'var(--radius_square)',
  '--color': 'var(--color_syntax)',
  '--font': 'clamp(0.8125rem,1.12vw,1rem)/1.55 var(--font_mono)',
  '--min-height': '0',
  '--white-space': 'pre-wrap',
  '--overflow-wrap': 'anywhere',
  '--line-height': '1.75',
  '--font-size': 'inherit',
  '--desktop_font-size': 'var(--font-size_demoSnippet)',
  '--desktop_padding': 'var(--space_demoCodeInsetDesktop)',
  '--stack_padding': 'var(--space_demoAliasCodeInsetStack)',
  '--stack_min-height': 'auto',
  '--smallEditor_padding-inline': 'var(--space_demoCompactInset)',
  '--smallPhone_font-size': 'var(--font-size_demoMobileFluid)',
})

const codeKeyStyle = css({ '--color': 'var(--color_peach)', '--text-decoration': 'none' })

const attributeStyle = css({
  '--color': 'var(--color_prop)',
  '--font-weight': 'var(--weight_regular)',
})

const functionNameStyle = css({
  '--font-size': 'var(--font-size_2xl)',
  '--font-weight': 'var(--weight_subheading)',
  '--color': 'var(--color_function)',
  '--font': 'inherit',
})

const stringLiteralStyle = css({ '--font-style': 'normal', '--color': 'var(--color_string)' })

const skySourceStyle = css({
  '--padding': 'var(--space_demoCodeInset)',
  '--margin': '0',
  '--background': 'var(--gradient_none)',
  '--border': 'var(--border_none)',
  '--border-radius': 'var(--radius_square)',
  '--color': 'var(--color_syntax)',
  '--font': 'clamp(0.8125rem,1.12vw,1rem)/1.55 var(--font_mono)',
  '--min-height': '0',
  '--white-space': 'pre-wrap',
  '--overflow-wrap': 'anywhere',
  '--line-height': '1.75',
  '--font-size': 'inherit',
  '--desktop_font-size': 'var(--font-size_demoSnippet)',
  '--desktop_padding': 'var(--space_demoCodeInsetDesktop)',
  '--smallStudio_font-size': 'var(--font-size_demoFluidCode)',
  '--stack_padding': 'var(--space_demoAliasCodeInsetStack)',
  '--stack_min-height': 'auto',
  '--stack_font-size': 'var(--font-size_demoMobileGradient)',
  '--smallEditor_padding-inline': 'var(--space_demoCompactInset)',
  '--smallPhone_font-size': 'var(--font-size_demoNarrowGradient)',
  '--smallPhone_line-height': '1.55',
})
