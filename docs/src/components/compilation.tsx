import * as Code from './code';
import * as Demo from './demo';
import { color, css } from '@/css';
import { Panel } from './panel';

export function Compilation() {
  const [headingCn, headingSx] = heading();
  const [rowCn, rowSx] = row();
  const [sourceCn, sourceSx] = source();
  const [resultCn, resultSx] = result();
  const [labelCn, labelSx] = label();
  const [emphasisCn, emphasisSx] = emphasis();
  const [noWrapCn, noWrapSx] = noWrap();

  return (
    <Demo.Root id="compilation" aria-labelledby="intent-driven-compilation">
      <header>
        <Demo.Title id="intent-driven-compilation">Tell Tokenami what you're styling</Demo.Title>
        <Demo.Description
          style={{
            '--margin': '0.9375rem 0 2.25rem',
            '--max-width': '46em',
          }}
        >
          Intent-driven CSS compilation means your choice of API tells Tokenami how to generate CSS,
          reducing repetition in both your markup and your stylesheet.
        </Demo.Description>
      </header>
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
          <span className={headingCn} style={headingSx}>
            You write
          </span>
          <span className={headingCn} style={headingSx}>
            Tokenami generates
          </span>
        </div>
        <dl {...css({ '--display': 'grid', '--grid-auto-rows': '1fr', '--margin': '0' })}>
          <div className={rowCn} style={rowSx}>
            <dt className={sourceCn} style={sourceSx}>
              <Code.Root>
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
                {' });\n\n'}
                <Code.Token kind="keyword">const</Code.Token>{' '}
                <Code.Token kind="variable">container</Code.Token>
                {' = '}
                <Code.Token kind="call">css</Code.Token>
                {'({\n  '}
                <Code.Token kind="key">'--display'</Code.Token>
                {': '}
                <Code.Token
                  kind="string"
                  {...css({
                    '--display': 'inline-block',
                  })}
                >
                  'grid'
                </Code.Token>
                {',\n  '}
                <Code.Token kind="key">'--gap'</Code.Token>
                {': '}
                <Code.Token kind="number" style={{ '--color': 'var(--color_prop)' }}>
                  4
                </Code.Token>
                {',\n});'}
              </Code.Root>
            </dt>
            <dd className={resultCn} style={resultSx}>
              <h3 className={labelCn} style={labelSx}>
                Utility rules that keep your{' '}
                <em className={emphasisCn} style={emphasisSx}>
                  stylesheet
                </em>{' '}
                lean
              </h3>
              <p {...css({ '--margin': '0' })}>
                Use <Code.Inline>css()</Code.Inline> for layout, one-off styles or shared utilities.
                Both gap values share one{' '}
                <Code.Inline className={noWrapCn} style={noWrapSx}>
                  gap: var(--gap)
                </Code.Inline>{' '}
                rule.
              </p>
            </dd>
          </div>
          <div className={rowCn} style={rowSx}>
            <dt className={sourceCn} style={sourceSx}>
              <Code.Root>
                <Code.Token kind="keyword">const</Code.Token>{' '}
                <Code.Token kind="variable">button</Code.Token>
                {' = '}
                <Code.Token kind="call">css.compose</Code.Token>
                {'({\n  '}
                <Code.Token kind="key">'--display'</Code.Token>
                {': '}
                <Code.Token
                  kind="string"
                  {...css({
                    '--display': 'inline-block',
                  })}
                >
                  'inline-flex'
                </Code.Token>
                {',\n  '}
                <Code.Token kind="key">'--align-items'</Code.Token>
                {': '}
                <Code.Token
                  kind="string"
                  {...css({
                    '--display': 'inline-block',
                  })}
                >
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
                <Code.Token
                  kind="string"
                  {...css({
                    '--display': 'inline-block',
                  })}
                >
                  {`'${color.coral}'`}
                </Code.Token>
                {',\n});'}
              </Code.Root>
            </dt>
            <dd className={resultCn} style={resultSx}>
              <h3 className={labelCn} style={labelSx}>
                Component classes that keep your{' '}
                <em className={emphasisCn} style={emphasisSx}>
                  markup
                </em>{' '}
                lean
              </h3>
              <p {...css({ '--margin': '0' })}>
                Use <Code.Inline>css.compose()</Code.Inline> for component styles. Every instance of
                that component shares the same CSS class.
              </p>
            </dd>
          </div>
        </dl>
      </Panel>
    </Demo.Root>
  );
}

const heading = css.compose({
  '--padding-block': 4.5,
  '--padding-inline': 'var(--fluid-px-clamp_sm-xl)',
  '--fluid-px-min': 4,
  '--fluid-px-max': 7,
});

const row = css.compose({
  '--display': 'grid',
  '--grid-template-columns': 'repeat(2, minmax(0, 1fr))',
  '--border-top': 'var(--border_panel)',
  '--tablet_grid-template-columns': 'minmax(0, 1fr)',
});

const source = css.compose({
  '--display': 'flex',
  '--align-items': 'center',
  '--padding-block': 'var(--fluid-py-clamp_md-2xl)',
  '--fluid-py-min': 4,
  '--fluid-py-max': 6,
  '--padding-inline': 'var(--fluid-px-clamp_sm-xl)',
  '--fluid-px-min': 4,
  '--fluid-px-max': 7,
  '--background': 'var(--color_code)',
});

const result = css.compose({
  '--display': 'flex',
  '--flex-direction': 'column',
  '--justify-content': 'center',
  '--gap': 1,
  '--margin': '0',
  '--padding-block': 'var(--fluid-py-clamp_md-2xl)',
  '--fluid-py-min': 4,
  '--fluid-py-max': 6,
  '--padding-inline': 'var(--fluid-px-clamp_sm-xl)',
  '--fluid-px-min': 4,
  '--fluid-px-max': 7,
  '--color': 'var(--color_dim)',
  '--font-size': 'var(--font-size_demo-result)',
  '--letter-spacing': 'var(--tracking_copy)',
});

const label = css.compose({
  '--letter-spacing': 'var(--tracking_copy)',
  '--margin': '0',
  '--text-wrap': 'balance',
  '--font-weight': 'var(--weight_semibold)',
  '--font-size': 'var(--fluid-text-size-clamp_sm-xl)',
  '--fluid-text-size-min': 'var(--fluid-text-size_base)',
  '--fluid-text-size-max': 'var(--fluid-text-size_lg)',
  '--color': 'var(--color_paper)',
});

const emphasis = css.compose({ '--color': 'var(--color_peach)', '--font-style': 'normal' });

const noWrap = css.compose({ '--display': 'inline-block', '--white-space': 'nowrap' });
