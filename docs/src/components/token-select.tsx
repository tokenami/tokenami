'use client'
import { Select } from '@base-ui/react/select'
import { css, type TokenamiStyle } from '@/css'

type PartProps<P> = TokenamiStyle<Omit<P, 'style' | 'className'> & { className?: string }>

export const Root = Select.Root

export function Trigger({ className, style, ...props }: PartProps<Select.Trigger.Props>) {
  const [cn, sx] = trigger()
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

const trigger = css.compose({ '--cursor': 'pointer' })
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
  '--chosen_color': 'var(--color_lightCoral)',
  '--unavailable_opacity': 0.45,
  '--unavailable_cursor': 'default',
  '--display': 'flex',
  '--gap': 3.5,
  '--justify-content': 'space-between',
  '--padding-block': 1.75,
  '--padding-inline': 2.5,
  '--border-radius': 'var(--radius_toast)',
  '--cursor': 'pointer',
})
