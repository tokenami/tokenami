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

const section = css.compose({ '--padding': 'var(--space_section)' })

const title = css.compose({
  '--margin': '0',
  '--font-size': 'var(--font-size_title)',
  '--line-height': 1.14,
  '--font-weight': 'var(--weight_title)',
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
  '--font': '.92em var(--font_mono)',
  '--color': 'var(--color_peach)',
  '--white-space': 'nowrap',
})
