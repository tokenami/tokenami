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
  const [fileHeadingCn, fileHeadingSx] = fileHeading()
  const [fileLabelCn, fileLabelSx] = fileLabel()
  const [fileIconCn, fileIconSx] = fileIcon()
  const [sourcePaneCn, sourcePaneSx] = sourcePane()
  const [selectorSourceCn, selectorSourceSx] = selectorSource()
  const [separatorCn, separatorSx] = separator()
  const [linkSourceCn, linkSourceSx] = selectorSource({ example: true })

  return (
    <div className={editorCn} style={editorSx}>
      <div className={fileHeadingCn} style={fileHeadingSx}>
        <div className={fileLabelCn} style={fileLabelSx}>
          <svg
            className={fileIconCn}
            style={fileIconSx}
            width="22"
            height="20"
            viewBox="0 0 22 20"
            fill="none"
            stroke="#ff9672"
            strokeWidth="1.7"
            aria-hidden="true"
          >
            <path d="M6 5 1 10l5 5M16 5l5 5-5 5M13 2 9 18" />
          </svg>
          tokenami.config.ts
        </div>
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
      </div>
      <div className={sourcePaneCn} style={sourcePaneSx}>
        <Code.Root className={selectorSourceCn} style={selectorSourceSx}>
          <ConfigCode>
            <Code.Token kind="property" {...focusTextStyle}>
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
          <Code.Token kind="property" {...focusTextStyle}>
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
  '--background': 'var(--color_panel)',
  '--tablet_border': 'var(--border_none)',
  '--tablet_border-bottom': 'var(--border_demo-divider)',
})

const fileHeading = css.compose({
  '--padding-block': 3.25,
  '--padding-inline': 6.5,
  '--min-height': '4.5rem',
  '--justify-content': 'space-between',
  '--border-bottom': 'var(--border_panel)',
  '--font-size': 'var(--font-size_base)',
  '--font-weight': 'var(--weight_medium)',
  '--background': 'var(--color_panel)',
  '--display': 'flex',
  '--align-items': 'center',
  '--gap': 3,
  '--compact_padding-block': 3,
  '--compact_padding-inline': 4,
  '--compact_font-size': 'var(--font-size_sm)',
  '--tablet_min-height': '3.875rem',
  '--tablet_flex-wrap': 'wrap',
  '--small-phone_font-size': 'var(--font-size_sm)',
  '--small-phone_gap': 1.75,
  '--small-phone_padding-block': 3,
  '--small-phone_padding-inline': 3,
})

const fileLabel = css.compose({
  '--display': 'flex',
  '--align-items': 'center',
  '--gap': 3,
  '--small-phone_gap': 1.5,
})

const fileIcon = css.compose({
  '--width': '1.375rem',
  '--height': '1.25rem',
  '--small-phone_display': 'none',
})

const sourcePane = css.compose({
  '--padding': 'var(--space_demo-keyboard-body-inset)',
  '--background': 'var(--color_panel)',
  '--compact_padding-block': 6.25,
  '--compact_padding-inline': 4,
  '--tablet_padding-block': 5.5,
  '--tablet_padding-inline': 5.5,
  '--small-phone_padding-block': 4.5,
  '--small-phone_padding-inline': 3.25,
})

const selectorSource = css.compose({
  variants: { example: { true: { '--min-height': '6.8em' } } },
  '--padding-block': 0,
  '--padding-inline': 0,
  '--background': 'var(--gradient_none)',
  '--border': 'var(--border_none)',
  '--border-radius': 'var(--radius_lg)',
  '--min-height': '0',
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

  const [previewPaneCn, previewPaneSx] = previewPane()
  const [fileHeadingCn, fileHeadingSx] = fileHeading()
  const [fileLabelCn, fileLabelSx] = fileLabel()
  const [liveDotCn, liveDotSx] = liveDot()
  const [focusButtonCn, focusButtonSx] = focusButton()
  const [keyCapCn, keyCapSx] = keyCap()
  const [canvasCn, canvasSx] = canvas()
  const [linkListCn, linkListSx] = linkList()
  const [origamiCn, origamiSx] = origami()
  const [linkLabelCn, linkLabelSx] = linkLabel()
  const [downloadIconCn, downloadIconSx] = downloadIcon()

  return (
    <div className={previewPaneCn} style={previewPaneSx}>
      <div className={fileHeadingCn} style={fileHeadingSx}>
        <div className={fileLabelCn} style={fileLabelSx}>
          <i className={liveDotCn} style={liveDotSx}></i>
          Live preview
        </div>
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
      </div>
      <div className={canvasCn} style={canvasSx}>
        <nav
          ref={links}
          id="origami-links"
          aria-label="Origami demo links"
          className={linkListCn}
          style={linkListSx}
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

const previewPane = css.compose({ '--display': 'flex', '--flex-direction': 'column' })

const liveDot = css.compose({
  '--height': '0.5rem',
  '--width': '0.5rem',
  '--border-radius': 'var(--radius_round)',
  '--background': 'var(--color_mint)',
})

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

const canvas = css.compose({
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
})

const linkList = css.compose({
  '--width': 'min(100%,32.5rem)',
  '--display': 'grid',
  '--grid-template-columns': 'repeat(3,minmax(0,1fr))',
  '--gap': 'var(--space_demo-downloads)',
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
  '--box-shadow': 'inset 0 0 0 0.0625rem #ffffff20,0 0.3125rem 0.625rem #060c161f',
  '--padding': 'var(--space_demo-download)',
  '--font-size': 'var(--font-size_demo-download)',
  '--font-weight': 'var(--weight_semibold)',
  '--keyboard_outline': 'var(--border_focus)',
  '--keyboard_outline-offset': '0.25rem',
})

const origami = css.compose({
  '--width': '68%',
  '--max-width': '7rem',
  '--filter': 'drop-shadow(0 0.375rem 0.25rem #110d2538)',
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

const focusTextStyle = css({ '--color': 'var(--color_demo-crane)' })
