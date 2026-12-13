import type { ComponentProps } from 'react'
import { css, type TokenamiStyle } from '@/css'

export function Root({ className, style, ...props }: TokenamiStyle<ComponentProps<'label'>>) {
  const [cn, sx] = label()
  return <label {...props} className={cn(className)} style={sx(style)} />
}

export function Input({
  className,
  style,
  ...props
}: TokenamiStyle<Omit<ComponentProps<'input'>, 'type'>>) {
  const [cn, sx] = input()
  return <input {...props} type="checkbox" className={cn(className)} style={sx(style)} />
}

const label = css.compose({
  '--cursor': 'pointer',
  '--gap': 3,
  '--display': 'flex',
  '--align-items': 'center',
  '--flex-wrap': 'wrap',
  '--justify-content': 'space-between',
})

const input = css.compose({
  '--width': '2rem',
  '--height': '1.125rem',
  '--border-radius': 'var(--radius_pill)',
  '--margin': '0',
  '--background': 'var(--gradient_demoSwitchOff)',
  '--appearance': 'none',
  '--cursor': 'pointer',
  '--checked_background': 'var(--gradient_demoSwitchOn)',
  '--focus_outline': '0.125rem solid var(--color_coral)',
  '--focus_outline-offset': '0.1875rem',
})
