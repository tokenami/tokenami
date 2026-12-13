import type { CSSProperties } from '@tokenami/config'
import paper from './paper'
import navigation from './navigation'
import comparison from './comparison'
import examples from './examples'
import selectors from './selectors'
import studio from './studio'

// Emit contextual rules before breakpoint overrides, even if different sections share a query.

type Declaration = CSSProperties & {
  fontFamily?: string
  src?: string
  fontWeight?: string
  fontDisplay?: string
} & { [K in `--wing-${string}`]?: string }
export type Rules = Record<
  string,
  Declaration | Record<string, Declaration> | Record<string, Record<string, Declaration>>
>
function merge(...groups: Rules[]) {
  const base: Rules = {},
    queries: Rules = {}
  for (const group of groups) {
    for (const [selector, rules] of Object.entries(group)) {
      const target = /^@(media|container)/.test(selector) ? queries : base
      target[selector] = Object.assign({}, target[selector], rules)
    }
  }
  const maxWidth = (s: string) => Number(/max-width:\s*([\d.]+)/.exec(s)?.[1] ?? Infinity)
  const ordered = Object.entries(queries).sort(([a], [b]) => maxWidth(b) - maxWidth(a))
  return { ...base, ...Object.fromEntries(ordered) }
}
export const globalStyles = merge(
  {
    '@font-face': {
      fontFamily: 'Geist',
      src: 'url("/geist.woff2") format("woff2")',
      fontWeight: '100 900',
      fontDisplay: 'swap',
    },
  },
  navigation,
  paper,
  comparison,
  examples,
  selectors,
  studio,
)
