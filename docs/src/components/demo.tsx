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
