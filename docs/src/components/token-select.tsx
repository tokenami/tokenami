'use client'
import { Select } from '@base-ui/react/select'
import { css } from '@/css'

export const Root = Select.Root
export const Trigger = Select.Trigger
export function Popup({ children }: Select.Popup.Props) {
  return (
    <Select.Portal>
      <Select.Positioner
        alignItemWithTrigger={false}
        sideOffset={6}
        style={css({ '--z-index': 20 })}
      >
        <Select.Popup
          style={css({
            '--background-color': 'var(--color_panel)',
            '--color': 'var(--color_paper)',
            '--border': 'var(--border_panel)',
            '--border-radius': 'var(--radius_md)',
            '--padding': 1,
            '--font': '0.9375rem/1.5 var(--font_sans)',
            '--box-shadow': '0 0.5rem 1.875rem #0006',
            '--min-width': 'max(6.25rem,var(--anchor-width))',
            '--max-height': 'var(--available-height)',
            '--overflow': 'auto',
          })}
        >
          <Select.List>{children}</Select.List>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  )
}
export function Item({ children, ...props }: Select.Item.Props) {
  return (
    <Select.Item {...props} className="tokenOption">
      <Select.ItemText>{children}</Select.ItemText>
      <Select.ItemIndicator>✓</Select.ItemIndicator>
    </Select.Item>
  )
}
