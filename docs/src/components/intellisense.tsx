'use client';

import { useEffect, useRef, useState } from 'react';
import { css } from '@/css';
import * as Code from './code';
import * as Demo from './demo';
import { Panel } from './panel';

const chapters = ['Autocomplete', 'Check tokens', 'Update config'] as const;
type Frame = {
  chapter: (typeof chapters)[number];
  duration: number;
  snapshot?: boolean;
  input?: string;
  popup?: 'properties' | 'colors' | 'typo' | 'error' | 'resolved';
};

function type(chapter: Frame['chapter'], text: string, prefix = ''): Frame[] {
  return Array.from(text, (_, i) => ({
    chapter,
    input: prefix + text.slice(0, i + 1),
    duration: 85,
  }));
}

const frames: Frame[] = [
  ...type('Autocomplete', 'col'),
  { chapter: 'Autocomplete', input: 'col', popup: 'properties', duration: 1900 },
  {
    chapter: 'Autocomplete',
    input: "'--color': ",
    snapshot: true,
    popup: 'colors',
    duration: 2400,
  },
  { chapter: 'Autocomplete', input: "'--color': 'var(--color_ink)',", duration: 1000 },
  ...type('Check tokens', 'background', "'--"),
  ...type(
    'Check tokens',
    'var(--color_mint),\n    var(--color_corl)',
    "'--background': `linear-gradient(\n    "
  ),
  { chapter: 'Check tokens', snapshot: true, popup: 'typo', duration: 5400 },
  { chapter: 'Check tokens', popup: 'error', duration: 2200 },
  ...type('Update config', "mint: '#9bcfbe',"),
  { chapter: 'Update config', snapshot: true, input: "mint: '#9bcfbe',", duration: 2400 },
  { chapter: 'Update config', popup: 'resolved', duration: 3600 },
];

function snapshot(chapter: Frame['chapter']) {
  return frames.findIndex((frame) => frame.chapter === chapter && frame.snapshot);
}

export function IntelliSense() {
  return (
    <Demo.Root
      id="intellisense"
      aria-labelledby="agent-guardrails"
      style={{
        '--display': 'grid',
        '--grid-template-columns': 'minmax(0, 0.82fr) minmax(0, 1fr)',
        '--align-items': 'center',
        '--gap': 'var(--fluid-gap-clamp_sm-xl)',
        '--fluid-gap-min': 7,
        '--fluid-gap-max': 20,
        '--tablet_fluid-gap-max': 11,
        '--tablet_grid-template-columns': 'minmax(0, 1fr)',
      }}
    >
      <header>
        <Demo.Title id="agent-guardrails" style={{ '--text-wrap': 'balance' }}>
          Guardrails for you and your AI agents
        </Demo.Title>
        <Demo.Description>
          Enable strict mode to prevent arbitrary values for properties defined in your design
          system.
        </Demo.Description>
        <Demo.Description>
          Your config powers IntelliSense as you type. Coding agents can run{' '}
          <Code.Mention>tokenami check</Code.Mention> to catch missing and misspelt tokens, even
          inside a CSS gradient.
        </Demo.Description>
      </header>
      <Editor />
    </Demo.Root>
  );
}

function Editor() {
  const editor = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(() => snapshot('Autocomplete'));
  const [playing, setPlaying] = useState(false);
  const [visible, setVisible] = useState(false);
  const frame = frames[index]!;
  const config = frame.chapter === 'Update config' && !frame.popup;
  const [controlCn, controlSx] = control();
  const [chapterCn, chapterSx] = chapterButton();

  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    if (!motion.matches) {
      setIndex(0);
      setPlaying(true);
    }
    const pause = () => setPlaying(false);
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry!.intersectionRatio >= 0.5),
      { threshold: 0.5 }
    );
    observer.observe(editor.current!);
    motion.addEventListener('change', pause);
    return () => {
      observer.disconnect();
      motion.removeEventListener('change', pause);
    };
  }, []);

  useEffect(() => {
    if (!visible || !playing) return;
    const timer = window.setTimeout(() => setIndex((i) => (i + 1) % frames.length), frame.duration);
    return () => clearTimeout(timer);
  }, [visible, playing, index, frame.duration]);

  return (
    <div ref={editor}>
      <Panel aria-label="IntelliSense animation" style={{ '--container-type': 'inline-size' }}>
        <Demo.Header
          layout="fluid"
          label={
            <>
              <svg
                aria-hidden="true"
                viewBox="0 0 24 18"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                {...css({
                  '--width': '1.5rem',
                  '--height': '1.125rem',
                  '--color': 'var(--color_peach)',
                })}
              >
                <path d="M6 3 1 9l5 6M18 3l5 6-5 6M14 0l-4 18" />
              </svg>
              {config ? 'tokenami.config.ts' : 'button.tsx'}
            </>
          }
        >
          <div {...css({ '--display': 'flex', '--gap': 1 })}>
            <button
              type="button"
              aria-label="Replay animation"
              className={controlCn}
              style={controlSx}
              onClick={() => {
                setIndex(0);
                setPlaying(true);
              }}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.65"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M2.5 3v5h5M3 8a7.25 7.25 0 1 1 .5 5" />
              </svg>
            </button>
            <button
              type="button"
              aria-label={playing ? 'Pause animation' : 'Play animation'}
              className={controlCn}
              style={controlSx}
              onClick={() => setPlaying(!playing)}
            >
              <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor">
                <path d={playing ? 'M4 3h4v14H4zM12 3h4v14h-4z' : 'M5 2v16l13-8z'} />
              </svg>
            </button>
          </div>
        </Demo.Header>
        <EditorCode frame={frame} config={config} />
        <div {...css({ '--display': 'flex', '--border-top': 'var(--border_panel)' })}>
          {chapters.map((chapter) => (
            <button
              type="button"
              key={chapter}
              className={chapterCn}
              style={chapterSx}
              aria-pressed={chapter === frame.chapter}
              data-selected={chapter === frame.chapter ? '' : undefined}
              onClick={() => setIndex(snapshot(chapter))}
            >
              {chapter}
            </button>
          ))}
        </div>
      </Panel>
    </div>
  );
}

const control = css.compose({
  '--width': '2.25rem',
  '--height': '2.25rem',
  '--padding': 2,
  '--color': 'var(--color_dim)',
  '--interactive_color': 'var(--color_paper)',
});

const chapterButton = css.compose({
  '--flex': '1',
  '--padding-block': 4,
  '--padding-inline': 1,
  '--color': 'var(--color_subtle)',
  '--font-size': 'var(--font-size_demo-tab)',
  '--font-weight': 'var(--weight_medium)',
  '--small-phone_font-size': 'var(--font-size_xs)',
  '--border-radius': 'var(--radius_square)',
  '--selected_box-shadow': 'inset 0 0.125rem var(--color_coral)',
  '--selected_color': 'var(--color_paper)',
  '--selected_background': 'var(--color_code)',
  '--focus_outline-offset': '-0.25rem',
  '--interactive_color': 'var(--color_paper)',
});

const buttonStart = `const button = css.compose({
  '--display': 'inline-flex',
  '--padding': 3,`;

function EditorCode({ frame, config }: { frame: Frame; config: boolean }) {
  const [lineCn, lineSx] = lineNumber();
  const [caretCn, caretSx] = caret();
  const { chapter, input, popup } = frame;
  const coral = popup === 'typo' ? '--color_corl' : '--color_coral';
  const value =
    input ??
    `'--background': \`linear-gradient(
    var(--color_mint),
    var(${coral})
  )\`,`;
  const errors = popup === 'typo' || popup === 'error';
  const messages = [];
  if (errors) messages.push("Unknown theme token 'color.mint'.");
  if (popup === 'typo')
    messages.push("Unknown theme token 'color.corl'.\nDid you mean 'var(--color_coral)'?");
  if (popup === 'resolved') messages.push('No errors');
  const button =
    chapter === 'Autocomplete'
      ? `${buttonStart}\n  ${input}`
      : `${buttonStart}\n  '--color': 'var(--color_ink)',\n  ${value}`;
  const source = config
    ? `export default () => createConfig({
  strict: true,
  system: {
    theme: {
      color: {
        ink: '#191418',
        coral: '#ff7853',
        iris: '#959bea',
        ${input}
      },
    },
  },
});`
    : `${button}\n});`;
  const cursor = config ? 8 : button.split('\n').length - 1;
  return (
    <Code.Root
      style={{
        '--background': 'var(--color_code)',
        '--counter-reset': 'ln',
        '--padding': 'var(--space_demo-code-inset)',
        '--padding-inline-start': 14,
        '--min-height': 'calc(13lh + 3rem)',
        '--phone_padding-inline': 2.5,
        '--small-phone_font-size': 'var(--font-size_xs)',
      }}
    >
      <Code.Source
        renderLine={(text, content, i) => {
          const [before, token, after] = text.split(/(--color_mint|--color_corl)/);
          const gradient = !config && text.includes('linear-gradient(');
          return (
            <Code.Line key={i} className={lineCn} style={lineSx}>
              {gradient ? (
                <>
                  {'  '}
                  <Code.Token kind="key">'--background'</Code.Token>
                  {': '}
                  <Code.Token kind="string">{'`linear-gradient('}</Code.Token>
                </>
              ) : errors && token ? (
                <Code.Token kind="string">
                  {before}
                  <span
                    {...css({
                      '--text-decoration': 'underline wavy var(--color_coral)',
                      '--text-underline-offset': '0.2em',
                    })}
                  >
                    {token}
                  </span>
                  {after}
                </Code.Token>
              ) : !config && i >= 5 && text !== '})' ? (
                <Code.Token kind="string">{text}</Code.Token>
              ) : (
                content
              )}
              {i === cursor && input && (
                <span aria-hidden="true" className={caretCn} style={caretSx} />
              )}
              {i === cursor && (popup === 'properties' || popup === 'colors') && (
                <Popup kind={popup} />
              )}
            </Code.Line>
          );
        }}
      >
        {source}
      </Code.Source>
      {messages.map((message) => (
        <span
          key={message}
          {...css({
            '--display': 'flex',
            '--align-items': 'baseline',
            '--white-space': 'pre-wrap',
            '--gap': 2,
            '--margin-top': 1.5,
            '--color': errors ? 'var(--color_peach)' : 'var(--color_string)',
          })}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            {...css({ '--width': '1.1em', '--height': '1.1em', '--flex-shrink': 0 })}
          >
            <circle cx="10" cy="10" r="8.5" />
            <path d={errors ? 'M7 7l6 6m0-6-6 6' : 'm6 10 3 3 5-6'} />
          </svg>
          <span>{message}</span>
        </span>
      ))}
    </Code.Root>
  );
}

const lineNumber = css.compose({
  '--position': 'relative',
  '--counter-increment': 'ln',
  '--before_content': 'counter(ln)',
  '--before_position': 'absolute',
  '--before_right': 'calc(100% + 2em)',
  '--before_color': 'var(--color_demo-line-number)',
  '--before_font-size': 'var(--font-size_demo-line-number)',
  '--phone_before_display': 'none',
});

const caret = css.compose({
  '--display': 'inline-block',
  '--vertical-align': 'text-bottom',
  '--width': '0.125rem',
  '--height': '1.1em',
  '--background': 'var(--color_paper)',
});

const colors = ['ink', 'coral', 'iris'] as const;

function Popup({ kind }: { kind: 'colors' | 'properties' }) {
  const [popupCn, popupSx] = popup({ values: kind === 'colors' });
  const [rowCn, rowSx] = row();
  return (
    <span className={popupCn} style={popupSx}>
      {kind === 'properties'
        ? ['--color', '--column-count', '--column-gap'].map((name) => (
            <span key={name} className={rowCn} style={rowSx}>
              <Code.Token kind="property">◇</Code.Token>
              {name}
            </span>
          ))
        : colors.map((name) => (
            <span key={name} className={rowCn} style={rowSx}>
              <span
                {...css({
                  '--width': '0.9em',
                  '--height': '0.9em',
                  '--border': 'var(--border_demo-chip)',
                  '--border-radius': 'var(--radius_demo-meter)',
                  '--background-color': `var(--color_${name})`,
                })}
              />
              ${name}
              <span {...css({ '--margin-inline-start': 'auto', '--color': 'var(--color_dim)' })}>
                var(--color_{name})
              </span>
            </span>
          ))}
    </span>
  );
}

const popup = css.compose({
  '--position': 'absolute',
  '--top': 'calc(100% + 0.375rem)',
  '--left': '5ch',
  '--z-index': 1,
  '--width': 'max-content',
  '--min-width': 'min(25ch,100%)',
  '--max-width': 'calc(100% - 5ch)',
  '--padding': 1,
  '--background': 'var(--color_tile)',
  '--border': 'var(--border_demo-control)',
  '--border-radius': 'var(--radius_sm)',
  '--box-shadow': '0 0.5rem 1.5rem rgb(0 0 0 / 25%)',
  '--motion-safe_animation': 'revealCode .15s ease-out',
  variants: {
    values: {
      true: {
        '--left': 'min(13ch, max(0px, 100% - 34ch))',
        '--min-width': 'min(34ch,100%)',
        '--max-width': '100%',
      },
    },
  },
});

const row = css.compose({
  '--display': 'flex',
  '--gap': 2.5,
  '--align-items': 'center',
  '--padding-inline': 2.5,
  '--padding-block': 1,
  '--border-radius': 'var(--radius_2xs)',
  '--first-choice_background': 'var(--color_hover)',
});
