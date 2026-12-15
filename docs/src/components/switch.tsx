import type { ComponentProps } from 'react'
import { css, type TokenamiStyle } from '@/css'

export function Root({ className, style, ...props }: TokenamiStyle<ComponentProps<'label'>>) {
  const [cn, sx] = label()
  return <label {...props} className={cn(className)} style={sx(style)} />
}

const label = css.compose({
  '--cursor': 'pointer',
  '--gap': 3,
  '--display': 'flex',
  '--align-items': 'center',
  '--flex-wrap': 'wrap',
  '--justify-content': 'space-between',
})

export function Input({
  className,
  style,
  ...props
}: TokenamiStyle<Omit<ComponentProps<'input'>, 'type'>>) {
  const [cn, sx] = input()
  return <input {...props} type="checkbox" className={cn(className)} style={sx(style)} />
}

const input = css.compose({
  '--width': '2rem',
  '--height': '1.125rem',
  '--border-radius': 'var(--radius_pill)',
  '--margin': '0',
  '--background-color': 'var(--color_demoSwitchOff)',
  '--background-image': 'var(--gradient_demoSwitchThumb)',
  '--background-size': '1.125rem 100%',
  '--background-repeat': 'no-repeat',
  '--background-position': '0% center',
  '--motion_transition': 'background-position 160ms ease-out, background-color 160ms ease-out',
  '--appearance': 'none',
  '--cursor': 'pointer',
  '--checked_background-color': 'var(--color_coral)',
  '--checked_background-position': '100% center',
  '--focus_outline': 'var(--border_focus)',
  '--focus_outline-offset': '0.1875rem',
})
