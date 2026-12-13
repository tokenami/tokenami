import { css } from '@tokenami/css'
export const panel = css({
  '--border': 'var(--border_panel)',
  '--background-color': 'var(--color_panel)',
  '--border-radius': 'var(--radius_panel)',
  '--overflow': 'hidden',
})
export const split = css(
  {
    '--display': 'grid',
    '--grid-template-columns': '55% 45%',
    '--stack_grid-template-columns': '100%',
  },
  panel,
)
export const section = css({ '--padding': 'var(--space_section)' })
