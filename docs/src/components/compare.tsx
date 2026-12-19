'use client'
import * as Code from './code'
import * as Demo from './demo'
import type { TokenValue } from '@/css'
import { createContext, use, useState } from 'react'
import { pressedProps } from './pressed-props'
import { css } from '@/css'

const Context = createContext(false)
export function Root({ children }: React.PropsWithChildren) {
  const [after, setAfter] = useState(false)
  const [comparisonHeaderCn, comparisonHeaderSx] = comparisonHeader()
  const [modesCn, modesSx] = modes()
  const [modeButtonCn, modeButtonSx] = modeButton()
  const [classIconCn, classIconSx] = classIcon()
  const [tokenamiIconCn, tokenamiIconSx] = tokenamiIcon()
  const [filesCn, filesSx] = files()

  return (
    <Demo.Root id="compare" aria-label="From classes to properties">
      <header className={comparisonHeaderCn} style={comparisonHeaderSx}>
        <div>
          <Demo.Title>From classes to properties</Demo.Title>
          <Demo.Description style={{ '--max-width': '32em' }}>
            This link uses a class for the hover state and <Code.Mention>--accent</Code.Mention> for
            the colour. Toggle to Tokenami to see how <Code.Mention>--hover_color</Code.Mention>{' '}
            combines both.
          </Demo.Description>
        </div>
        <div className={modesCn} style={modesSx} role="group" aria-label="Styling approach">
          <button
            className={modeButtonCn}
            style={modeButtonSx}
            {...pressedProps(!after)}
            onClick={() => setAfter(false)}
          >
            Classes
          </button>
          <span className={classIconCn} style={classIconSx} aria-hidden="true">
            →
          </span>
          <button
            className={modeButtonCn}
            style={modeButtonSx}
            {...pressedProps(after)}
            onClick={() => setAfter(true)}
          >
            <svg
              className={tokenamiIconCn}
              style={tokenamiIconSx}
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
      <div className={filesCn} style={filesSx}>
        <Context.Provider value={after}>{children}</Context.Provider>{' '}
      </div>
    </Demo.Root>
  )
}

const comparisonHeader = css.compose({
  '--position': 'relative',
  '--display': 'flex',
  '--align-items': 'center',
  '--justify-content': 'space-between',
  '--gap': 6,
  '--flex-wrap': 'wrap',
  '--margin-bottom': '2.625rem',
})

const modes = css.compose({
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
})

const modeButton = css.compose({
  '--border-radius': 'var(--radius_mode-button)',
  '--display': 'flex',
  '--align-items': 'center',
  '--justify-content': 'center',
  '--gap': 2.5,
  '--color': 'var(--color_paper)',
  '--position': 'static',
  '--font-size': 'var(--font-size_base)',
  '--font-weight': 'var(--weight_medium)',
  '--width': 'clamp(7.5rem,11.6vw,10.4375rem)',
  '--height': '3.25rem',
  '--pressed_background': 'var(--color_tile)',
  '--pressed_color': 'var(--color_dim)',
  '--pressed_box-shadow': 'inset 0 0 0 0.0625rem var(--color_line)',
  '--phone_width': '33vw',
  '--phone_height': '2.625rem',
  '--phone_font-size': 'var(--font-size_sm)',
})

const classIcon = css.compose({ '--font-size': 'var(--font-size_2xl)', '--margin': '0 0.375rem' })

const tokenamiIcon = css.compose({ '--width': '0.875rem', '--height': '1.625rem' })

const files = css.compose({
  '--display': 'grid',
  '--grid-template-columns': 'repeat(2,minmax(0,1fr))',
  '--background': 'var(--color_code)',
  '--border': 'var(--border_panel)',
  '--border-radius': 'var(--radius_panel)',
  '--overflow': 'hidden',
  '--tablet_grid-template-columns': '100%',
})

export function Intro() {
  const after = use(Context)
  const [fileHeadingCn, fileHeadingSx] = fileHeading()
  const [modeLabelCn, modeLabelSx] = modeLabel({ classes: !after })
  const [sourceBlockCn, sourceBlockSx] = sourceBlock()
  const [codeLineCn, codeLineSx] = codeLine()

  return (
    <article>
      <h3 className={fileHeadingCn} style={fileHeadingSx}>
        Intro.jsx
        <small className={modeLabelCn} style={modeLabelSx}>
          {after ? 'Tokenami' : 'Classes'}
        </small>
      </h3>
      <Code.Root className={sourceBlockCn} style={sourceBlockSx} hidden={after}>
        <Code.Line className={codeLineCn} style={codeLineSx}>
          <Code.Token kind="keyword">{'import'}</Code.Token>
          {' { '}
          <Code.Token kind="call">{'DocsLink'}</Code.Token>
          {' } '}
          <Code.Token kind="keyword">{'from'}</Code.Token>{' '}
          <Code.Token kind="string">{"'./DocsLink'"}</Code.Token>
        </Code.Line>
        <Code.Line className={codeLineCn} style={codeLineSx}></Code.Line>
        <Code.Line className={codeLineCn} style={codeLineSx}>
          <Code.Token kind="keyword">{'function'}</Code.Token>{' '}
          <Code.Token kind="call">{'Intro'}</Code.Token>
          {'({ '}
          <Code.Token kind="property">{'accent'}</Code.Token>
          {' }) {'}
        </Code.Line>
        <Code.Line className={codeLineCn} style={codeLineSx}>
          {'  '}
          <Code.Token kind="keyword">{'return'}</Code.Token>
          {' ('}
        </Code.Line>
        <Code.Line className={codeLineCn} style={codeLineSx}>
          {'    <'}
          <Code.Token kind="call">{'DocsLink'}</Code.Token>
        </Code.Line>
        <Code.Line className={codeLineCn} style={codeLineSx}>
          {'      '}
          <Code.Token kind="property">{'href'}</Code.Token>
          {'='}
          <Code.Token kind="string">{'"/docs"'}</Code.Token>
        </Code.Line>
        <Code.Line className={codeLineCn} style={codeLineSx} highlighted={after || 'previous'}>
          {'      '}
          <Code.Token kind="property">{'className'}</Code.Token>
          {'='}
          <Code.Token kind="string">{'"hover:text-(color:--accent)"'}</Code.Token>
        </Code.Line>
        <Code.Line className={codeLineCn} style={codeLineSx} highlighted={after || 'previous'}>
          {'      '}
          <Code.Token kind="property">{'style'}</Code.Token>
          {'={{ '}
          <Code.Token kind="string">{"'--accent'"}</Code.Token>
          {': '}
          <Code.Token kind="property">{'accent'}</Code.Token>
          {' }}'}
        </Code.Line>
        <Code.Line className={codeLineCn} style={codeLineSx}>
          {'    />'}
        </Code.Line>
        <Code.Line className={codeLineCn} style={codeLineSx}>
          {'  )'}
        </Code.Line>
        <Code.Line className={codeLineCn} style={codeLineSx}>
          {'}'}
        </Code.Line>
      </Code.Root>
      <Code.Root className={sourceBlockCn} style={sourceBlockSx} hidden={!after}>
        <Code.Line className={codeLineCn} style={codeLineSx}>
          <Code.Token kind="keyword">{'import'}</Code.Token>
          {' { '}
          <Code.Token kind="call">{'DocsLink'}</Code.Token>
          {' } '}
          <Code.Token kind="keyword">{'from'}</Code.Token>{' '}
          <Code.Token kind="string">{"'./DocsLink'"}</Code.Token>
        </Code.Line>
        <Code.Line className={codeLineCn} style={codeLineSx}></Code.Line>
        <Code.Line className={codeLineCn} style={codeLineSx}>
          <Code.Token kind="keyword">{'function'}</Code.Token>{' '}
          <Code.Token kind="call">{'Intro'}</Code.Token>
          {'({ '}
          <Code.Token kind="property">{'accent'}</Code.Token>
          {' }) {'}
        </Code.Line>
        <Code.Line className={codeLineCn} style={codeLineSx}>
          {'  '}
          <Code.Token kind="keyword">{'return'}</Code.Token>
          {' ('}
        </Code.Line>
        <Code.Line className={codeLineCn} style={codeLineSx}>
          {'    <'}
          <Code.Token kind="call">{'DocsLink'}</Code.Token>
        </Code.Line>
        <Code.Line className={codeLineCn} style={codeLineSx}>
          {'      '}
          <Code.Token kind="property">{'href'}</Code.Token>
          {'='}
          <Code.Token kind="string">{'"/docs"'}</Code.Token>
        </Code.Line>
        <Code.Line className={codeLineCn} style={codeLineSx} highlighted={after || 'previous'}>
          {'      '}
          <Code.Token kind="property">{'style'}</Code.Token>
          {'={{ '}
          <Code.Token kind="string">{"'--hover_color'"}</Code.Token>
          {': '}
          <Code.Token kind="property">{'accent'}</Code.Token>
          {' }}'}
        </Code.Line>
        <Code.Line className={codeLineCn} style={codeLineSx}>
          {'    />'}
        </Code.Line>
        <Code.Line className={codeLineCn} style={codeLineSx}>
          {'  )'}
        </Code.Line>
        <Code.Line className={codeLineCn} style={codeLineSx}>
          {'}'}
        </Code.Line>
      </Code.Root>
    </article>
  )
}

const fileHeading = css.compose({
  '--background': 'var(--color_panel)',
  '--display': 'flex',
  '--align-items': 'center',
  '--margin': '0',
  '--padding-block': 5,
  '--padding-inline': 6.5,
  '--border-bottom': 'var(--border_panel)',
  '--font-size': 'var(--font-size_base)',
  '--font-weight': 'var(--weight_medium)',
  '--gap': 3.5,
  '--before_content': "'</>'",
  '--before_font-family': 'var(--font_mono)',
  '--before_font-size': 'var(--font-size_lg)',
  '--before_font-weight': 'var(--weight_semibold)',
  '--before_color': 'var(--color_demo-angle)',
  '--phone_padding-block': 4,
  '--phone_padding-inline': 4,
})

const modeLabel = css.compose({
  '--margin-left': 'auto',
  '--color': 'var(--color_prop)',
  '--font-size': 'var(--font-size_sm)',
  variants: { classes: { true: { '--color': 'var(--color_peach)' } } },
})

const sourceBlock = css.compose({
  '--min-height': '13lh',
  '--padding': 'var(--space_demo-comparison-code-inset)',
  '--counter-reset': 'ln',
  '--motion_animation': 'revealCode .24s ease-out',
  '--phone_padding-block': 4,
})

const codeLine = css.compose({
  '--position': 'relative',
  '--counter-increment': 'ln',
  '--before_content': 'counter(ln)',
  '--before_white-space': 'nowrap',
  '--before_position': 'absolute',
  '--before_right': '103%',
  '--before_color': 'var(--color_demo-line-number)',
  '--before_font-size': 'var(--font-size_demo-line-number)',
  '--before_top': '0.14em',
})

export function DocsLink() {
  const after = use(Context)
  const [secondFileCn, secondFileSx] = secondFile()
  const [fileHeadingCn, fileHeadingSx] = fileHeading()
  const [modeLabelCn, modeLabelSx] = modeLabel({ classes: !after })
  const [sourceBlockCn, sourceBlockSx] = sourceBlock()
  const [codeLineCn, codeLineSx] = codeLine()

  return (
    <article className={secondFileCn} style={secondFileSx}>
      <h3 className={fileHeadingCn} style={fileHeadingSx}>
        DocsLink.jsx
        <small className={modeLabelCn} style={modeLabelSx}>
          {after ? 'Tokenami' : 'Classes'}
        </small>
      </h3>
      <Code.Root className={sourceBlockCn} style={sourceBlockSx} hidden={after}>
        <Code.Line className={codeLineCn} style={codeLineSx} highlighted={after || 'previous'}>
          <Code.Token kind="keyword">{'import'}</Code.Token>
          {' { '}
          <Code.Token kind="call">{'clsx'}</Code.Token>
          {' } '}
          <Code.Token kind="keyword">{'from'}</Code.Token>{' '}
          <Code.Token kind="string">{"'clsx'"}</Code.Token>
        </Code.Line>
        <Code.Line className={codeLineCn} style={codeLineSx}></Code.Line>
        <Code.Line className={codeLineCn} style={codeLineSx}>
          <Code.Token kind="keyword">{'export'}</Code.Token>{' '}
          <Code.Token kind="keyword">{'function'}</Code.Token>{' '}
          <Code.Token kind="call">{'DocsLink'}</Code.Token>
          {'({ '}
          <Code.Token kind="property">{'href'}</Code.Token>
          {', '}
          <Code.Token kind="property">{'className'}</Code.Token>
          {', '}
          <Code.Token kind="property">{'style'}</Code.Token>
          {' }) {'}
        </Code.Line>
        <Code.Line className={codeLineCn} style={codeLineSx}>
          {'  '}
          <Code.Token kind="keyword">{'return'}</Code.Token>
          {' ('}
        </Code.Line>
        <Code.Line className={codeLineCn} style={codeLineSx}>
          {'    <a'}
        </Code.Line>
        <Code.Line className={codeLineCn} style={codeLineSx}>
          {'      '}
          <Code.Token kind="property">{'href'}</Code.Token>
          {'={'}
          <Code.Token kind="property">{'href'}</Code.Token>
          {'}'}
        </Code.Line>
        <Code.Line className={codeLineCn} style={codeLineSx} highlighted={after || 'previous'}>
          {'      '}
          <Code.Token kind="property">{'className'}</Code.Token>
          {'={'}
          <Code.Token kind="call">{'clsx'}</Code.Token>
          {'('}
          <Code.Token kind="string">{"'inline-flex'"}</Code.Token>
          {', '}
          <Code.Token kind="property">{'className'}</Code.Token>
          {')}'}
        </Code.Line>
        <Code.Line className={codeLineCn} style={codeLineSx} highlighted={after || 'previous'}>
          {'      '}
          <Code.Token kind="property">{'style'}</Code.Token>
          {'={'}
          <Code.Token kind="property">{'style'}</Code.Token>
          {'}'}
        </Code.Line>
        <Code.Line className={codeLineCn} style={codeLineSx}>
          {'    >'}
        </Code.Line>
        <Code.Line className={codeLineCn} style={codeLineSx}>
          {'      Read the docs'}
        </Code.Line>
        <Code.Line className={codeLineCn} style={codeLineSx}>
          {'    </a>'}
        </Code.Line>
        <Code.Line className={codeLineCn} style={codeLineSx}>
          {'  )'}
        </Code.Line>
        <Code.Line className={codeLineCn} style={codeLineSx}>
          {'}'}
        </Code.Line>
      </Code.Root>
      <Code.Root className={sourceBlockCn} style={sourceBlockSx} hidden={!after}>
        <Code.Line className={codeLineCn} style={codeLineSx} highlighted={after || 'previous'}>
          <Code.Token kind="keyword">{'import'}</Code.Token>
          {' { '}
          <Code.Token kind="call">{'css'}</Code.Token>
          {' } '}
          <Code.Token kind="keyword">{'from'}</Code.Token>{' '}
          <Code.Token kind="string">{"'@/css'"}</Code.Token>
        </Code.Line>
        <Code.Line className={codeLineCn} style={codeLineSx}></Code.Line>
        <Code.Line className={codeLineCn} style={codeLineSx}>
          <Code.Token kind="keyword">{'export'}</Code.Token>{' '}
          <Code.Token kind="keyword">{'function'}</Code.Token>{' '}
          <Code.Token kind="call">{'DocsLink'}</Code.Token>
          {'({ '}
          <Code.Token kind="property">{'href'}</Code.Token>
          {', '}
          <Code.Token kind="property">{'style'}</Code.Token>
          {' }) {'}
        </Code.Line>
        <Code.Line className={codeLineCn} style={codeLineSx}>
          {'  '}
          <Code.Token kind="keyword">{'return'}</Code.Token>
          {' ('}
        </Code.Line>
        <Code.Line className={codeLineCn} style={codeLineSx}>
          {'    <a'}
        </Code.Line>
        <Code.Line className={codeLineCn} style={codeLineSx}>
          {'      '}
          <Code.Token kind="property">{'href'}</Code.Token>
          {'={'}
          <Code.Token kind="property">{'href'}</Code.Token>
          {'}'}
        </Code.Line>
        <Code.Line className={codeLineCn} style={codeLineSx} highlighted={after || 'previous'}>
          {'      '}
          {'{...'}
          <Code.Token kind="call">{'css'}</Code.Token>
          {'({ '}
          <Code.Token kind="string">{"'--display'"}</Code.Token>
          {': '}
          <Code.Token kind="string">{"'inline-flex'"}</Code.Token>
          {' }, '}
          <Code.Token kind="property">{'style'}</Code.Token>
          {')}'}
        </Code.Line>
        <Code.Line className={codeLineCn} style={codeLineSx}>
          {'    >'}
        </Code.Line>
        <Code.Line className={codeLineCn} style={codeLineSx}>
          {'      Read the docs'}
        </Code.Line>
        <Code.Line className={codeLineCn} style={codeLineSx}>
          {'    </a>'}
        </Code.Line>
        <Code.Line className={codeLineCn} style={codeLineSx}>
          {'  )'}
        </Code.Line>
        <Code.Line className={codeLineCn} style={codeLineSx}>
          {'}'}
        </Code.Line>
      </Code.Root>
    </article>
  )
}

const secondFile = css.compose({
  '--border-left': 'var(--border_panel)',
  '--tablet_border-left': 'var(--border_none)',
  '--tablet_border-top': 'var(--border_demo-divider)',
})
