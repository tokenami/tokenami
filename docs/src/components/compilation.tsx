import * as Code from './code'
import * as Demo from './demo'
import { css } from '@/css'
import { Panel } from './panel'

export function Compilation() {
  return (
    <Demo.Root
      id="compilation"
      aria-labelledby="intent-driven-compilation"
      style={{ '--border-top': 'var(--border_panel)' }}
    >
      <Demo.Title id="intent-driven-compilation">Tell Tokenami what you're styling</Demo.Title>
      <Demo.Description style={{ '--margin': '0.9375rem 0 2.25rem', '--max-width': '46em' }}>
        Intent-driven CSS compilation means your choice of API tells Tokenami how to generate CSS,
        reducing repetition in both your markup and your stylesheet.
      </Demo.Description>
      <Panel>
        <div
          aria-hidden="true"
          {...css({
            '--display': 'grid',
            '--grid-template-columns': '1fr 1fr',
            '--font-size': 'var(--font-size_base)',
            '--font-weight': 'var(--weight_medium)',
            '--tablet_display': 'none',
          })}
        >
          <ColumnHeading>You write</ColumnHeading>
          <ColumnHeading>Tokenami generates</ColumnHeading>
        </div>
        <dl {...css({ '--display': 'grid', '--grid-auto-rows': '1fr', '--margin': '0' })}>
          <Example
            code={`const button = css.compose({
  '--display': 'inline-flex',
  '--align-items': 'center',
  '--padding': 4,
  '--hover_background': 'var(--color_coral)',
})`}
            title={
              <>
                Component classes that keep your <Emphasis>markup</Emphasis> lean
              </>
            }
          >
            Define your component styles once with <Code.Inline>css.compose()</Code.Inline>. Every
            instance of that component shares the same CSS class.
          </Example>
          <Example
            code={`const tight = css({ '--gap': 2 })

const container = css({
  '--display': 'grid',
  '--gap': 4,
})`}
            title={
              <>
                Utility rules that keep your <Emphasis>stylesheet</Emphasis> lean
              </>
            }
          >
            One rule per property, regardless of how many values you use. Both gap values share the
            same{' '}
            <Code.Inline style={{ '--display': 'inline-block', '--white-space': 'nowrap' }}>
              gap: var(--gap)
            </Code.Inline>{' '}
            rule.
          </Example>
        </dl>
      </Panel>
    </Demo.Root>
  )
}

function ColumnHeading({ children }: { children: React.ReactNode }) {
  const [className] = heading()
  return <span className={className}>{children}</span>
}

const heading = css.compose({
  '--padding-block': 4.5,
  '--padding-inline': 7,
  '--tablet_padding-inline': 4,
})

function Example({
  code,
  title,
  children,
}: {
  code: string
  title: React.ReactNode
  children: React.ReactNode
}) {
  const [rowClassName] = row()
  const [sourceClassName] = source()
  const [snippetClassName] = snippet()
  const [resultClassName] = result()
  const [labelClassName] = label()
  const [descriptionClassName] = description()
  return (
    <div className={rowClassName}>
      <dt className={sourceClassName}>
        <Code.Inline className={snippetClassName}>
          <Code.Source>{code}</Code.Source>
        </Code.Inline>
      </dt>
      <dd className={resultClassName}>
        <h3 className={labelClassName}>{title}</h3>
        <p className={descriptionClassName}>{children}</p>
      </dd>
    </div>
  )
}

const row = css.compose({
  '--display': 'grid',
  '--grid-template-columns': 'repeat(2, minmax(0, 1fr))',
  '--border-top': 'var(--border_panel)',
  '--tablet_grid-template-columns': 'minmax(0, 1fr)',
})

const source = css.compose({
  '--display': 'flex',
  '--align-items': 'center',
  '--padding-block': 6,
  '--padding-inline': 7,
  '--background': 'var(--color_code)',
  '--tablet_padding-inline': 4,
  '--smallPhone_padding-inline': 3,
  '--tablet_padding-block': 4,
})

const snippet = css.compose({
  '--font-size': 'var(--font-size_base)',
  '--line-height': 'var(--leading_relaxed)',
  '--white-space': 'pre-wrap',
  '--overflow-wrap': 'anywhere',
  '--compact_font-size': 'var(--font-size_sm)',
  '--phone_font-size': 'var(--font-size_xs)',
})

const result = css.compose({
  '--display': 'flex',
  '--flex-direction': 'column',
  '--justify-content': 'center',
  '--gap': 1,
  '--margin': '0',
  '--padding-block': 6,
  '--padding-inline': 7,
  '--color': 'var(--color_dim)',
  '--font-size': 'var(--font-size_caption)',
  '--letter-spacing': 'var(--tracking_copy)',
  '--tablet_padding-inline': 4,
  '--smallPhone_padding-inline': 3,
  '--tablet_font-size': 'var(--font-size_base)',
  '--tablet_padding-block': 4,
})

const label = css.compose({
  '--letter-spacing': 'var(--tracking_copy)',
  '--tablet_font-size': 'var(--font-size_base)',
  '--margin': '0',
  '--text-wrap': 'balance',
  '--font-weight': 'var(--weight_semibold)',
  '--font-size': 'var(--font-size_lg)',
  '--color': 'var(--color_paper)',
})

function Emphasis({ children }: { children: React.ReactNode }) {
  const [className] = emphasis()
  return <em className={className}>{children}</em>
}

const emphasis = css.compose({ '--color': 'var(--color_peach)', '--font-style': 'normal' })

const description = css.compose({ '--margin': '0' })
