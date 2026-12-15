import type { ComponentProps } from 'react'
import { css, type TokenamiStyle, type Variants } from '@tokenami/css'

type ButtonProps = TokenamiStyle<ComponentProps<'button'>> & Variants<typeof button>

export function Button({ size, tone, children, style, className, ...props }: ButtonProps) {
  const [cn, sx] = button({ size, tone })
  return (
    <button type="button" {...props} className={cn(className)} style={sx(style)}>
      {children}
    </button>
  )
}

const button = css.compose({
  '--display': 'inline-flex',
  '--white-space': 'nowrap',
  '--align-items': 'center',
  '--border': 'var(--border_none)',
  '--line-height': 'var(--leading_normal)',
  '--letter-spacing': 'var(--tracking_button)',
  '--border-radius': 'var(--radius_md)',
  '--font-weight': 'var(--weight_semibold)',
  '--color': 'var(--color_ink)',
  '--background-image': 'var(--gradient_sheen)',

  variants: {
    size: {
      sm: { '--font-size': 'var(--font-size_sm)', '--padding-block': 3, '--padding-inline': 4 },
      lg: { '--font-size': 'var(--font-size_lg)', '--padding-block': 4, '--padding-inline': 6 },
    },

    tone: {
      coral: { '--background-color': 'var(--color_coral)' },
      mint: { '--background-color': 'var(--color_mint)' },
    },
  },
})
