'use client'
import * as Code from './code'
import * as Demo from './demo'
import * as Switch from './switch'
import { ConfigCode } from './config-code'
import { createContext } from 'react'
import { useRequiredContext } from './use-required-context'
import { useState } from 'react'
import { css } from '@/css'
import { Panel } from './panel'
import { pressedProps } from './pressed-props'

const Context = createContext<{
  rtl: boolean
  setRtl: (rtl: boolean) => void
  logical: boolean
  setLogical: (logical: boolean) => void
} | null>(null)

export function Aliases({ children }: { children: React.ReactNode }) {
  const [rtl, setRtl] = useState(true)
  const [logical, setLogical] = useState(true)
  return (
    <Demo.Root
      id="aliases"
      aria-labelledby="property-aliases"
      style={{ '--padding': 'var(--space_demo-panel-inset)' }}
    >
      <header {...css({ '--gap': 5.5, '--margin-bottom': 'clamp(1.75rem,3.3vw,3rem)' })}>
        <Demo.Title id="property-aliases">Define your own property aliases</Demo.Title>
        <Demo.Description style={{ '--max-width': '59.375rem' }}>
          Give one or more CSS properties a shorthand, or remap a name your components already use.
          Here, <Code.Mention>--padding-left</Code.Mention> maps to{' '}
          <Code.Mention>padding-inline-start</Code.Mention> so spacing follows the text direction.
        </Demo.Description>
      </header>
      <Panel
        style={{
          '--display': 'grid',
          '--container-type': 'inline-size',
          '--grid-template-columns': '55% 45%',
          '--tablet_grid-template-columns': '100%',
        }}
      >
        <Context.Provider value={{ rtl, setRtl, logical, setLogical }}>
          {children}
        </Context.Provider>{' '}
      </Panel>
    </Demo.Root>
  )
}

function AliasEditor() {
  const { logical, setLogical } = useRequiredContext(Context)
  const [editorPaneCn, editorPaneSx] = editorPane()
  const [sourcePanelCn, sourcePanelSx] = sourcePanel()
  const [editorHeaderCn, editorHeaderSx] = editorHeader()
  const [fileIconCn, fileIconSx] = fileIcon()
  const [configSourceCn, configSourceSx] = configSource()
  const [lessonHeaderCn, lessonHeaderSx] = lessonHeader()
  const [lessonIconCn, lessonIconSx] = lessonIcon()
  const [lessonSourceCn, lessonSourceSx] = lessonSource()

  return (
    <div className={editorPaneCn} style={editorPaneSx}>
      <div className={sourcePanelCn} style={sourcePanelSx}>
        <div className={editorHeaderCn} style={editorHeaderSx}>
          <span className={fileIconCn} style={fileIconSx} aria-hidden="true">
            {'{}'}
          </span>
          tokenami.config.ts
        </div>
        <Switch.Root
          style={{
            '--font-size': 'var(--font-size_sm)',
            '--font-weight': 'var(--weight_medium)',
            '--color': 'var(--color_dim)',
            '--compact_font-size': 'var(--font-size_xs)',
            '--small-phone_font-size': 'var(--font-size_xs)',
            '--compact_gap': 1.5,
            '--tiny-card_gap': 1,
          }}
        >
          <Switch.Input checked={logical} onChange={(e) => setLogical(e.target.checked)} />
          Logical alias
        </Switch.Root>
      </div>
      <Code.Root
        className={configSourceCn}
        style={configSourceSx}
        aria-label="Tokenami alias configuration"
      >
        <ConfigCode>
          <Code.Token kind="property">{'aliases'}</Code.Token>
          {': {\n'}
          {logical ? (
            <Code.Line
              highlighted
              style={{
                '--display': 'inline-block',
                '--box-shadow': '-0.1875rem 0 var(--color_prop)',
                '--padding-block': 0,
                '--padding-inline': 2.25,
                '--margin': '0 -0.5625rem',
                '--border-radius': 'var(--radius_demo-change)',
                '--small-phone_padding-inline': 1.25,
                '--small-phone_margin-inline': '-0.3125rem',
              }}
            >
              {'    '}
              <Code.Token kind="key">{"'padding-left'"}</Code.Token>
              {': ['}
              <Code.Token kind="string" style={{ '--tiny-card_before_content': "'\\A  '" }}>
                {"'padding-inline-start'"}
              </Code.Token>
              {'],'}
            </Code.Line>
          ) : (
            <small {...css({ '--color': 'var(--color_muted)', '--font-size': 'inherit' })}>
              {'    // No aliases'}
            </small>
          )}
          {'\n  },'}
        </ConfigCode>
      </Code.Root>
      <div className={lessonHeaderCn} style={lessonHeaderSx}>
        <span className={lessonIconCn} style={lessonIconSx} aria-hidden="true">
          &lt;/&gt;
        </span>{' '}
        Lesson.tsx
      </div>
      <Code.Root className={lessonSourceCn} style={lessonSourceSx} aria-label="Lesson component">
        {'<'}
        <Code.Token kind="tag">div</Code.Token>{' '}
        <Code.Token kind="property" style={{ '--small-phone_before_content': "'\\A  '" }}>
          {'{...'}
        </Code.Token>
        <Code.Token kind="call">{'css'}</Code.Token>
        {'({ '}
        <Code.Token kind="key">{"'--padding-left'"}</Code.Token>
        {': '}
        <Code.Token kind="number" style={{ '--color': 'var(--color_keyword)' }}>
          6
        </Code.Token>
        {' })}>\n  <'}
        <Code.Token kind="tag">h3</Code.Token>
        {'>{title}</'}
        <Code.Token kind="tag">h3</Code.Token>
        {'>\n  <'}
        <Code.Token kind="tag">p</Code.Token>
        {'>{difficulty} · {folds}</'}
        <Code.Token kind="tag">p</Code.Token>
        {'>\n</'}
        <Code.Token kind="tag">div</Code.Token>
        {'>'}
      </Code.Root>
    </div>
  )
}

const editorPane = css.compose({
  '--border-right': 'var(--border_panel)',
  '--background': 'var(--color_panel)',
  '--min-width': '0',
  '--tablet_border': 'var(--border_none)',
})

const sourcePanel = css.compose({
  '--height': '4.25rem',
  '--padding-inline': 'var(--space_demo-fluid-inset)',
  '--background': 'var(--color_panel)',
  '--justify-content': 'space-between',
  '--font-size': 'var(--font-size_base)',
  '--font-weight': 'var(--weight_medium)',
  '--letter-spacing': 'var(--tracking_nav)',
  '--border-bottom': 'var(--border_panel)',
  '--display': 'flex',
  '--align-items': 'center',
  '--gap': 3,
  '--compact_font-size': 'var(--font-size_sm)',
  '--compact_gap': 1.5,
  '--tablet_height': '3.75rem',
  '--small-phone_font-size': 'var(--font-size_sm)',
  '--small-phone_padding-inline': 3,
  '--small-phone_padding-block': 2.5,
  '--small-phone_height': 'auto',
  '--small-phone_min-height': '3.75rem',
  '--small-phone_flex-wrap': 'wrap',
  '--tiny-card_font-size': 'var(--font-size_xs)',
})

const editorHeader = css.compose({
  '--display': 'flex',
  '--align-items': 'center',
  '--gap': 3,
  '--compact_gap': 1.5,
  '--tablet_gap': 1.75,
})

const fileIcon = css.compose({
  '--letter-spacing': 'var(--tracking_nav)',
  '--compact_font-size': 'var(--font-size_sm)',
  '--small-phone_font-size': 'var(--font-size_sm)',
  '--tiny-card_font-size': 'var(--font-size_xs)',
  '--font-family': 'var(--font_mono)',
  '--font-size': 'var(--font-size_lg)',
  '--font-weight': 'var(--weight_semibold)',
  '--color': 'var(--color_demo-angle)',
  '--small-phone_display': 'none',
})

const configSource = css.compose({
  '--padding': 'var(--space_demo-alias-code-inset)',
  '--background': 'var(--gradient_none)',
  '--border': 'var(--border_none)',
  '--border-radius': 'var(--radius_square)',
  '--min-height': 'auto',
  '--tablet_padding': 'var(--space_demo-alias-code-inset-stack)',
  '--tiny-card_min-height': 'calc(4lh + 2.3125rem)',
})

const lessonHeader = css.compose({
  '--border-top': 'var(--border_panel)',
  '--padding': 'var(--space_demo-file-inset)',
  '--font-size': 'var(--font-size_base)',
  '--font-weight': 'var(--weight_medium)',
  '--display': 'flex',
  '--align-items': 'center',
  '--gap': 3,
  '--tablet_padding': 'var(--space_demo-file-inset-stack)',
})

const lessonIcon = css.compose({
  '--font-family': 'var(--font_mono)',
  '--font-size': 'var(--font-size_lg)',
  '--font-weight': 'var(--weight_semibold)',
  '--color': 'var(--color_demo-angle)',
})

const lessonSource = css.compose({
  '--padding': 'var(--space_demo-alias-code-inset)',
  '--background': 'var(--gradient_none)',
  '--border': 'var(--border_none)',
  '--border-radius': 'var(--radius_square)',
  '--min-height': 'auto',
  '--tablet_padding': 'var(--space_demo-alias-code-inset-stack)',
})

function AliasPreview() {
  const { rtl, setRtl, logical } = useRequiredContext(Context)
  const flip = rtl && logical
  const [previewPaneCn, previewPaneSx] = previewPane()
  const [sourcePanelCn, sourcePanelSx] = sourcePanel()
  const [previewHeaderCn, previewHeaderSx] = previewHeader()
  const [liveDotCn, liveDotSx] = liveDot()
  const [languagesCn, languagesSx] = languages()
  const [languageButtonCn, languageButtonSx] = languageButton()
  const [canvasCn, canvasSx] = canvas()
  const [cardContainerCn, cardContainerSx] = cardContainer()
  const [cardCn, cardSx] = card()
  const [catCn, catSx] = cat()
  const [lessonCn, lessonStyle] = lesson({
    style: logical ? { '--padding-left': 6 } : { '--padding': 'var(--space_demo-physical)' },
  })
  const [lessonTitleCn, lessonTitleSx] = lessonTitle({ rtl })
  const [lessonDetailsCn, lessonDetailsSx] = lessonDetails()
  const [paddingMarkerCn, paddingMarkerSx] = paddingMarker({ flip })
  const [captionCn, captionSx] = caption()
  const [directionCn, directionSx] = direction()

  return (
    <div className={previewPaneCn} style={previewPaneSx}>
      <div className={sourcePanelCn} style={sourcePanelSx}>
        <div className={previewHeaderCn} style={previewHeaderSx}>
          <i className={liveDotCn} style={liveDotSx}></i>
          Live preview
        </div>
        <div className={languagesCn} style={languagesSx} role="group" aria-label="Lesson language">
          <button
            className={languageButtonCn}
            style={languageButtonSx}
            type="button"
            {...pressedProps(rtl)}
            onClick={() => setRtl(true)}
            lang="ar"
            dir="rtl"
            aria-label="Arabic"
          >
            العربية
          </button>
          <button
            className={languageButtonCn}
            style={languageButtonSx}
            type="button"
            {...pressedProps(!rtl)}
            onClick={() => setRtl(false)}
          >
            English
          </button>
        </div>
      </div>
      <div className={canvasCn} style={canvasSx}>
        <div className={cardContainerCn} style={cardContainerSx}>
          <div
            dir={rtl ? 'rtl' : 'ltr'}
            lang={rtl ? 'ar' : 'en-GB'}
            className={cardCn}
            style={cardSx}
          >
            <img alt="" src="/variant-cat.svg" className={catCn} style={catSx} />
            <div className={lessonCn} style={lessonStyle}>
              <h3 className={lessonTitleCn} style={lessonTitleSx}>
                {rtl ? 'قط ورقي' : 'Paper cat'}
              </h3>
              <p className={lessonDetailsCn} style={lessonDetailsSx}>
                {rtl ? 'سهل · ١٢ طيّة' : 'Easy · 12 folds'}
              </p>
              <div aria-hidden="true" className={paddingMarkerCn} style={paddingMarkerSx} />
            </div>
          </div>
        </div>
        <div className={captionCn} style={captionSx} aria-live="polite">
          <Code.Inline className={directionCn} style={directionSx}>
            dir="{rtl ? 'rtl' : 'ltr'}"
          </Code.Inline>
          <span aria-hidden="true">→</span>
          <span>1.5rem on the {flip ? 'right' : 'left'}</span>
        </div>
      </div>
    </div>
  )
}

const previewPane = css.compose({
  '--display': 'flex',
  '--flex-direction': 'column',
  '--min-width': '0',
  '--tablet_border-top': 'var(--border_demo-divider)',
})

const previewHeader = css.compose({
  '--display': 'flex',
  '--align-items': 'center',
  '--gap': 3,
  '--compact_gap': 1.5,
  '--tablet_gap': 1.75,
})

const liveDot = css.compose({
  '--width': '0.5rem',
  '--height': '0.5rem',
  '--border-radius': 'var(--radius_round)',
  '--background': 'var(--color_mint)',
})

const languages = css.compose({
  '--display': 'flex',
  '--align-items': 'center',
  '--gap': 0.25,
  '--padding-block': 0.75,
  '--padding-inline': 0.75,
  '--border': 'var(--border_panel)',
  '--border-radius': 'var(--radius_language-group)',
  '--background': 'var(--color_night)',
  '--compact_gap': 1.5,
  '--tablet_gap': 1.75,
})

const languageButton = css.compose({
  '--letter-spacing': 'var(--tracking_nav)',
  '--background': 'var(--color_clear)',
  '--border': 'var(--border_none)',
  '--font-weight': 'var(--weight_medium)',
  '--font-size': 'var(--font-size_sm)',
  '--position': 'static',
  '--display': 'inline-flex',
  '--align-items': 'center',
  '--justify-content': 'center',
  '--color': 'var(--color_dim)',
  '--text-decoration': 'none',
  '--gap': 2.25,
  '--padding-block': 1.5,
  '--padding-inline': 3.5,
  '--border-radius': 'var(--radius_xs)',
  '--min-width': '4.875rem',
  '--line-height': 'var(--leading_snug)',
  '--pressed_background': 'var(--color_soft)',
  '--pressed_border-color': 'var(--color_edge-coral)',
  '--pressed_color': 'var(--color_peach)',
  '--pressed_box-shadow': 'inset 0 0 0 0.0625rem var(--color_edge-coral)',
  '--hover_background': 'var(--color_hover)',
  '--small-phone_min-width': '3.75rem',
  '--compact_min-width': '3.75rem',
  '--compact_padding-block': 1.25,
  '--compact_padding-inline': 2.25,
  '--small-phone_font-size': 'var(--font-size_xs)',
  '--tiny-card_padding-inline': 1.75,
})

const canvas = css.compose({
  '--padding-block': 11.5,
  '--small-phone_padding-block': 7.5,
  '--display': 'flex',
  '--flex-direction': 'column',
  '--align-items': 'center',
  '--justify-content': 'center',
  '--flex': 1,
  '--gap': 6.5,
  '--padding': 'var(--space_demo-canvas)',
  '--tablet_padding': 'var(--space_demo-canvas-small)',
  '--background': 'var(--gradient_demo-sky)',
})

const cardContainer = css.compose({
  '--width': 'min(100%,24.5rem)',
  '--container-type': 'inline-size',
})

const card = css.compose({
  '--display': 'flex',
  '--align-items': 'center',
  '--justify-content': 'center',
  '--padding': 'var(--space_demo-lesson)',
  '--border-radius': 'var(--radius_xl)',
  '--background': 'var(--color_tile)',
  '--color': 'var(--color_paper)',
  '--box-shadow': 'inset 0 0 0 0.0625rem #ffffff20,0 0.3125rem 0.625rem #060c161f',
  '--position': 'relative',
})

const cat = css.compose({
  '--width': '26%',
  '--border-radius': 'var(--radius_round)',
  '--box-shadow': '0 0.1875rem 0.4375rem #672d411f',
})
const lesson = css.compose({
  '--position': 'relative',
  '--display': 'grid',
  '--gap': 0.75,
  '--white-space': 'nowrap',
  '--line-height': 'var(--leading_snug)',
})

const lessonTitle = css.compose({
  '--letter-spacing': 'var(--tracking_demo-lesson)',
  variants: { rtl: { true: { '--letter-spacing': 'var(--tracking_normal)' } } },
  '--tablet_padding-block': 4.5,
  '--tablet_padding-inline': 4.5,
  '--display': 'block',
  '--padding': 0,
  '--margin': '0',
  '--font-size': 'var(--font-size_demo-lesson)',
  '--font-weight': 'var(--weight_semibold)',
})

const lessonDetails = css.compose({
  '--max-width': '52.8125rem',
  '--text-wrap': 'pretty',
  '--margin': '0',
  '--font-size': 'var(--font-size_demo-lesson-meta)',
  '--letter-spacing': 'var(--tracking_normal)',
  '--color': 'var(--color_dim)',
})

const paddingMarker = css.compose({
  '--inset': '-0.375rem auto -0.375rem 0',
  variants: { flip: { true: { '--inset': '-0.375rem 0 -0.375rem auto' } } },
  '--position': 'absolute',
  '--background': 'var(--gradient_demo-spacing)',
  '--border-inline': 'var(--border_demo-spacing)',
  '--width': '1.5rem',
  '--pointer-events': 'none',
})

const caption = css.compose({
  '--display': 'flex',
  '--align-items': 'center',
  '--justify-content': 'center',
  '--gap': 3,
  '--font-size': 'var(--font-size_base)',
  '--color': 'var(--color_dim)',
  '--flex-wrap': 'wrap',
  '--small-phone_font-size': 'var(--font-size_sm)',
  '--small-phone_gap': 2.25,
})

const direction = css.compose({
  '--font-size': 'var(--font-size_sm)',
  '--color': 'var(--color_peach)',
  '--white-space': 'nowrap',
})

export { Aliases as Root, AliasEditor as Editor, AliasPreview as Preview }
