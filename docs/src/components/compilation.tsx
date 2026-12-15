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
          <span {...heading}>You write</span>
          <span {...heading}>Tokenami generates</span>
        </div>
        <dl {...css({ '--display': 'grid', '--margin': '0' })}>
          <div {...row}>
            <dt {...source}>
              <Code.Inline style={snippet}>
                <Code.Source>{`const button = css.compose({
  '--display': 'inline-flex',
  '--align-items': 'center',
  '--padding': 4,
  '--hover_background': 'var(--color_coral)',
})`}</Code.Source>
              </Code.Inline>
            </dt>
            <dd {...result}>
              <h3 {...label}>
                Component classes that keep your <em {...emphasis}>markup</em> lean
              </h3>
              <p {...description}>
                <Code.Inline>css.compose()</Code.Inline> moves the base styles and their values into
                the stylesheet. Every button shares the same base class.
              </p>
            </dd>
          </div>
          <div {...row}>
            <dt {...source}>
              <Code.Inline style={snippet}>
                <Code.Source>{`const tight = css({ '--gap': 2 })

const container = css({
  '--display': 'grid',
  '--gap': 4,
})`}</Code.Source>
              </Code.Inline>
            </dt>
            <dd {...result}>
              <h3 {...label}>
                Utility rules that keep your <em {...emphasis}>stylesheet</em> lean
              </h3>
              <p {...description}>
                Spread the result of <Code.Inline>css()</Code.Inline> onto an element. Both gap
                values are set inline and share the same{' '}
                <Code.Inline style={noWrap}>gap: var(--gap)</Code.Inline> rule.
              </p>
            </dd>
          </div>
        </dl>
      </Panel>
    </Demo.Root>
  )
}

const heading = css({ '--padding-block': 4.5, '--padding-inline': 7, '--tablet_padding-inline': 4 })
const row = css({
  '--display': 'grid',
  '--grid-template-columns': 'repeat(2, minmax(0, 1fr))',
  '--border-top': 'var(--border_panel)',
  '--tablet_grid-template-columns': 'minmax(0, 1fr)',
})
const source = css({
  '--display': 'flex',
  '--align-items': 'center',
  '--padding-block': 6,
  '--padding-inline': 7,
  '--background': 'var(--color_code)',
  '--tablet_padding-inline': 4,
  '--smallPhone_padding-inline': 3,
  '--tablet_padding-block': 4,
})
const snippet = css({
  '--font-size': 'var(--font-size_base)',
  '--line-height': 'var(--leading_relaxed)',
  '--white-space': 'pre-wrap',
  '--overflow-wrap': 'anywhere',
  '--compact_font-size': 'var(--font-size_sm)',
  '--phone_font-size': 'var(--font-size_xs)',
}).style
const noWrap = css({ '--display': 'inline-block', '--white-space': 'nowrap' }).style
const result = css({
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
const description = css({ '--margin': '0' })
const emphasis = css({ '--color': 'var(--color_peach)', '--font-style': 'normal' })
const label = css({
  '--margin': '0',
  '--text-wrap': 'balance',
  '--font-weight': 'var(--weight_semibold)',
  '--font-size': 'var(--font-size_lg)',
  '--color': 'var(--color_paper)',
})
