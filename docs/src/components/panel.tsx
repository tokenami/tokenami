import type { ComponentProps } from 'react';
import { css, type TokenamiStyle } from '@/css';

interface PanelProps extends TokenamiStyle<ComponentProps<'article'>> {
  as?: 'article' | 'section';
}

export function Panel({ as: Tag = 'article', ...props }: PanelProps) {
  const [className, style] = panel(props);
  return <Tag {...props} className={className} style={style} />;
}

const panel = css.compose({
  '--border': 'var(--border_panel)',
  '--background-color': 'var(--color_panel)',
  '--border-radius': 'var(--radius_panel)',
  '--overflow': 'hidden',
});
