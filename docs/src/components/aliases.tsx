'use client';
import * as Code from './code';
import * as Demo from './demo';
import * as Switch from './switch';
import { ConfigCode } from './config-code';
import { createContext } from 'react';
import { useRequiredContext } from './use-required-context';
import { useState } from 'react';
import { css } from '@/css';
import { Panel } from './panel';
import { pressedProps } from './pressed-props';

const Context = createContext<{
  rtl: boolean;
  setRtl: (rtl: boolean) => void;
  logical: boolean;
  setLogical: (logical: boolean) => void;
} | null>(null);

export function Aliases({ children }: { children: React.ReactNode }) {
  const [rtl, setRtl] = useState(true);
  const [logical, setLogical] = useState(true);
  return (
    <Demo.Root
      id="aliases"
      aria-labelledby="property-aliases"
      style={{
        '--padding-block-end': 'var(--fluid-pb-clamp_lg-2xl)',
        '--fluid-pb-min': 11.25,
        '--fluid-pb-max': 16,
      }}
    >
      <header
        {...css({
          '--gap': 5.5,
          '--margin-bottom': 'var(--fluid-mb-clamp_md-2xl)',
          '--fluid-mb-min': 7,
          '--fluid-mb-max': 12,
        })}
      >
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
  );
}

function AliasEditor() {
  const { logical, setLogical } = useRequiredContext(Context);
  const [fileIconCn, fileIconSx] = fileIcon();
  const [configSourceCn, configSourceSx] = configSource();
  const [lessonIconCn, lessonIconSx] = lessonIcon();
  const [lessonSourceCn, lessonSourceSx] = lessonSource();

  return (
    <div
      {...css({
        '--border-right': 'var(--border_panel)',
        '--background': 'var(--color_code)',
        '--min-width': '0',
        '--tablet_border': 'var(--border_none)',
      })}
    >
      <Demo.Header
        layout="fluid"
        label={
          <>
            <span className={fileIconCn} style={fileIconSx} aria-hidden="true">
              {'{}'}
            </span>
            tokenami.config.ts
          </>
        }
      >
        <Switch.Root
          style={{
            '--font-size': 'var(--fluid-text-size-clamp_sm-xl)',
            '--fluid-text-size-min': 'var(--fluid-text-size_xs)',
            '--fluid-text-size-max': 'var(--fluid-text-size_sm)',
            '--gap': 1.5,
            '--font-weight': 'var(--weight_medium)',
            '--color': 'var(--color_dim)',
            '--tiny-card_gap': 1,
          }}
        >
          <Switch.Input checked={logical} onChange={(e) => setLogical(e.target.checked)} />
          Logical alias
        </Switch.Root>
      </Demo.Header>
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
      <div
        {...css({
          '--border-top': 'var(--border_panel)',
          '--padding': 'var(--space_demo-file-inset)',
          '--font-size': 'var(--font-size_base)',
          '--font-weight': 'var(--weight_medium)',
          '--display': 'flex',
          '--align-items': 'center',
          '--gap': 3,
        })}
      >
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
  );
}

const fileIcon = css.compose({
  '--letter-spacing': 'var(--tracking_nav)',
  '--tiny-card_font-size': 'var(--font-size_xs)',
  '--font-family': 'var(--font_mono)',
  '--font-size': 'var(--fluid-text-size-clamp_sm-xl)',
  '--fluid-text-size-min': 'var(--fluid-text-size_sm)',
  '--fluid-text-size-max': 'var(--fluid-text-size_lg)',
  '--font-weight': 'var(--weight_semibold)',
  '--color': 'var(--color_demo-angle)',
  '--small-phone_display': 'none',
});

const configSource = css.compose({
  '--padding': 'var(--space_demo-alias-code-inset)',
  '--tiny-card_min-height': 'calc(4lh + 2.3125rem)',
});

const lessonIcon = css.compose({
  '--font-family': 'var(--font_mono)',
  '--font-size': 'var(--font-size_lg)',
  '--font-weight': 'var(--weight_semibold)',
  '--color': 'var(--color_demo-angle)',
});

const lessonSource = css.compose({
  '--padding': 'var(--space_demo-alias-code-inset)',
});

function AliasPreview() {
  const { rtl, setRtl, logical } = useRequiredContext(Context);
  const flip = rtl && logical;
  const [languagesCn, languagesSx] = languages();
  const [languageButtonCn, languageButtonSx] = languageButton();
  const [cardContainerCn, cardContainerSx] = cardContainer();
  const [cardCn, cardSx] = card();
  const [catCn, catSx] = cat();
  const [lessonCn, lessonStyle] = lesson({
    style: logical ? { '--padding-left': 6 } : { '--padding': 'var(--space_demo-physical)' },
  });
  const [lessonTitleCn, lessonTitleSx] = lessonTitle({ rtl });
  const [lessonDetailsCn, lessonDetailsSx] = lessonDetails();
  const [paddingMarkerCn, paddingMarkerSx] = paddingMarker({ flip });
  const [directionCn, directionSx] = direction();

  return (
    <div
      {...css({
        '--display': 'flex',
        '--flex-direction': 'column',
        '--min-width': '0',
        '--tablet_border-top': 'var(--border_demo-divider)',
      })}
    >
      <Demo.Header
        layout="fluid"
        label={
          <>
            <Demo.LiveDot />
            Live preview
          </>
        }
      >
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
      </Demo.Header>
      <div
        {...css({
          '--display': 'flex',
          '--flex-direction': 'column',
          '--align-items': 'center',
          '--justify-content': 'center',
          '--flex': 1,
          '--gap': 6.5,
          '--padding': 'var(--space_demo-canvas)',
          '--background': 'var(--gradient_demo-sky)',
        })}
      >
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
        <div
          {...css({
            '--display': 'flex',
            '--align-items': 'center',
            '--justify-content': 'center',
            '--gap': 'var(--fluid-gap-clamp_sm-xl)',
            '--fluid-gap-min': 1.5,
            '--fluid-gap-max': 3,
            '--font-size': 'var(--fluid-text-size-clamp_sm-xl)',
            '--fluid-text-size-min': 'var(--fluid-text-size_sm)',
            '--fluid-text-size-max': 'var(--fluid-text-size_base)',
            '--color': 'var(--color_dim)',
            '--flex-wrap': 'wrap',
          })}
          aria-live="polite"
        >
          <Code.Inline className={directionCn} style={directionSx}>
            dir="{rtl ? 'rtl' : 'ltr'}"
          </Code.Inline>
          <span aria-hidden="true">→</span>
          <span>1.5rem on the {flip ? 'right' : 'left'}</span>
        </div>
      </div>
    </div>
  );
}

const languages = css.compose({
  '--display': 'flex',
  '--align-items': 'center',
  '--gap': 1,
  '--padding-block': 0.75,
  '--padding-inline': 0.75,
  '--border': 'var(--border_panel)',
  '--border-radius': 'var(--radius_language-group)',
  '--background': 'var(--mix-bg_shade)',
  '--mix-bg-color': 'var(--color_night)',
  '--mix-bg-percent': 14,
});

const languageButton = css.compose({
  '--letter-spacing': 'var(--tracking_nav)',
  '--font-weight': 'var(--weight_medium)',
  '--font-size': 'var(--fluid-text-size-clamp_sm-xl)',
  '--fluid-text-size-min': 'var(--fluid-text-size_xs)',
  '--fluid-text-size-max': 'var(--fluid-text-size_sm)',
  '--display': 'inline-flex',
  '--align-items': 'center',
  '--justify-content': 'center',
  '--color': 'var(--color_dim)',
  '--padding-block': 1.5,
  '--padding-inline': 'var(--fluid-px-clamp_sm-xl)',
  '--fluid-px-min': 1.5,
  '--fluid-px-max': 3.5,
  '--border-radius': 'var(--radius_xs)',
  '--min-width': 'var(--fluid-min-width-clamp_lg-xl)',
  '--fluid-min-width-min': 15,
  '--fluid-min-width-max': 19.5,
  '--line-height': 'var(--leading_snug)',
  '--pressed_background': 'var(--color_soft)',
  '--pressed_color': 'var(--color_peach)',
  '--pressed_box-shadow': 'inset 0 0 0 0.0625rem var(--color_edge-coral)',
  '--tiny-card_padding-inline': 1.75,
});

const cardContainer = css.compose({
  '--width': '100%',
  '--max-width': '24.5rem',
  '--container-type': 'inline-size',
});

const card = css.compose({
  '--display': 'flex',
  '--align-items': 'center',
  '--justify-content': 'center',
  '--padding': 'var(--space_demo-lesson)',
  '--border-radius': 'var(--radius_xl)',
  '--background': 'var(--color_tile)',
  '--color': 'var(--color_paper)',
  '--box-shadow':
    'inset 0 0 0 0.0625rem var(--color_whiteA2),0 0.3125rem 0.625rem var(--color_blackA2)',
  '--position': 'relative',
});

const cat = css.compose({
  '--width': '26%',
  '--border-radius': 'var(--radius_round)',
  '--box-shadow': '0 0.1875rem 0.4375rem var(--color_blackA2)',
});
const lesson = css.compose({
  '--position': 'relative',
  '--display': 'grid',
  '--gap': 0.75,
  '--white-space': 'nowrap',
  '--line-height': 'var(--leading_snug)',
});

const lessonTitle = css.compose({
  '--letter-spacing': 'var(--tracking_demo-lesson)',
  variants: { rtl: { true: { '--letter-spacing': 'var(--tracking_normal)' } } },
  '--display': 'block',
  '--padding': 0,
  '--margin': '0',
  '--font-size': 'var(--font-size_demo-lesson)',
  '--font-weight': 'var(--weight_semibold)',
});

const lessonDetails = css.compose({
  '--max-width': '52.8125rem',
  '--text-wrap': 'pretty',
  '--margin': '0',
  '--font-size': 'var(--font-size_demo-lesson-meta)',
  '--letter-spacing': 'var(--tracking_normal)',
  '--color': 'var(--color_dim)',
});

const paddingMarker = css.compose({
  '--inset': '-0.375rem auto -0.375rem 0',
  variants: { flip: { true: { '--inset': '-0.375rem 0 -0.375rem auto' } } },
  '--position': 'absolute',
  '--background': 'var(--gradient_demo-spacing)',
  '--border-inline': 'var(--border_demo-spacing)',
  '--width': '1.5rem',
  '--pointer-events': 'none',
});

const direction = css.compose({
  '--font-size': 'var(--font-size_sm)',
  '--color': 'var(--color_peach)',
  '--white-space': 'nowrap',
});

export { Aliases as Root, AliasEditor as Editor, AliasPreview as Preview };
