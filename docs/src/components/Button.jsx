import { css } from '@tokenami/css'

const button = css.compose({
  '--display': 'inline-flex',
  '--white-space': 'nowrap',
  '--align-items': 'center',
  '--border': 'none',
  '--line-height': 1.5,
  '--letter-spacing': '-.025em',
  '--border-radius': 'var(--radius_md)',
  '--font-weight': 'var(--weight_semibold)',
  '--color': 'var(--color_ink)',
  '--background-image': 'var(--gradient_sheen)',

  variants: {
    size: {
      sm: { '--font-size': 'var(--font-size_sm)', '--padding': 'var(--space_button-sm)', '--gap': 3 },
      lg: { '--font-size': 'var(--font-size_lg)', '--padding': 'var(--space_button-lg)', '--gap': 5 },
    },

    tone: {
      coral: { '--background-color': 'var(--color_coral)' },
      mint: { '--background-color': 'var(--color_mint)' },
    },
  },
})

export function Button({ size, tone, children }) {
  const [cn, sx] = button({ size, tone })
  return (
    <button type="button" className={cn()} style={sx()}>
      {children}
      <svg aria-hidden="true" style={css({ "--width": "1.294em", "--height": "1.059em" })}
           viewBox="0 0 22 18" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M1 9h20m-8 -8 8 8 -8 8" />
      </svg>
    </button>
  )
}