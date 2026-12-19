import { css } from '../css';

export function VisuallyHidden({
  as: Tag = 'span',
  children,
}: React.PropsWithChildren<{ as?: 'span' | 'dt' }>) {
  const [className] = srOnly();
  return <Tag className={className}>{children}</Tag>;
}

const srOnly = css.compose({
  '--position': 'absolute',
  '--size': 'var(--size_px)',
  '--margin': '-1px',
  '--overflow': 'hidden',
  '--clip': 'rect(0, 0, 0, 0)',
  '--white-space': 'nowrap',
  '--border-width': 'var(--line-size_0)',
  '--p': 0,
});
