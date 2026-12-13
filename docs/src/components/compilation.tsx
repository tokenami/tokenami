import { css } from '@/css'
import { Panel } from './panel'

export function Compilation() {
  return (
    <section
      id="compilation"
      aria-labelledby="compilationTitle"
      style={css({ '--padding': 'var(--space_section)' })}
    >
      <h2
        id="compilationTitle"
        style={css({
          '--margin': '0',
          '--font-size': 'var(--font-size_title)',
          '--font-weight': 'var(--weight_title)',
          '--letter-spacing': 'var(--tracking_title)',
          '--line-height': 1.14,
        })}
      >
        Tell Tokenami what you’re styling.
      </h2>
      <p
        style={css({
          '--margin': '0.9375rem 0 2.25rem',
          '--max-width': '46em',
          '--text-wrap': 'pretty',
          '--color': 'var(--color_dim)',
          '--font-size': 'var(--font-size_description)',
          '--letter-spacing': 'var(--tracking_copy)',
        })}
      >
        Intent-driven CSS compilation means your choice of API tells Tokenami what to extract at
        build time and what can change at render time.
      </p>
      <Panel>
        <div
          aria-hidden="true"
          style={css({
            '--display': 'grid',
            '--grid-template-columns': '1fr 1fr',
            '--font-size': 'var(--font-size_lg)',
            '--font-weight': 'var(--weight_medium)',
            '--stackControls_display': 'none',
          })}
        >
          <span style={heading}>You write</span>
          <span style={heading}>Tokenami generates</span>
        </div>
        <dl style={css({ '--margin': '0' })}>
          <div style={row}>
            <dt style={source}>
              <code style={snippet}>
                <span style={call}>css.compose</span>
                {'({'}
                <span style={css({ '--display': 'block' })}>
                  {'  '}
                  <span style={property}>'--hover_background'</span>
                  {': '}
                  <span style={value}>'var(--color_coral)'</span>
                </span>
                {'})'}
              </code>
            </dt>
            <dd style={result}>
              <strong style={label}>A component class</strong>
              Tokenami extracts the button’s default hover color into a class shared by every
              instance.
            </dd>
          </div>
          <div style={row}>
            <dt style={source}>
              <code style={snippet}>
                <span style={call}>css</span>
                {'({\n  '}
                <span style={property}>'--hover_background'</span>
                {': '}
                <span style={variable}>color</span>
                {'\n})'}
              </code>
            </dt>
            <dd style={result}>
              <strong style={label}>A reusable utility rule</strong>
              One hover rule reads a CSS variable. Each element can supply its own color without
              adding another rule.
            </dd>
          </div>
          <div style={row}>
            <dt style={source}>
              <code style={snippet}>
                {'<'}
                <span style={call}>Button</span> <span style={variable}>style</span>
                {'={{\n  '}
                <span style={property}>'--hover_background'</span>
                {': '}
                <span style={variable}>color</span>
                {'\n}} />'}
              </code>
            </dt>
            <dd style={result}>
              <strong style={label}>An inline override</strong>
              <span>
                The <code style={variable}>style</code> prop takes precedence for this button alone.
                Every other button keeps its default hover color.
              </span>
            </dd>
          </div>
        </dl>
      </Panel>
    </section>
  )
}

const heading = css({ '--padding-block': 4.5, '--padding-inline': 7, '--stack_padding-inline': 4 })
const row = css({
  '--display': 'grid',
  '--grid-template-columns': 'repeat(2, minmax(0, 1fr))',
  '--border-top': 'var(--border_panel)',
  '--stackControls_grid-template-columns': 'minmax(0, 1fr)',
})
const source = css({
  '--display': 'flex',
  '--align-items': 'center',
  '--padding-block': 6,
  '--padding-inline': 7,
  '--background': 'var(--color_code)',
  '--color': 'var(--color_syntax)',
  '--stack_padding-inline': 4,
  '--narrow_padding-inline': 3,
  '--stackControls_padding-block': 4,
})
const snippet = css({
  '--font': 'var(--font-size_base)/1.65 var(--font_mono)',
  '--white-space': 'pre-wrap',
  '--overflow-wrap': 'anywhere',
  '--smallKeyboard_font-size': 'var(--font-size_sm)',
  '--phone_font-size': 'var(--font-size_xs)',
  '--narrow_font-size': 'var(--font-size_2xs)',
})
const call = css({ '--color': 'var(--color_function)' })
const property = css({ '--color': 'var(--color_peach)' })
const value = css({
  '--color': 'var(--color_string)',
  '--compact_display': 'block',
  '--compact_padding-inline-start': 8,
})
const variable = css({ '--color': 'var(--color_prop)' })
const result = css({
  '--display': 'flex',
  '--flex-direction': 'column',
  '--justify-content': 'center',
  '--gap': 1,
  '--margin': '0',
  '--padding-block': 6,
  '--padding-inline': 7,
  '--color': 'var(--color_dim)',
  '--font-size': 'var(--font-size_lg)',
  '--letter-spacing': 'var(--tracking_copy)',
  '--stack_padding-inline': 4,
  '--narrow_padding-inline': 3,
  '--stack_font-size': 'var(--font-size_base)',
  '--stackControls_padding-block': 4,
})
const label = css({
  '--font-weight': 'var(--weight_semibold)',
  '--font-size': 'var(--font-size_xl)',
  '--color': 'var(--color_paper)',
})
