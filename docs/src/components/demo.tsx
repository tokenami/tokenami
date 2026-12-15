import type { ComponentProps } from 'react'
import { css, type TokenamiStyle } from '@/css'

export function Root(props: TokenamiStyle<ComponentProps<'section'>>) {
  return <section {...section(props)} />
}

const section = css.compose({ '--padding': 'var(--space_section)' })

export function Title(props: TokenamiStyle<ComponentProps<'h2'>>) {
  return <h2 {...title(props)} />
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
  return <p {...description(props)} />
}

const description = css.compose({
  '--margin': '0.9375rem 0 0',
  '--color': 'var(--color_dim)',
  '--font-size': 'var(--font-size_description)',
  '--letter-spacing': 'var(--tracking_copy)',
  '--max-width': '52.8125rem',
  '--text-wrap': 'pretty',
})
