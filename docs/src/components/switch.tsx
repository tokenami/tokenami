import type { ComponentProps } from 'react'
import { css, type TokenamiStyle } from '@/css'

export function Root(props: TokenamiStyle<ComponentProps<'label'>>) {
  return <label {...label(props)} />
}

const label = css.compose({
  '--cursor': 'pointer',
  '--gap': 3,
  '--display': 'flex',
  '--align-items': 'center',
  '--flex-wrap': 'wrap',
  '--justify-content': 'space-between',
})

export function Input(props: TokenamiStyle<Omit<ComponentProps<'input'>, 'type'>>) {
  return <input type="checkbox" {...input(props)} />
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
