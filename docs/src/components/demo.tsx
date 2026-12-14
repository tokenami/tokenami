import type { ComponentProps } from 'react'
import { css, type TokenamiStyle } from '@/css'

export function Root({ className, style, ...props }: TokenamiStyle<ComponentProps<'section'>>) {
  const [cn, sx] = section()
  return <section {...props} className={cn(className)} style={sx(style)} />
}

export function Title({ className, style, ...props }: TokenamiStyle<ComponentProps<'h2'>>) {
  const [cn, sx] = title()
  return <h2 {...props} className={cn(className)} style={sx(style)} />
}

export function Description({ className, style, ...props }: TokenamiStyle<ComponentProps<'p'>>) {
  const [cn, sx] = description()
  return <p {...props} className={cn(className)} style={sx(style)} />
}

export function Code({ className, style, ...props }: TokenamiStyle<ComponentProps<'code'>>) {
  const [cn, sx] = code()
  return <code {...props} className={cn(className)} style={sx(style)} />
}

export function Highlight({ className, style, ...props }: TokenamiStyle<ComponentProps<'mark'>>) {
  const [cn, sx] = highlight()
  return <mark {...props} className={cn(className)} style={sx(style)} />
}

const highlight = css.compose({
  '--color': 'var(--color_prop)',
  '--background': 'var(--color_demoHighlight)',
  '--border-radius': 'var(--radius_demoMeter)',
})

const section = css.compose({ '--padding': 'var(--space_section)' })

const title = css.compose({
  '--margin': '0',
  '--font-size': 'var(--font-size_title)',
  '--line-height': 'var(--leading_tight)',
  '--font-weight': 'var(--weight_medium)',
  '--letter-spacing': 'var(--tracking_title)',
})

const description = css.compose({
  '--margin': '0.9375rem 0 0',
  '--color': 'var(--color_dim)',
  '--font-size': 'var(--font-size_description)',
  '--letter-spacing': 'var(--tracking_copy)',
  '--max-width': '52.8125rem',
  '--text-wrap': 'pretty',
})

const code = css.compose({
  '--font-size': 'var(--font-size_inlineToken)',
  '--color': 'var(--color_peach)',
  '--white-space': 'nowrap',
})
