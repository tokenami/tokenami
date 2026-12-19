'use client'
import * as Code from './code'
import * as Demo from './demo'
import * as Switch from './switch'
import { ConfigCode } from './config-code'
import { createContext, useRef, useState } from 'react'
import { useRequiredContext } from './use-required-context'
import { css } from '@/css'
import { Panel } from './panel'

const folds = [
  { name: 'Fox', accent: 'var(--color_peach)' },
  { name: 'Boat', accent: 'var(--color_mint)' },
  { name: 'Crane', accent: 'var(--color_demo-crane)' },
] as const
const Context = createContext<[boolean, React.Dispatch<React.SetStateAction<boolean>>] | null>(null)
export function Root({ children }: React.PropsWithChildren) {
  const state = useState(true)
  return (
    <Demo.Root id="keyboard" aria-labelledby="selector-groups">
      <header {...css({ '--position': 'relative' })}>
        <Demo.Title id="selector-groups">Group selectors under one name</Demo.Title>
        <Demo.Description style={{ '--desktop_max-width': 'min(54.0625rem,69%)' }}>
          Define a group once and reuse it across components. For example, pair{' '}
          <Code.Mention>:hover</Code.Mention> with <Code.Mention>:focus-visible</Code.Mention> so
          every <Code.Mention>--hover_*</Code.Mention> utility also styles keyboard focus.
        </Demo.Description>
      </header>
      <Panel
        style={{
          '--display': 'grid',
          '--grid-template-columns': '45% 55%',
          '--tablet_grid-template-columns': '100%',
          '--margin-top': 9,
        }}
      >
        <Context.Provider value={state}>{children}</Context.Provider>{' '}
      </Panel>
    </Demo.Root>
  )
}

export function Editor() {
  const [group, setGroup] = useRequiredContext(Context)
  const [editorCn, editorSx] = editor()
  const [fileIconCn, fileIconSx] = fileIcon()
  const [selectorSourceCn, selectorSourceSx] = selectorSource()
  const [separatorCn, separatorSx] = separator()
  const [linkSourceCn, linkSourceSx] = selectorSource({ example: true })

  return (
    <div className={editorCn} style={editorSx}>
      <Demo.Header
        layout="fixed"
        label={
          <>
            <svg
              className={fileIconCn}
              style={fileIconSx}
              width="22"
              height="20"
              viewBox="0 0 22 20"
              fill="none"
              stroke="var(--color_coral)"
              strokeWidth="1.7"
              aria-hidden="true"
            >
              <path d="M6 5 1 10l5 5M16 5l5 5-5 5M13 2 9 18" />
            </svg>
            tokenami.config.ts
          </>
        }
      >
        <Switch.Root
          style={{
            '--font-size': 'var(--font-size_sm)',
            '--font-weight': 'var(--weight_normal)',
            '--color': 'var(--color_dim)',
          }}
        >
          <Switch.Input checked={group} onChange={(e) => setGroup(e.target.checked)} />
          Include focus
        </Switch.Root>
      </Demo.Header>
      <div
        {...css({
          '--padding': 'var(--space_demo-keyboard-body-inset)',
          '--compact_padding-block': 6.25,
          '--compact_padding-inline': 4,
          '--tablet_padding-block': 5.5,
          '--tablet_padding-inline': 5.5,
          '--small-phone_padding-block': 4.5,
          '--small-phone_padding-inline': 3.25,
        })}
      >
        <Code.Root className={selectorSourceCn} style={selectorSourceSx}>
          <ConfigCode>
            <Code.Token kind="property" {...css({ '--color': 'var(--color_demo-crane)' })}>
              {'selectors'}
            </Code.Token>
            {': {\n    hover: '}
            <Code.Token kind="string">
              {"'&:hover"}
              <Code.Highlight hidden={!group}>{', &:focus-visible'}</Code.Highlight>
              {"'"}
            </Code.Token>
            {',\n  }'}
          </ConfigCode>
        </Code.Root>
        <div className={separatorCn} style={separatorSx}>
          DownloadLink.tsx
        </div>
        <Code.Root className={linkSourceCn} style={linkSourceSx}>
          <Code.Token kind="property" {...css({ '--color': 'var(--color_demo-crane)' })}>
            {'css'}
          </Code.Token>
          {'({\n  '}
          <Code.Token kind="string">{"'--hover_background'"}</Code.Token>
          {': accent,\n  '}
          <Code.Token kind="string">{"'--hover_color'"}</Code.Token>
          {": 'var(--color_night)',\n})"}
        </Code.Root>
      </div>
    </div>
  )
}

const editor = css.compose({
  '--border-right': 'var(--border_panel)',
  '--background': 'var(--color_code)',
  '--tablet_border': 'var(--border_none)',
  '--tablet_border-bottom': 'var(--border_demo-divider)',
})

const fileIcon = css.compose({
  '--width': '1.375rem',
  '--height': '1.25rem',
  '--small-phone_display': 'none',
})

const selectorSource = css.compose({
  variants: { example: { true: { '--min-height': '6.8em' } } },
  '--tablet_padding-block': 3.5,
  '--tablet_padding-inline': 3.5,
  '--tablet_min-height': 'auto',
})

const separator = css.compose({
  '--font-size': 'var(--font-size_sm)',
  '--color': 'var(--color_subtle)',
  '--border-top': 'var(--border_panel)',
  '--padding': 'var(--space_demo-usage-label-inset)',
  '--margin-top': 7,
})

export function Preview() {
  const [group] = useRequiredContext(Context)
  const [focused, setFocused] = useState<string | null>(null)
  const links = useRef<HTMLElement>(null)
  const nextIndex = useRef(0)

  function focusNextLink() {
    const link = links.current?.querySelectorAll('a')[nextIndex.current]
    if (!link) return
    link.focus({ preventScroll: true })
    // Touch-initiated focus doesn't always match :focus-visible.
    setFocused(folds[nextIndex.current].name)
    nextIndex.current = (nextIndex.current + 1) % folds.length
  }

  const [focusButtonCn, focusButtonSx] = focusButton()
  const [keyCapCn, keyCapSx] = keyCap()
  const [origamiCn, origamiSx] = origami()
  const [linkLabelCn, linkLabelSx] = linkLabel()
  const [downloadIconCn, downloadIconSx] = downloadIcon()

  return (
    <div {...css({ '--display': 'flex', '--flex-direction': 'column' })}>
      <Demo.Header
        layout="fixed"
        label={
          <>
            <Demo.LiveDot />
            Live preview
          </>
        }
      >
        <button
          type="button"
          aria-label="Next link (Tab)"
          aria-controls="origami-links"
          onClick={focusNextLink}
          className={focusButtonCn}
          style={focusButtonSx}
        >
          Next
          <kbd className={keyCapCn} style={keyCapSx}>
            Tab ⇥
          </kbd>
        </button>
      </Demo.Header>
      <div
        {...css({
          '--display': 'flex',
          '--flex-direction': 'column',
          '--justify-content': 'center',
          '--align-items': 'center',
          '--padding': 'var(--space_demo-keyboard-surface-inset)',
          '--flex': '1',
          '--background': 'var(--gradient_demo-sky)',
          '--compact_padding-block': 8,
          '--compact_padding-inline': 5,
          '--small-phone_padding-inline': 3.5,
        })}
      >
        <nav
          ref={links}
          id="origami-links"
          aria-label="Origami demo links"
          {...css({
            '--width': 'min(100%,32.5rem)',
            '--display': 'grid',
            '--grid-template-columns': 'repeat(3,minmax(0,1fr))',
            '--gap': 'var(--space_demo-downloads)',
          })}
        >
          {folds.map(({ name, accent }) => {
            const [linkCn, linkStyle] = link({
              style: group
                ? {
                    '--interactive_background': accent,
                    '--keyboard_background': accent,
                    '--keyboard_color': 'var(--color_night)',
                    '--interactive_color': 'var(--color_night)',
                  }
                : { '--hover_background': accent, '--hover_color': 'var(--color_night)' },
            })
            return (
              <a
                key={name}
                href="#"
                onClick={(event) => event.preventDefault()}
                data-focus={focused === name ? '' : undefined}
                onFocus={(e) => setFocused(e.currentTarget.matches(':focus-visible') ? name : null)}
                onBlur={() => setFocused(null)}
                className={linkCn}
                style={linkStyle}
              >
                <img
                  alt=""
                  src={'/' + name.toLowerCase() + '.svg'}
                  className={origamiCn}
                  style={origamiSx}
                />
                <span className={linkLabelCn} style={linkLabelSx}>
                  {name}
                  <svg
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    aria-hidden="true"
                    className={downloadIconCn}
                    style={downloadIconSx}
                  >
                    <path d="M8 1v9m-4-4 4 4 4-4M2 11v3h12v-3" />
                  </svg>
                </span>
              </a>
            )
          })}
        </nav>
      </div>
    </div>
  )
}

const focusButton = css.compose({
  '--display': 'none',
  '--tablet_display': 'inline-flex',
  '--touch_display': 'inline-flex',
  '--align-items': 'center',
  '--gap': 2,
  '--padding-inline': 3,
  '--min-height': '2.5rem',
  '--small-phone_padding-inline': 2,
  '--background': 'var(--color_tile)',
  '--hover_background': 'var(--color_hover)',
  '--border': 'var(--border_panel)',
  '--color': 'var(--color_paper)',
})

const keyCap = css.compose({
  '--compact_font-size': 'var(--font-size_sm)',
  '--small-phone_font-size': 'var(--font-size_sm)',
  '--font-size': 'var(--font-size_xs)',
  '--border': 'var(--border_demo-control)',
  '--border-radius': 'var(--radius_2xs)',
  '--padding-inline': 1.5,
  '--padding-block': 0.75,
})

const link = css.compose({
  '--display': 'flex',
  '--align-items': 'center',
  '--flex-direction': 'column',
  '--justify-content': 'center',
  '--gap': 3,
  '--phone_gap': 1.5,
  '--background': 'var(--color_tile)',
  '--color': 'var(--color_paper)',
  '--border-radius': 'var(--radius_xl)',
  '--box-shadow':
    'inset 0 0 0 0.0625rem var(--color_whiteA2),0 0.3125rem 0.625rem var(--color_blackA2)',
  '--padding': 'var(--space_demo-download)',
  '--font-size': 'var(--font-size_demo-download)',
  '--font-weight': 'var(--weight_semibold)',
  '--keyboard_outline': 'var(--border_focus)',
  '--keyboard_outline-offset': '0.25rem',
})

const origami = css.compose({
  '--width': '68%',
  '--max-width': '7rem',
  '--filter': 'drop-shadow(0 0.375rem 0.25rem var(--color_blackA4))',
})

const linkLabel = css.compose({
  '--color': 'var(--color_current)',
  '--display': 'flex',
  '--align-items': 'center',
  '--gap': 1.75,
  '--phone_gap': 1,
  '--phone_font-size': 'var(--font-size_xs)',
})

const downloadIcon = css.compose({
  '--color': 'var(--color_current)',
  '--width': '1rem',
  '--height': '1rem',
  '--phone_width': '0.75rem',
})
