'use client'
import * as Code from './code'
import * as Demo from './demo'
import { createContext, use, useState } from 'react'
import { pressedProps } from './pressed-props'
import { css, type TokenamiStyle, type TokenValue } from '@/css'

const Context = createContext(false)
export function Root({ children, guide }: React.PropsWithChildren<{ guide: React.ReactNode }>) {
  const [after, setAfter] = useState(false)

  const [className] = comparisonHeader()
  return (
    <Demo.Root id="compare" aria-label="From classes to properties">
      <header className={className}>
        <div>
          <Demo.Title style={{ '--position': 'relative' }}>
            {guide}
            From classes to properties
          </Demo.Title>
          <Demo.Description style={{ '--max-width': '32em' }}>
            Use <Code.Mention>--hover_color</Code.Mention> to set a link’s hover colour from a prop.
            Switch to Classes to compare the two approaches.
          </Demo.Description>
        </div>
        <div
          {...css({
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
          })}
          role="group"
          aria-label="Styling approach"
        >
          <ModeButton {...pressedProps(!after)} onClick={() => setAfter(false)}>
            Classes
          </ModeButton>
          <span
            {...css({ '--font-size': 'var(--font-size_2xl)', '--margin': '0 0.375rem' })}
            aria-hidden="true"
          >
            →
          </span>
          <ModeButton {...pressedProps(after)} onClick={() => setAfter(true)}>
            <svg
              {...css({ '--width': '0.875rem', '--height': '1.625rem' })}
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
          </ModeButton>
        </div>
      </header>
      <div
        {...css({
          '--display': 'grid',
          '--grid-template-columns': 'repeat(2,minmax(0,1fr))',
          '--background': 'var(--color_panel)',
          '--border': 'var(--border_panel)',
          '--border-radius': 'var(--radius_panel)',
          '--overflow': 'hidden',
          '--tablet_grid-template-columns': '100%',
        })}
      >
        <Context.Provider value={after}>{children}</Context.Provider>{' '}
      </div>
    </Demo.Root>
  )
}

const comparisonHeader = css.compose({
  '--container-type': 'inline-size',
  '--display': 'flex',
  '--align-items': 'center',
  '--justify-content': 'space-between',
  '--gap': 6,
  '--flex-wrap': 'wrap',
  '--margin-bottom': '2.625rem',
})

function ModeButton(props: TokenamiStyle<React.ComponentProps<'button'>>) {
  const [className, style] = modeButton(props)
  return <button {...props} className={className} style={style} />
}

const modeButton = css.compose({
  '--border-radius': 'var(--radius_modeButton)',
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
  '--pressed_background': 'var(--mix-bg_tint)',
  '--mix-bg-color': 'var(--color_night)',
  '--mix-bg-percent': 13,
  '--pressed_box-shadow': 'inset 0 0 0 0.0625rem #474d59',
  '--phone_width': '33vw',
  '--phone_height': '2.625rem',
  '--phone_font-size': 'var(--font-size_sm)',
})

export function Intro() {
  const after = use(Context)

  return (
    <article>
      <FileHeading>
        Intro.jsx
        <ModeLabel />
      </FileHeading>
      <SourceBlock hidden={after}>
        <CodeLine>
          <Code.Token kind="keyword">{'import'}</Code.Token>
          {' { '}
          <Code.Token kind="call">{'DocsLink'}</Code.Token>
          {' } '}
          <Code.Token kind="keyword">{'from'}</Code.Token>{' '}
          <Code.Token kind="string">{"'./DocsLink'"}</Code.Token>
        </CodeLine>
        <CodeLine></CodeLine>
        <CodeLine>
          <Code.Token kind="keyword">{'function'}</Code.Token>{' '}
          <Code.Token kind="call">{'Intro'}</Code.Token>
          {'({ '}
          <Code.Token kind="property">{'accent'}</Code.Token>
          {' }) {'}
        </CodeLine>
        <CodeLine>
          {'  '}
          <Code.Token kind="keyword">{'return'}</Code.Token>
          {' ('}
        </CodeLine>
        <CodeLine>
          {'    <'}
          <Code.Token kind="call">{'DocsLink'}</Code.Token>
        </CodeLine>
        <CodeLine>
          {'      '}
          <Code.Token kind="property">{'href'}</Code.Token>
          {'='}
          <Code.Token kind="string">{'"/docs"'}</Code.Token>
        </CodeLine>
        <CodeLine highlighted={after || 'previous'}>
          {'      '}
          <Code.Token kind="property">{'className'}</Code.Token>
          {'='}
          <Code.Token kind="string">{'"hover:text-(color:--accent)"'}</Code.Token>
        </CodeLine>
        <CodeLine highlighted={after || 'previous'}>
          {'      '}
          <Code.Token kind="property">{'style'}</Code.Token>
          {'={{ '}
          <Code.Token kind="string">{"'--accent'"}</Code.Token>
          {': '}
          <Code.Token kind="property">{'accent'}</Code.Token>
          {' }}'}
        </CodeLine>
        <CodeLine>{'    />'}</CodeLine>
        <CodeLine>{'  )'}</CodeLine>
        <CodeLine>{'}'}</CodeLine>
      </SourceBlock>
      <SourceBlock hidden={!after}>
        <CodeLine>
          <Code.Token kind="keyword">{'import'}</Code.Token>
          {' { '}
          <Code.Token kind="call">{'DocsLink'}</Code.Token>
          {' } '}
          <Code.Token kind="keyword">{'from'}</Code.Token>{' '}
          <Code.Token kind="string">{"'./DocsLink'"}</Code.Token>
        </CodeLine>
        <CodeLine></CodeLine>
        <CodeLine>
          <Code.Token kind="keyword">{'function'}</Code.Token>{' '}
          <Code.Token kind="call">{'Intro'}</Code.Token>
          {'({ '}
          <Code.Token kind="property">{'accent'}</Code.Token>
          {' }) {'}
        </CodeLine>
        <CodeLine>
          {'  '}
          <Code.Token kind="keyword">{'return'}</Code.Token>
          {' ('}
        </CodeLine>
        <CodeLine>
          {'    <'}
          <Code.Token kind="call">{'DocsLink'}</Code.Token>
        </CodeLine>
        <CodeLine>
          {'      '}
          <Code.Token kind="property">{'href'}</Code.Token>
          {'='}
          <Code.Token kind="string">{'"/docs"'}</Code.Token>
        </CodeLine>
        <CodeLine highlighted={after || 'previous'}>
          {'      '}
          <Code.Token kind="property">{'style'}</Code.Token>
          {'={{ '}
          <Code.Token kind="string">{"'--hover_color'"}</Code.Token>
          {': '}
          <Code.Token kind="property">{'accent'}</Code.Token>
          {' }}'}
        </CodeLine>
        <CodeLine>{'    />'}</CodeLine>
        <CodeLine>{'  )'}</CodeLine>
        <CodeLine>{'}'}</CodeLine>
      </SourceBlock>
    </article>
  )
}

function FileHeading({ children }: { children: React.ReactNode }) {
  const [className] = fileHeading()
  return <h3 className={className}>{children}</h3>
}

const fileHeading = css.compose({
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
  '--before_color': 'var(--color_demoAngle)',
  '--phone_padding-block': 4,
  '--phone_padding-inline': 4,
})

function ModeLabel() {
  const after = use(Context)
  const [className, style] = modeLabel({ classes: !after })
  return (
    <small className={className} style={style}>
      {after ? 'Tokenami' : 'Classes'}
    </small>
  )
}

const modeLabel = css.compose({
  '--margin-left': 'auto',
  '--color': 'var(--color_prop)',
  '--font-size': 'var(--font-size_sm)',
  variants: { classes: { true: { '--color': 'var(--color_peach)' } } },
})

function SourceBlock(props: React.ComponentProps<typeof Code.Root>) {
  const [className, style] = sourceBlock(props)
  return <Code.Root {...props} className={className} style={style} />
}

const sourceBlock = css.compose({
  '--min-height': '13lh',
  '--padding': 'var(--space_demoComparisonCodeInset)',
  '--counter-reset': 'ln',
  '--motion_animation': 'revealCode .24s ease-out',
  '--phone_padding-block': 4,
  '--phone_font-size': 'var(--font-size_demoCompactCode)',
})

function CodeLine(props: React.ComponentProps<typeof Code.Line>) {
  const [className, style] = codeLine(props)
  return <Code.Line {...props} className={className} style={style} />
}

const codeLine = css.compose({
  '--position': 'relative',
  '--counter-increment': 'ln',
  '--before_content': 'counter(ln)',
  '--before_white-space': 'nowrap',
  '--before_position': 'absolute',
  '--before_right': '103%',
  '--before_color': 'var(--color_demoLineNumber)',
  '--before_font-size': 'var(--font-size_demoLineNumber)',
  '--before_top': '0.14em',
})

export function DocsLink() {
  const after = use(Context)

  return (
    <article
      {...css({
        '--border-left': 'var(--border_panel)',
        '--tablet_border-left': 'var(--border_none)',
        '--tablet_border-top': 'var(--border_demoDivider)',
      })}
    >
      <FileHeading>
        DocsLink.jsx
        <ModeLabel />
      </FileHeading>
      <SourceBlock hidden={after}>
        <CodeLine highlighted={after || 'previous'}>
          <Code.Token kind="keyword">{'import'}</Code.Token>
          {' { '}
          <Code.Token kind="call">{'clsx'}</Code.Token>
          {' } '}
          <Code.Token kind="keyword">{'from'}</Code.Token>{' '}
          <Code.Token kind="string">{"'clsx'"}</Code.Token>
        </CodeLine>
        <CodeLine></CodeLine>
        <CodeLine>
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
        </CodeLine>
        <CodeLine>
          {'  '}
          <Code.Token kind="keyword">{'return'}</Code.Token>
          {' ('}
        </CodeLine>
        <CodeLine>{'    <a'}</CodeLine>
        <CodeLine>
          {'      '}
          <Code.Token kind="property">{'href'}</Code.Token>
          {'={'}
          <Code.Token kind="property">{'href'}</Code.Token>
          {'}'}
        </CodeLine>
        <CodeLine highlighted={after || 'previous'}>
          {'      '}
          <Code.Token kind="property">{'className'}</Code.Token>
          {'={'}
          <Code.Token kind="call">{'clsx'}</Code.Token>
          {'('}
          <Code.Token kind="string">{"'inline-flex'"}</Code.Token>
          {', '}
          <Code.Token kind="property">{'className'}</Code.Token>
          {')}'}
        </CodeLine>
        <CodeLine highlighted={after || 'previous'}>
          {'      '}
          <Code.Token kind="property">{'style'}</Code.Token>
          {'={'}
          <Code.Token kind="property">{'style'}</Code.Token>
          {'}'}
        </CodeLine>
        <CodeLine>{'    >'}</CodeLine>
        <CodeLine>{'      Read the docs'}</CodeLine>
        <CodeLine>{'    </a>'}</CodeLine>
        <CodeLine>{'  )'}</CodeLine>
        <CodeLine>{'}'}</CodeLine>
      </SourceBlock>
      <SourceBlock hidden={!after}>
        {' '}
        <Code.Source
          renderLine={(_, content, index) => (
            <CodeLine key={index} highlighted={index === 0 || index === 6}>
              {content}
            </CodeLine>
          )}
        >
          {`import { css, type TokenValue } from '@/css'

export function DocsLink({ href, style }) {
  return (
    <a
      href={href}
      {...css({ '--display': 'inline-flex' }, style)}
    >
      Read the docs
    </a>
  )
}`}
        </Code.Source>
      </SourceBlock>
    </article>
  )
}
