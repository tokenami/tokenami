'use client'
import { Tooltip } from '@base-ui/react/tooltip'
import { useState, type ReactNode } from 'react'
import { css, type TokenamiStyle } from '@/css'

export function Frameworks({ children }: { children: ReactNode }) {
  const [frameworkListCn, frameworkListSx] = frameworkList()

  return (
    <Tooltip.Provider delay={200}>
      <div className={frameworkListCn} style={frameworkListSx}>
        {children}
      </div>
    </Tooltip.Provider>
  )
}

const frameworkList = css.compose({
  '--display': 'flex',
  '--justify-content': 'space-between',
  '--width': '16rem',
  '--compact_width': '14rem',
  '--phone_width': 'min(65%,14.0625rem)',
})

type FrameworkProps = TokenamiStyle<{
  name: string
  viewBox: string
  children: ReactNode
}>

export function Framework({ name, viewBox, children, ...props }: FrameworkProps) {
  const [openedBy, setOpenedBy] = useState<'press' | 'hoverOrFocus' | null>(null)
  const [className, style] = framework(props)
  const [tooltipCn, tooltipSx] = tooltip()

  return (
    <Tooltip.Root
      open={openedBy !== null}
      onOpenChange={(open, details) => {
        // A tap can also fire a synthetic mouseleave on hybrid devices.
        if (openedBy === 'press' && details.reason === 'trigger-hover') return
        setOpenedBy(open ? 'hoverOrFocus' : null)
      }}
    >
      <Tooltip.Trigger
        type="button"
        aria-label={name}
        className={className}
        style={style}
        closeOnClick={false}
        onClick={() => setOpenedBy(openedBy ? null : 'press')}
      >
        <svg viewBox={viewBox} aria-hidden="true">
          {children}
        </svg>
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner side="top" sideOffset={8} {...css({ '--z-index': 20 })}>
          <Tooltip.Popup role="tooltip" className={tooltipCn} style={tooltipSx}>
            {name}
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  )
}

const tooltip = css.compose({
  '--background-color': 'var(--color_tile)',
  '--color': 'var(--color_paper)',
  '--border': 'var(--border_panel)',
  '--border-radius': 'var(--radius_xs)',
  '--padding-block': 1.25,
  '--padding-inline': 2.5,
  '--font-size': 'var(--font-size_sm)',
  '--line-height': 'var(--leading_snug)',
  '--white-space': 'nowrap',
})

const framework = css.compose({
  '--cursor': 'default',
  '--hover_background-color': 'var(--color_clear)',
  '--width': '14%',
  '--aspect-ratio': '1',
  '--display': 'grid',
  '--place-items': 'center',
})
