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
          style={css({
            '--display': 'grid',
            '--grid-template-columns': '1fr 1fr',
            '--font-size': 'var(--font-size_base)',
            '--font-weight': 'var(--weight_medium)',
            '--tablet_display': 'none',
          })}
        >
          <span style={heading}>You write</span>
          <span style={heading}>Tokenami generates</span>
        </div>
        <dl style={css({ '--display': 'grid', '--grid-auto-rows': '1fr', '--margin': '0' })}>
          <div style={row}>
            <dt style={source}>
              <Code.Inline style={snippet}>
                <Code.Token kind="keyword">const</Code.Token>{' '}
                <Code.Token kind="variable">button</Code.Token>
                {' = '}
                <Code.Token kind="call">css.compose</Code.Token>
                {'({\n  '}
                <Code.Token kind="key">'--display'</Code.Token>
                {': '}
                <Code.Token kind="string" style={value}>
                  'inline-flex'
                </Code.Token>
                {',\n  '}
                <Code.Token kind="key">'--align-items'</Code.Token>
                {': '}
                <Code.Token kind="string" style={value}>
                  'center'
                </Code.Token>
                {',\n  '}
                <Code.Token kind="key">'--padding'</Code.Token>
                {': '}
                <Code.Token kind="number" style={{ '--color': 'var(--color_prop)' }}>
                  4
                </Code.Token>
                {',\n  '}
                <Code.Token kind="key">'--hover_background'</Code.Token>
                {': '}
                <Code.Token kind="string" style={value}>
                  'var(--color_coral)'
                </Code.Token>
                {',\n})'}
              </Code.Inline>
            </dt>
            <dd style={result}>
              <h3 style={label}>
                Component classes that keep your <em style={emphasis}>markup</em> lean
              </h3>
              <p style={description}>
                Define your component styles once with <Code.Inline>css.compose()</Code.Inline>.
                Every instance of that component shares the same CSS class.
              </p>
            </dd>
          </div>
          <div style={row}>
            <dt style={source}>
              <Code.Inline style={snippet}>
                <Code.Token kind="keyword">const</Code.Token>{' '}
                <Code.Token kind="variable">tight</Code.Token>
                {' = '}
                <Code.Token kind="call">css</Code.Token>
                {'({ '}
                <Code.Token kind="key">'--gap'</Code.Token>
                {': '}
                <Code.Token kind="number" style={{ '--color': 'var(--color_prop)' }}>
                  2
                </Code.Token>
                {' })\n\n'}
                <Code.Token kind="keyword">const</Code.Token>{' '}
                <Code.Token kind="variable">container</Code.Token>
                {' = '}
                <Code.Token kind="call">css</Code.Token>
                {'({\n  '}
                <Code.Token kind="key">'--display'</Code.Token>
                {': '}
                <Code.Token kind="string" style={value}>
                  'grid'
                </Code.Token>
                {',\n  '}
                <Code.Token kind="key">'--gap'</Code.Token>
                {': '}
                <Code.Token kind="number" style={{ '--color': 'var(--color_prop)' }}>
                  4
                </Code.Token>
                {',\n})'}
              </Code.Inline>
            </dt>
            <dd style={result}>
              <h3 style={label}>
                Utility rules that keep your <em style={emphasis}>stylesheet</em> lean
              </h3>
              <p style={description}>
                One rule per property, regardless of how many values you use. Both gap values share
                the same <Code.Inline style={noWrap}>gap: var(--gap)</Code.Inline> rule.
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
  '--color': 'var(--color_syntax)',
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
})
const noWrap = css({ '--display': 'inline-block', '--white-space': 'nowrap' })
const value = css({
  '--display': 'inline-block',
})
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
