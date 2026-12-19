'use client'
import * as Code from './code'
import * as Demo from './demo'
import { ConfigCode } from './config-code'
import type { TokenValue, TokenamiStyle } from '@/css'
import { createContext } from 'react'
import { useRequiredContext } from './use-required-context'
import * as TokenSelect from './token-select'
import {
  useRef,
  useState,
  useEffect,
  Fragment,
  type ComponentProps,
  type ReactNode,
  type PointerEvent,
  type KeyboardEvent,
} from 'react'
import { css } from '@/css'
import { Panel } from './panel'
import { gradientColors, radialGradient } from '../gradient-colors'

const sizes = {
  xl: 'var(--fluid-text-size_xl)',
  '2xl': 'var(--fluid-text-size_2xl)',
  '3xl': 'var(--fluid-text-size_3xl)',
  '4xl': 'var(--fluid-text-size_4xl)',
  '5xl': 'var(--fluid-text-size_5xl)',
  '6xl': 'var(--fluid-text-size_6xl)',
} as const satisfies Record<string, TokenValue<'fluid-text-size'>>
type Size = keyof typeof sizes
const colors = {
  rose: 'var(--color_rose)',
  coral: 'var(--color_coral)',
  amber: 'var(--color_amber)',
  mint: 'var(--color_mint)',
  iris: 'var(--color_iris)',
} as const satisfies Record<keyof typeof gradientColors, TokenValue<'color'>>
type Color = keyof typeof colors
const stops = ['from', 'via', 'to'] as const
type Stop = (typeof stops)[number]
const defaults: Record<Stop, Color> = { from: 'iris', via: 'amber', to: 'coral' }

function Editor({
  file,
  name,
  children,
  config,
  ...props
}: TokenamiStyle<{
  className?: string
  file: 'type' | 'progress'
  name: string
  children: ReactNode
  config: ReactNode
}>) {
  const [className, style] = editor(props)
  const [index, setIndex] = useState(0)
  const tabs = [name, 'tokenami.config.ts']
  const tabId = (i: number) => file + (i ? '-config-file' : '-file')
  const panelId = (i: number) => file + (i ? '-config' : '-component')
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
  const [tabListCn, tabListSx] = tabList()
  const [tabCn, tabSx] = tab()

  const [tabPanelCn, tabPanelSx] = tabPanel()

  return (
    <div className={className} style={style}>
      <div
        className={tabListCn}
        style={tabListSx}
        role="tablist"
        aria-label={name + ' files'}
        onKeyDown={navigate}
      >
        {tabs.map((title, i) => {
          const [iconCn, iconSx] = tabIcon({ selected: index === i })
          return (
            <button
              className={tabCn}
              style={tabSx}
              key={title}
              role="tab"
              id={tabId(i)}
              aria-selected={index === i}
              data-selected={index === i ? '' : undefined}
              aria-controls={panelId(i)}
              tabIndex={index === i ? 0 : -1}
              onClick={() => setIndex(i)}
            >
              <span className={iconCn} style={iconSx} aria-hidden="true">
                {i ? '{ }' : '</>'}
              </span>
              {title}
            </button>
          )
        })}
      </div>
      {[children, config].map((content, i) => (
        <div
          className={tabPanelCn}
          style={tabPanelSx}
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

const tabList = css.compose({
  '--display': 'flex',
  '--background': 'var(--color_panel)',
  '--border-bottom': 'var(--border_panel)',
})

const tab = css.compose({
  '--background': 'var(--color_clear)',
  '--border': 'var(--border_none)',
  '--font-weight': 'var(--weight_medium)',
  '--font-size': 'var(--font-size_demo-editor-tab)',
  '--position': 'static',
  '--display': 'inline-flex',
  '--align-items': 'center',
  '--justify-content': 'center',
  '--color': 'var(--color_subtle)',
  '--text-decoration': 'none',
  '--gap': 2.5,
  '--padding': 'var(--space_demo-editor-tab-inset)',
  '--border-radius': 'var(--radius_square)',
  '--border-right': 'var(--border_panel)',
  '--white-space': 'nowrap',
  '--hover_color': 'var(--color_paper)',
  '--hover_background': 'var(--color_tile)',
  '--selected_color': 'var(--color_paper)',
  '--selected_background': 'var(--color_code)',
  '--selected_box-shadow': 'inset 0 0.125rem var(--color_coral),0 0.0625rem var(--color_code)',
  '--focus_outline': 'var(--border_focus)',
  '--focus_outline-offset': '-0.1875rem',
  '--desktop_padding': 'var(--space_demo-editor-tab-inset-desktop)',
  '--desktop_height': '3.125rem',
  '--desktop_gap': 'var(--space_demo-tab-gap)',
  '--desktop_font-size': 'var(--font-size_demo-tab)',
  '--small-phone_padding-block': 3.25,
  '--small-phone_padding-inline': 2.75,
  '--small-phone_gap': 1.5,
  '--small-phone_font-size': 'var(--font-size_xs)',
})

const tabIcon = css.compose({
  variants: { selected: { true: { '--color': 'var(--color_peach)' } } },
  '--desktop_font-size': 'var(--font-size_demo-tab)',
  '--small-phone_font-size': 'var(--font-size_xs)',
  '--font-weight': 'var(--weight_semibold)',
  '--font-size': 'var(--font-size_sm)',
  '--font-family': 'var(--font_mono)',
  '--color': 'var(--color_muted)',
  '--small-card_display': 'none',
})

const tabPanel = css.compose({
  '--font-size': 'var(--font-size_code)',
  '--line-height': 'var(--leading_relaxed)',
  '--height': 'calc(8lh + max(3.5rem, 4em) + 3.25rem)',
  '--overflow': 'auto',
  '--scrollbar-width': 'thin',
  '--scrollbar-color': '#3b4558 transparent',
  '--color-scheme': 'dark',
  '--focus_outline': 'var(--border_focus)',
  '--focus_outline-offset': '-0.1875rem',
  '--desktop_height': '21.125rem',
  '--tiny-card_height': 'calc(9lh + 6.75rem)',
})

const editor = css.compose({
  '--container-type': 'inline-size',
  '--border-top': 'var(--border_panel)',
  '--overflow': 'hidden',
  '--min-width': '0',
  '--background-color': 'var(--color_code)',
  '--align-self': 'start',
  '--desktop_align-self': 'stretch',
})

function Pick<T extends string>({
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
  label: string
  value: T
  options: Record<T, string>
  change: (v: T) => void
  disabled?: (i: number) => boolean
  chip?: TokenValue<'color'>
}>) {
  return (
    <TokenSelect.Root value={value} onValueChange={(v) => v && change(v)}>
      <TokenSelect.Trigger className={className} style={style} aria-label={label} title={label}>
        {chip && <ColorChip color={chip} />}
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

function ColorChip({ color }: { color: TokenValue<'color'> }) {
  const [className, style] = colorChip({ style: { '--background-color': color } })
  return <span aria-hidden="true" className={className} style={style} />
}

const colorChip = css.compose({
  '--display': 'inline-block',
  '--width': '.84em',
  '--height': '.84em',
  '--border-radius': 'var(--radius_round)',
  '--border': 'var(--border_demo-chip)',
})

function CourseCard({
  label,
  children,
  detail,
  visual,
}: {
  label: string
  children: ReactNode
  detail: string
  visual: ReactNode
}) {
  const [cardCn, cardSx] = courseCard()
  const [copyCn, copySx] = courseCopy()
  const [labelCn, labelSx] = courseLabel()
  const [detailCn, detailSx] = courseDetail()
  return (
    <div className={cardCn} style={cardSx}>
      <div className={copyCn} style={copySx}>
        <span className={labelCn} style={labelSx}>
          {label}
        </span>
        {children}
        <span className={detailCn} style={detailSx}>
          {detail}
        </span>
      </div>
      {visual}
    </div>
  )
}

const courseCard = css.compose({
  '--display': 'flex',
  '--align-items': 'center',
  '--justify-content': 'space-between',
  '--width': 'min(82%,34rem)',
  '--small-card_width': '90%',
  '--min-height': 'clamp(8.875rem,32cqw,12rem)',
  '--padding-left': 'var(--space_demo-course-inset)',
  '--gap': 3,
  '--position': 'relative',
  '--overflow': 'hidden',
  '--color': 'var(--color_paper)',
  '--background-color': 'var(--color_tile)',
  '--border': 'var(--border_panel)',
  '--border-radius': 'var(--radius_xl)',
  '--box-shadow': '0 0.5rem 1.5rem #060c1626',
})

const courseCopy = css.compose({
  '--padding-block': 4,
  '--display': 'grid',
  '--gap': 2.5,
  '--min-width': '0',
  '--position': 'relative',
  '--z-index': 1,
})

const courseLabel = css.compose({
  '--color': 'var(--color_peach)',
  '--font-size': 'var(--font-size_sm)',
  '--small-card_font-size': 'var(--font-size_xs)',
  '--font-weight': 'var(--weight_medium)',
  '--line-height': 'var(--leading_tight)',
})

const courseDetail = css.compose({
  '--font-size': 'var(--font-size_base)',
  '--small-card_font-size': 'var(--font-size_sm)',
  '--tiny-card_font-size': 'var(--font-size_xs)',
  '--letter-spacing': 'var(--tracking_copy)',
  '--line-height': 'var(--leading_tight)',
  '--color': 'var(--color_dim)',
})

const lessonTitle = css.compose({
  '--font-size': 'var(--fluid-text-size-clamp_sm-lg)',
  '--tablet_preview-width': 'var(--size_demo-stacked-preview)',
  '--margin': '0',
  '--font-weight': 'var(--weight_semibold)',
  '--line-height': 'var(--leading_none)',
  '--letter-spacing': 'var(--tracking_title)',
})

const lessonCrane = css.compose({
  '--transform': 'scaleX(-1)',
  '--flex': '1 0 24%',
  '--width': '0',
  '--max-width': 'min(28cqw,9.5rem)',
  '--margin-right': 'var(--space_demo-course-inset)',
  '--filter': 'drop-shadow(0 0.375rem 0.25rem #110d2538)',
})

function ResetButton(props: TokenamiStyle<ComponentProps<'button'>>) {
  const [className, style] = resetButton(props)
  const [resetIconCn, resetIconSx] = resetIcon()

  return (
    <button {...props} type="button" className={className} style={style}>
      <svg
        className={resetIconCn}
        style={resetIconSx}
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
  )
}

const resetIcon = css.compose({ '--width': '1rem', '--height': '1rem' })

const resetButton = css.compose({
  '--background': 'var(--color_demo-reset)',
  '--border': 'var(--border_demo-overlay)',
  '--font-weight': 'var(--weight_medium)',
  '--font-size': 'var(--font-size_sm)',
  '--position': 'absolute',
  '--display': 'inline-flex',
  '--align-items': 'center',
  '--justify-content': 'center',
  '--color': 'var(--color_paper)',
  '--text-decoration': 'none',
  '--gap': 1.75,
  '--font-family': 'var(--font_sans)',
  '--padding-block': 1.75,
  '--padding-inline': 3,
  '--border-radius': 'var(--radius_md)',
  '--z-index': '1',
  '--right': '0.875rem',
  '--top': '0.875rem',
  '--box-shadow': '0 0.125rem 0.5rem #11072426',
  '--backdrop-filter': 'blur(0.625rem)',
  '--disabled_cursor': 'default',
  '--disabled_background': 'var(--color_demo-reset-muted)',
  '--hover_background': 'var(--color_panel)',
  '--hover_border-color': 'var(--color_overlay-hover)',
  '--small-phone_top': '0.5625rem',
  '--small-phone_right': '0.5625rem',
  '--small-phone_font-size': 'var(--font-size_xs)',
  '--small-phone_gap': 1.25,
  '--small-phone_padding-block': 1.5,
  '--small-phone_padding-inline': 2.25,
})

const defaultMin = '2xl'
const defaultMax = '6xl'

function Fluid() {
  const { width, split, setSplit } = useRequiredContext(Context)
  const [min, setMin] = useState<Size>(defaultMin)
  const [max, setMax] = useState<Size>(defaultMax)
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
  const [demoHeaderCn, demoHeaderSx] = demoHeader()
  const [demoTitleCn, demoTitleSx] = demoTitle()
  const [descriptionCn, descriptionSx] = description()
  const [dragHintCn, dragHintSx] = dragHint()
  const [previewCn, previewSx] = preview()
  const [lessonTitleCn, lessonTitleSx] = lessonTitle({
    style: {
      '--fluid-text-size-min': sizes[min],
      '--fluid-text-size-max': sizes[max],
      '--preview-width': width / 4,
    },
  })
  const [lessonCraneCn, lessonCraneSx] = lessonCrane()
  const [measurementCn, measurementSx] = measurement()
  const [editorSourceCn, editorSourceSx] = editorSource()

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
      aria-labelledby="fluid-type"
    >
      <header className={demoHeaderCn} style={demoHeaderSx}>
        <h3 className={demoTitleCn} style={demoTitleSx} id="fluid-type">
          Fluid type
        </h3>
        <p className={descriptionCn} style={descriptionSx}>
          <span className={dragHintCn} style={dragHintSx}>
            Drag the divider to resize the preview.{' '}
          </span>
          Set the type range in the code.
        </p>
      </header>
      <div className={previewCn} style={previewSx}>
        <CourseCard
          label="Lesson 6"
          detail="Beginner · 12 min"
          visual={
            <img src="/orange-crane.svg" className={lessonCraneCn} style={lessonCraneSx} alt="" />
          }
        >
          <h2 ref={heading} className={lessonTitleCn} style={lessonTitleSx}>
            Paper crane
          </h2>
        </CourseCard>
        <ResetButton
          aria-label="Reset fluid type"
          disabled={min === defaultMin && max === defaultMax && split === 0.5}
          onClick={() => {
            setMin(defaultMin)
            setMax(defaultMax)
            setSplit(0.5)
          }}
        />
        <div className={measurementCn} style={measurementSx} data-readout="" aria-hidden="true">
          {width}px → {px}px
        </div>
      </div>
      <Editor file="type" name="Heading.tsx" config={<FluidConfig />}>
        <Code.Root className={editorSourceCn} style={editorSourceSx}>
          {'<'}
          <Code.Token kind="tag">h2</Code.Token>
          {' {...'}
          <Code.Token kind="call">css</Code.Token>
          {'({\n  '}
          <Code.Token kind="key">'--font-size'</Code.Token>
          {':\n  '}
          <span {...css({ '--tiny-card_display': 'none' })}>{'  '}</span>
          <Code.Token kind="string">'var(--fluid-text-size-clamp_sm-lg)'</Code.Token>
          {',\n  '}
          <Code.Token kind="key">'--fluid-text-size-min'</Code.Token>
          {':\n    '}
          <Code.Token kind="string">
            'var(--fluid-text-size_
            <Pick
              label="Minimum size token"
              options={sizes}
              value={min}
              change={setMin}
              disabled={(i) => i >= Object.keys(sizes).indexOf(max)}
            />
            )'
          </Code.Token>
          {',\n  '}
          <Code.Token kind="key">'--fluid-text-size-max'</Code.Token>
          {':\n    '}
          <Code.Token kind="string">
            'var(--fluid-text-size_
            <Pick
              label="Maximum size token"
              options={sizes}
              value={max}
              change={setMax}
              disabled={(i) => i <= Object.keys(sizes).indexOf(min)}
            />
            )'
          </Code.Token>
          {',\n})}>\n  Paper crane\n</'}
          <Code.Token kind="tag">h2</Code.Token>
          {'>'}
        </Code.Root>
      </Editor>
    </Panel>
  )
}

const demoHeader = css.compose({
  '--gap': 5.5,
  '--margin': '0',
  '--padding': 'var(--space_demo-header-inset)',
  '--desktop_container-type': 'inline-size',
  '--desktop_padding': 'var(--space_demo-header-inset-desktop)',
})

const demoTitle = css.compose({
  '--font-size': 'var(--font-size_2xl)',
  '--margin': '0',
  '--padding-block': 0,
  '--padding-inline': 0,
  '--letter-spacing': 'var(--tracking_snug)',
  '--font-weight': 'var(--weight_medium)',
  '--display': 'flex',
  '--line-height': 'var(--leading_tight)',
  '--align-items': 'center',
  '--flex-wrap': 'wrap',
  '--justify-content': 'space-between',
  '--gap': 3,
})

const description = css.compose({
  '--margin': '0.4375rem 0 0',
  '--color': 'var(--color_dim)',
  '--font-size': 'var(--font-size_caption)',
  '--letter-spacing': 'var(--tracking_copy)',
  '--max-width': '52.8125rem',
  '--text-wrap': 'pretty',
  '--small-card_font-size': 'var(--font-size_sm)',
  '--small-card_letter-spacing': 'var(--tracking_button)',
})

const dragHint = css.compose({ '--display': 'none', '--desktop_display': 'inline' })

const preview = css.compose({
  '--display': 'grid',
  '--place-items': 'center',
  '--background': 'var(--gradient_demo-sky)',
  '--position': 'relative',
  '--isolation': 'isolate',
  '--box-shadow': '0 0.0625rem var(--color_line),0 -0.0625rem var(--color_line)',
  '--container-type': 'inline-size',
  '--padding-top': 4,
  '--tablet_min-height': 'clamp(17rem,56vw,22rem)',
})

const measurement = css.compose({
  '--display': 'none',
  '--desktop_display': 'block',
  '--desktop_position': 'absolute',
  '--desktop_top': '0.875rem',
  '--desktop_left': '0.875rem',
  '--desktop_border-radius': 'var(--radius_sm)',
  '--desktop_padding-block': 2,
  '--desktop_padding-inline': 2.75,
  '--desktop_background': 'var(--color_demo-readout)',
  '--desktop_border': 'var(--border_demo-overlay)',
  '--desktop_color': 'var(--color_paper)',
  '--font-family': 'var(--font_mono)',
  '--font-size': 'var(--font-size_xs)',
  '--line-height': 'var(--leading_snug)',
  '--desktop_opacity': '0',
  '--desktop_resizing_opacity': '1',
  '--desktop_pointer-events': 'none',
})

const editorSource = css.compose({
  '--padding': 'var(--space_demo-code-inset)',
  '--background': 'var(--gradient_none)',
  '--border': 'var(--border_none)',
  '--border-radius': 'var(--radius_square)',
  '--min-height': '0',
  '--desktop_padding': 'var(--space_demo-code-inset-desktop)',
  '--tablet_padding': 'var(--space_demo-alias-code-inset-stack)',
  '--small-phone_padding-inline': 'var(--space_demo-compact-inset)',
})

function Gradient() {
  const [palette, setPalette] = useState(defaults)
  const [active, setActive] = useState<Stop>()
  const reset = () => {
    setPalette(defaults)
    setActive(undefined)
  }
  const [demoHeaderCn, demoHeaderSx] = demoHeader()
  const [demoTitleCn, demoTitleSx] = demoTitle()
  const [descriptionCn, descriptionSx] = description()
  const [previewCn, previewSx] = preview()
  const [courseTitleCn, courseTitleSx] = courseTitle()
  const [progressCn, progressSx] = progress({
    style: {
      '--gradient-from': colors[palette.from],
      '--gradient-via': colors[palette.via],
      '--gradient-to': colors[palette.to],
    },
  })
  const [percentCn, percentSx] = percent()
  const [editorSourceCn, editorSourceSx] = editorSource()
  const [highlightCn, highlightSx] = configHighlight()
  const highlight = { className: highlightCn, style: highlightSx }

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
      aria-labelledby="gradient-stops"
    >
      <header className={demoHeaderCn} style={demoHeaderSx}>
        <h3 className={demoTitleCn} style={demoTitleSx} id="gradient-stops">
          Gradient stops
        </h3>
        <p className={descriptionCn} style={descriptionSx}>
          Choose a colour for each stop in the code.
        </p>
      </header>
      <div className={previewCn} style={previewSx}>
        <CourseCard
          label="Course progress"
          detail="6 of 8 lessons"
          visual={
            <div className={progressCn} style={progressSx}>
              <span className={percentCn} style={percentSx}>
                75%
              </span>
            </div>
          }
        >
          <h2 className={courseTitleCn} style={courseTitleSx}>
            Paper garden
          </h2>
        </CourseCard>
        <ResetButton
          disabled={stops.every((k) => palette[k] === defaults[k])}
          onClick={reset}
          aria-label="Reset gradient colours"
        />
      </div>
      <Editor
        name="Progress.tsx"
        file="progress"
        config={
          <Code.Root className={editorSourceCn} style={editorSourceSx}>
            <ConfigCode hasTheme>
              <Code.Token kind="property">customProperties</Code.Token>
              {': {\n'}
              {stops.map((k) => (
                <span key={k} {...(active === k && highlight)}>
                  {"    'gradient-" + k + "': ["}
                  <Code.Token kind="string">'color'</Code.Token>
                  {'],\n'}
                </span>
              ))}
              {'  },\n  '}
              <Code.Token kind="property">theme</Code.Token>
              {': {\n    '}
              <Code.Token kind="property">color</Code.Token>
              {': {\n'}
              {Object.entries(gradientColors).map(([name, value]) => (
                <Fragment key={name}>
                  {'      '}
                  <span {...(active && name === palette[active] && highlight)}>
                    <Code.Token kind="property">{name}</Code.Token>
                    {': '}
                    <Code.Token kind="string">'{value}'</Code.Token>,
                  </span>{' '}
                  <ColorChip color={colors[name as Color]} />
                  {'\n'}
                </Fragment>
              ))}
              {'    },\n    '}
              <Code.Token kind="property">gradient</Code.Token>
              {': {\n      '}
              <Code.Token kind="property">radial</Code.Token>
              {': '}
              <Code.Token kind="string">
                {'`' + radialGradient.replaceAll('\n', '\n        ') + '`'}
              </Code.Token>
              {',\n    },\n  },\n  '}
              <Code.Token kind="property">properties</Code.Token>
              {': {'}
              <span
                {...css({
                  '--small-card_after_content': "'\\A  '",
                })}
              >
                {' '}
              </span>
              <Code.Token kind="string">'background-image'</Code.Token>
              {': ['}
              <Code.Token kind="string">'gradient'</Code.Token>
              {'] }'}
            </ConfigCode>
          </Code.Root>
        }
      >
        <Code.Root className={editorSourceCn} style={editorSourceSx}>
          {'<'}
          <Code.Token kind="tag">div</Code.Token>
          {' {...'}
          <Code.Token kind="call">css</Code.Token>
          {'({\n  '}
          <Code.Token kind="key">'--background-image'</Code.Token>:
          <span
            {...css({
              '--tiny-card_after_content': "'\\A    '",
            })}
          >
            {' '}
          </span>
          <Code.Token kind="string">'var(--gradient_radial)'</Code.Token>
          {',\n'}
          {stops.map((k) => (
            <Fragment key={k}>
              {'  '}
              <Code.Token kind="key">'--gradient-{k}'</Code.Token>
              {':\n    '}
              <Code.Token kind="string">
                'var(--color_
                <Pick
                  label={k + ' colour token'}
                  value={palette[k]}
                  chip={colors[palette[k]]}
                  options={colors}
                  change={(value) => {
                    setPalette({ ...palette, [k]: value })
                    setActive(k)
                  }}
                />
                )'
              </Code.Token>
              {',\n'}
            </Fragment>
          ))}
          {'})} />'}
        </Code.Root>
      </Editor>
    </Panel>
  )
}

const configHighlight = css.compose({
  '--display': 'inline-block',
  '--background': 'var(--color_soft)',
  '--box-shadow': '-0.1875rem 0 var(--color_coral)',
  '--padding-block': 0,
  '--padding-inline': 2.25,
  '--margin': '0 -0.5625rem',
  '--border-radius': 'var(--radius_demo-change)',
})

const courseTitle = css.compose({
  '--margin': '0',
  '--font-size': 'var(--font-size_demo-course)',
  '--line-height': 'var(--leading_none)',
  '--letter-spacing': 'var(--tracking_title)',
  '--font-weight': 'var(--weight_semibold)',
})

const progress = css.compose({
  '--margin-right': 'var(--space_demo-course-inset)',
  '--display': 'grid',
  '--place-items': 'center',
  '--width': 'clamp(4.75rem,22cqw,8rem)',
  '--aspect-ratio': '1',
  '--flex-shrink': '0',
  '--border-radius': 'var(--radius_round)',
  '--background-color': 'var(--color_line)',
  '--background-image': 'var(--gradient_radial)',
})

const percent = css.compose({
  '--display': 'grid',
  '--place-items': 'center',
  '--width': '78%',
  '--aspect-ratio': '1',
  '--border-radius': 'var(--radius_round)',
  '--background-color': 'var(--color_tile)',
  '--font-size': 'var(--font-size_demo-percent)',
  '--font-weight': 'var(--weight_semibold)',
  '--letter-spacing': 'var(--tracking_title)',
})

const Context = createContext<{
  split: number
  setSplit: (split: number) => void
  width: number
} | null>(null)

export function Properties({ children }: { children: ReactNode }) {
  const [split, setSplit] = useState(0.5)
  const width = Math.round(640 + 384 * split)
  const available = '100% - 2.375rem'
  const min = 'max(19.375rem, (100% - 2.375rem) * 0.3)'
  const left = `calc(${min} + ${split} * (${available} - 2 * ${min}))`
  const [propertiesHeaderCn, propertiesHeaderSx] = propertiesHeader()
  const [panelsCn, panelsStyle] = panels({
    style: { '--desktop_grid-template-columns': left + ' 2.375rem 1fr' },
  })

  return (
    <Demo.Root
      id="custom-properties"
      aria-labelledby="theme-properties"
      style={{
        '--padding': 'var(--space_demo-panel-inset)',
        '--padding-block': 'var(--space_demo-properties-block)',
      }}
    >
      <header className={propertiesHeaderCn} style={propertiesHeaderSx}>
        <Demo.Title id="theme-properties">Connect custom properties to your theme</Demo.Title>
        <Demo.Description
          style={{
            '--margin': '0.9375rem auto 0',
            '--max-width': '50em',
            '--tablet_margin-inline': '0',
          }}
        >
          Define your own custom properties in <Code.Mention>tokenami.config.ts</Code.Mention> to
          control which theme tokens they accept. Here we use them to set the font size range and
          the colour of each gradient stop.
        </Demo.Description>
      </header>
      <div data-resizable="" className={panelsCn} style={panelsStyle}>
        <Context.Provider value={{ split, setSplit, width }}>{children}</Context.Provider>{' '}
      </div>
    </Demo.Root>
  )
}

const propertiesHeader = css.compose({
  '--gap': 5.5,
  '--text-align': 'center',
  '--max-width': '68.75rem',
  '--margin': 'auto',
  '--tablet_text-align': 'left',
})

const panels = css.compose({
  '--display': 'grid',
  '--grid-template-columns': 'repeat(2,minmax(0,1fr))',
  '--gap': 5.5,
  '--margin-top': 'var(--space_demo-cards)',
  '--align-items': 'start',
  '--position': 'relative',
  '--isolation': 'isolate',
  '--desktop_grid-template-rows': 'auto clamp(19rem,27.15vw,24.4375rem) auto',
  '--desktop_gap': 0,
  '--desktop_dragging_user-select': 'none',
  '--desktop_dragging_cursor': 'col-resize',
  '--tablet_grid-template-columns': '100%',
  '--tablet_gap': 6,
  '--tablet_max-width': '40rem',
  '--tablet_margin-inline': 'auto',
})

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
  const [dividerCn, dividerSx] = divider()
  const [gripCn, gripSx] = grip()
  const [gripIconCn, gripIconSx] = gripIcon()

  return (
    <div
      className={dividerCn}
      style={dividerSx}
      role="separator"
      data-resize-handle=""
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
      <span className={gripCn} style={gripSx} aria-hidden="true">
        <svg
          className={gripIconCn}
          style={gripIconSx}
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

const divider = css.compose({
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
  '--desktop_outline': 'var(--border_none)',
  '--desktop_z-index': '2',
  '--desktop_before_content': "''",
  '--desktop_before_position': 'absolute',
  '--desktop_before_inset': '0 auto',
  '--desktop_before_width': '0.0625rem',
  '--desktop_before_background': 'var(--gradient_demo-divider)',
  '--desktop_handle_color': 'var(--color_night)',
  '--desktop_handle_background': 'var(--color_coral)',
  '--desktop_handle_border-color': 'var(--color_peach)',
})

const grip = css.compose({
  '--desktop_focus-handle_outline': 'var(--border_focus)',
  '--desktop_focus-handle_outline-offset': '0.1875rem',
  '--desktop_position': 'relative',
  '--desktop_display': 'grid',
  '--desktop_place-items': 'center',
  '--desktop_width': '2rem',
  '--desktop_height': '3rem',
  '--desktop_border-radius': 'var(--radius_lg)',
  '--desktop_border': 'var(--border_demo-control)',
  '--desktop_color': 'var(--color_peach)',
  '--desktop_background': 'var(--color_tile)',
  '--desktop_box-shadow': '0 0.1875rem 0.75rem #080b164d',
})

const gripIcon = css.compose({ '--desktop_width': '1.625rem', '--desktop_height': '1.625rem' })

export { Properties as Root, Fluid, Divider, Gradient }
function FluidConfig() {
  const [editorSourceCn, editorSourceSx] = editorSource()

  return (
    <Code.Root className={editorSourceCn} style={editorSourceSx}>
      <ConfigCode hasTheme>
        <Code.Token kind="property">{'customProperties'}</Code.Token>
        {': {\n    '}
        <Code.Token kind="key">{"'fluid-text-size-min'"}</Code.Token>
        {': ['}
        <Code.Token kind="string">{"'fluid-text-size'"}</Code.Token>
        {'],\n    '}
        <Code.Token kind="key">{"'fluid-text-size-max'"}</Code.Token>
        {': ['}
        <Code.Token kind="string">{"'fluid-text-size'"}</Code.Token>
        {'],\n  },\n  '}
        <Code.Token kind="property">{'properties'}</Code.Token>
        {': {\n    '}
        <Code.Token kind="key">{"'font-size'"}</Code.Token>
        {': ['}
        <Code.Token kind="string">{"'fluid-text-size-clamp'"}</Code.Token>
        {'],\n  },\n  '}
        <Code.Token kind="property">{'theme'}</Code.Token>
        {': {\n    '}
        <Code.Token kind="key">{"'fluid-text-size'"}</Code.Token>
        {': {\n      '}
        <Code.Token kind="string">{"'xl'"}</Code.Token>
        {': 1.25, '}
        <Code.Token kind="string">{"'2xl'"}</Code.Token>
        {': 1.5, '}
        <Code.Token kind="string">{"'3xl'"}</Code.Token>
        {': 1.875,\n      '}
        <Code.Token kind="string">{"'4xl'"}</Code.Token>
        {': 2.25, '}
        <Code.Token kind="string">{"'5xl'"}</Code.Token>
        {': 3, '}
        <Code.Token kind="string">{"'6xl'"}</Code.Token>
        {': 3.75,\n    },\n    '}
        <Code.Token kind="key">{"'fluid-text-size-clamp'"}</Code.Token>
        {': {\n      '}
        <Code.Token kind="string">{"'sm-lg'"}</Code.Token>
        {': '}
        <Code.Token kind="string">
          {
            '`clamp(\n        var(--fluid-text-size-min) * 1rem,\n        var(--fluid-text-size-min) * 1rem +\n          (var(--fluid-text-size-max) - var(--fluid-text-size-min)) *\n          (var(--preview-width) - 40rem) / 24,\n        var(--fluid-text-size-max) * 1rem\n      )`'
          }
        </Code.Token>
        {',\n    },\n  },'}
      </ConfigCode>
    </Code.Root>
  )
}
