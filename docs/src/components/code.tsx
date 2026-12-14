import type { ComponentProps, ReactNode } from 'react'
import { css, type TokenamiStyle } from '@/css'

export function Root({ style, ...props }: TokenamiStyle<ComponentProps<'pre'>>) {
  return (
    <pre {...props} style={css({ '--color': 'var(--color_syntax)', '--margin': '0' }, style)} />
  )
}

export function Inline(props: TokenamiStyle<ComponentProps<'code'>>) {
  return <code {...props} />
}

export function Mention({ className, style, ...props }: TokenamiStyle<ComponentProps<'code'>>) {
  const [cn, sx] = code()
  return <code {...props} className={cn(className)} style={sx(style)} />
}

export function Highlight({ className, style, ...props }: TokenamiStyle<ComponentProps<'mark'>>) {
  const [cn, sx] = highlight()
  return <mark {...props} className={cn(className)} style={sx(style)} />
}

const highlight = css.compose({
  '--color': 'var(--color_prop)',
  '--background': 'var(--color_demoHighlight)',
  '--border-radius': 'var(--radius_demoMeter)',
})

const code = css.compose({
  '--font-size': 'var(--font-size_inlineToken)',
  '--color': 'var(--color_peach)',
  '--white-space': 'nowrap',
})

type SpanProps = TokenamiStyle<ComponentProps<'span'>>

export function Line({
  highlighted,
  style,
  ...props
}: SpanProps & { highlighted?: boolean | 'previous' }) {
  return (
    <span
      {...props}
      style={css(
        { '--display': 'block', '--min-height': '1lh' },
        highlighted === true && {
          '--background': 'var(--color_demoHighlight)',
          '--box-shadow': 'inset 0.1875rem 0 var(--color_prop)',
        },
        highlighted === 'previous' && {
          '--background': 'var(--color_soft)',
          '--box-shadow': 'inset 0.1875rem 0 var(--color_peach)',
        },
        style,
      )}
    />
  )
}

function token(base: ReturnType<typeof css>) {
  return function Token({ style, ...props }: SpanProps) {
    return <span {...props} style={style ? css(base, style) : base} />
  }
}

export const Keyword = token(css({ '--color': 'var(--color_keyword)' }))
export const StringLiteral = token(css({ '--color': 'var(--color_string)' }))
export const Property = token(css({ '--color': 'var(--color_prop)' }))
export const Key = token(css({ '--color': 'var(--color_peach)' }))
export const Call = token(css({ '--color': 'var(--color_function)' }))
export const Variable = Property
export const Tag = Key
export const Number = Key

const syntax = {
  keyword: Keyword,
  string: StringLiteral,
  property: Property,
  key: Key,
  call: Call,
  variable: Variable,
  tag: Tag,
  number: Number,
}

const kinds = Object.keys(syntax) as (keyof typeof syntax)[]
const tokens =
  /(?<key>'[^']*'(?=:))|(?<string>'[^']*'|"[^"]*")|(?<keyword>\b(?:import|from|const|return|export|function)\b)|(?<tag>(?<=<|<\/)\w+)|(?<property>[\w-]+(?=[:=]))|(?<call>\b\w+(?=\())|(?<variable>\b(?:size|tone|children|cn|sx|css|button)\b)|(?<number>\b\d+\b)/g

// Lightweight highlighting for the JSX snippets used in the demos.
export function Source({
  children,
  highlights = [],
  renderLine,
}: {
  children: string
  highlights?: readonly number[]
  renderLine?: (text: string, content: ReactNode, index: number) => ReactNode
}) {
  return children.split('\n').map((line, index) => {
    let start = 0
    const parts: ReactNode[] = []
    for (const token of line.matchAll(tokens)) {
      const kind = kinds.find((key) => token.groups?.[key] !== undefined)
      if (!kind) continue
      const Part = syntax[kind]
      parts.push(line.slice(start, token.index), <Part key={token.index}>{token[0]}</Part>)
      start = token.index + token[0].length
    }
    parts.push(line.slice(start))

    return renderLine ? (
      renderLine(line, parts, index)
    ) : (
      <Line key={index} highlighted={highlights.includes(index + 1)}>
        {parts}
      </Line>
    )
  })
}
