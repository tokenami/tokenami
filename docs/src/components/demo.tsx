import type { ComponentProps } from 'react'
import { css, type TokenamiStyle } from '@/css'

export function Root(props: TokenamiStyle<ComponentProps<'section'>>) {
  const [className, style] = section(props)
  return <section {...props} className={className} style={style} />
}

const section = css.compose({ '--padding': 'var(--space_section)' })

export function Title(props: TokenamiStyle<ComponentProps<'h2'>>) {
  const [className, style] = title(props)
  return <h2 {...props} className={className} style={style} />
}

const title = css.compose({
  '--text-wrap': 'pretty',
  '--margin': '0',
  '--font-size': 'var(--font-size_title)',
  '--line-height': 'var(--leading_tight)',
  '--font-weight': 'var(--weight_medium)',
  '--letter-spacing': 'var(--tracking_title)',
})

export function Description(props: TokenamiStyle<ComponentProps<'p'>>) {
  const [className, style] = description(props)
  return <p {...props} className={className} style={style} />
}

const description = css.compose({
  '--margin': '0.9375rem 0 0',
  '--color': 'var(--color_dim)',
  '--font-size': 'var(--font-size_description)',
  '--letter-spacing': 'var(--tracking_copy)',
  '--max-width': '52.8125rem',
  '--text-wrap': 'pretty',
})

export function LiveDot() {
  const [className, style] = liveDot()
  return <i aria-hidden="true" className={className} style={style} />
}

const liveDot = css.compose({
  '--width': '0.5rem',
  '--height': '0.5rem',
  '--border-radius': 'var(--radius_round)',
  '--background': 'var(--color_mint)',
})

type HeaderProps = {
  layout: 'fluid' | 'fixed'
  label: React.ReactNode
  children: React.ReactNode
}

export function Header({ layout, label, children }: HeaderProps) {
  const [className, style] = header({ layout })
  const [labelCn, labelSx] = headerLabel({ layout })
  return (
    <div className={className} style={style}>
      <div className={labelCn} style={labelSx}>
        {label}
      </div>
      {children}
    </div>
  )
}

const header = css.compose({
  '--background': 'var(--color_panel)',
  '--justify-content': 'space-between',
  '--font-size': 'var(--font-size_base)',
  '--font-weight': 'var(--weight_medium)',
  '--border-bottom': 'var(--border_panel)',
  '--display': 'flex',
  '--align-items': 'center',
  '--gap': 3,
  '--compact_font-size': 'var(--font-size_sm)',
  '--small-phone_font-size': 'var(--font-size_sm)',
  '--small-phone_padding-inline': 3,
  variants: {
    layout: {
      fluid: {
        '--height': '4.25rem',
        '--padding-inline': 'var(--space_demo-fluid-inset)',
        '--letter-spacing': 'var(--tracking_nav)',
        '--compact_gap': 1.5,
        '--tablet_height': '3.75rem',
        '--small-phone_padding-block': 2.5,
        '--small-phone_height': 'auto',
        '--small-phone_min-height': '3.75rem',
        '--small-phone_flex-wrap': 'wrap',
        '--tiny-card_font-size': 'var(--font-size_xs)',
      },
      fixed: {
        '--padding-block': 3.25,
        '--padding-inline': 6.5,
        '--min-height': '4.5rem',
        '--compact_padding-block': 3,
        '--compact_padding-inline': 4,
        '--tablet_min-height': '3.875rem',
        '--tablet_flex-wrap': 'wrap',
        '--small-phone_gap': 1.75,
        '--small-phone_padding-block': 3,
      },
    },
  },
})

const headerLabel = css.compose({
  '--display': 'flex',
  '--align-items': 'center',
  '--gap': 3,
  variants: {
    layout: {
      fluid: {
        '--compact_gap': 1.5,
        '--tablet_gap': 1.75,
      },
      fixed: {
        '--small-phone_gap': 1.5,
      },
    },
  },
})
