'use client'
import { Select } from '@base-ui/react/select'
import { css, type Variants, type TokenamiStyle } from '@/css'

type PartProps<P> = TokenamiStyle<Omit<P, 'style' | 'className'> & { className?: string }>

export const Root = Select.Root

export function Trigger({
  appearance,
  className,
  style,
  ...props
}: PartProps<Select.Trigger.Props> & Variants<typeof trigger>) {
  const [cn, sx] = trigger({ appearance })
  return <Select.Trigger {...props} className={cn(className)} style={sx(style)} />
}

export function Positioner({ className, style, ...props }: PartProps<Select.Positioner.Props>) {
  const [cn, sx] = positioner()
  return (
    <Select.Portal>
      <Select.Positioner
        alignItemWithTrigger={false}
        sideOffset={6}
        {...props}
        className={cn(className)}
        style={sx(style)}
      />
    </Select.Portal>
  )
}

export function Popup({ children, className, style, ...props }: PartProps<Select.Popup.Props>) {
  const [cn, sx] = popup()
  return (
    <Positioner style={{ '--z-index': 20 }}>
      <Select.Popup {...props} className={cn(className)} style={sx(style)}>
        <Select.List>{children}</Select.List>
      </Select.Popup>
    </Positioner>
  )
}

export function Item({ children, className, style, ...props }: PartProps<Select.Item.Props>) {
  const [cn, sx] = item()
  return (
    <Select.Item {...props} className={cn('tokenOption', className)} style={sx(style)}>
      <Select.ItemText>{children}</Select.ItemText>
      <Select.ItemIndicator>✓</Select.ItemIndicator>
    </Select.Item>
  )
}

const trigger = css.compose({
  '--cursor': 'pointer',
  variants: {
    appearance: {
      hero: {
        '--font': 'inherit',
        '--color': 'inherit',
        '--min-height': '2.625rem',
        '--position': 'relative',
        '--white-space': 'nowrap',
        '--border-radius': 'var(--radius_xs)',
        '--gap': 'var(--space_inline)',
        '--display': 'flex',
        '--align-items': 'center',
        '--within_outline': '0.0625rem solid var(--color_peach)',
        '--within_outline-offset': '0.1875rem',
        '--hover_background': 'var(--mix-bg_opacity)',
        '--mix-bg-color': 'var(--color_coral)',
        '--mix-bg-percent': 7,
        '--after_content': "''",
        '--after_width': '0.3125rem',
        '--after_height': '0.3125rem',
        '--after_border': 'var(--border_accentChevron)',
        '--after_border-width': '0 0.09375rem 0.09375rem 0',
        '--after_transform': 'translateY(-0.125rem) rotate(45deg)',
        '--after_margin-right': '0.1875rem',
      },
      code: {
        '--after_content': "''",
        '--after_width': '.42em',
        '--after_height': '.42em',
        '--after_border': 'var(--border_demoChevron)',
        '--after_border-width': '0 0.125rem 0.125rem 0',
        '--after_transform': 'translateY(-18%) rotate(45deg)',
        '--after_margin': '0 .1em 0 .12em',
        '--within_outline': '0.125rem solid var(--color_coral)',
        '--within_outline-offset': '0.125rem',
        '--background': 'var(--color_demoPicker)',
        '--border': 'var(--border_demoControl)',
        '--font-weight': 'var(--weight_bold)',
        '--font-size': 'inherit',
        '--justify-content': 'center',
        '--color': 'var(--color_paper)',
        '--text-decoration': 'none',
        '--gap': 'var(--space_chip)',
        '--padding': 'var(--space_demoPick)',
        '--border-radius': 'var(--radius_xs)',
        '--vertical-align': 'middle',
        '--margin': '0.125rem .22em',
        '--height': 'max(1.75rem,2em)',
        '--line-height': '1',
        '--box-shadow': 'inset 0 0.0625rem #ffffff0c,0 0.125rem 0.1875rem #03091644',
        '--white-space': 'nowrap',
        '--hover_background': 'var(--color_hover)',
        '--hover_border-color': '#89a4bf',
        '--display': 'inline-flex',
        '--align-items': 'center',
        '--position': 'relative',
      },
    },
  },
})
const positioner = css.compose({ '--isolation': 'isolate' })
const popup = css.compose({
  '--background-color': 'var(--color_panel)',
  '--color': 'var(--color_paper)',
  '--border': 'var(--border_panel)',
  '--border-radius': 'var(--radius_md)',
  '--padding': 1,
  '--font-family': 'var(--font_sans)',
  '--font-size': 'var(--font-size_md)',
  '--line-height': 1.5,
  '--box-shadow': '0 0.5rem 1.875rem #0006',
  '--min-width': 'max(6.25rem,var(--anchor-width))',
  '--max-height': 'var(--available-height)',
  '--overflow': 'auto',
})
const item = css.compose({
  '--highlight_background': 'var(--color_hover)',
  '--highlight_outline': 'none',
  '--chosen_color': 'var(--color_peach)',
  '--unavailable_opacity': 0.45,
  '--unavailable_cursor': 'default',
  '--display': 'flex',
  '--gap': 3.5,
  '--justify-content': 'space-between',
  '--padding-block': 1.75,
  '--padding-inline': 2.5,
  '--border-radius': 'var(--radius_xs)',
  '--cursor': 'pointer',
})
