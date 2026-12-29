import type { ComponentProps } from 'react';
import { css, type TokenamiStyle } from '@/css';

export function Root(props: TokenamiStyle<ComponentProps<'label'>>) {
  const [className, style] = label(props);
  return <label {...props} className={className} style={style} />;
}

const label = css.compose({
  '--cursor': 'pointer',
  '--gap': 3,
  '--display': 'flex',
  '--align-items': 'center',
  '--flex-wrap': 'wrap',
  '--justify-content': 'space-between',
});

export function Input(props: TokenamiStyle<Omit<ComponentProps<'input'>, 'type'>>) {
  const [className, style] = input(props);
  return <input type="checkbox" {...props} className={className} style={style} />;
}

const input = css.compose({
  '--width': '2rem',
  '--height': '1.125rem',
  '--border-radius': 'var(--radius_pill)',
  '--margin': '0',
  '--background-color': 'var(--color_demo-switch-off)',
  '--background-image': 'var(--gradient_demo-switch-thumb)',
  '--background-size': '1.125rem 100%',
  '--background-repeat': 'no-repeat',
  '--background-position': '0% center',
  '--motion-safe_transition': 'background-position 160ms ease-out, background-color 160ms ease-out',
  '--appearance': 'none',
  '--cursor': 'pointer',
  '--checked_background-color': 'var(--color_coral)',
  '--checked_background-position': '100% center',
  '--focus_outline': 'var(--border_focus)',
  '--focus_outline-offset': '0.1875rem',
});
