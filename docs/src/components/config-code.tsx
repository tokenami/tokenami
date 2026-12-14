import * as Code from './code'
import type { ReactNode } from 'react'

export function ConfigCode({
  children,
  hasTheme = false,
}: {
  children: ReactNode
  hasTheme?: boolean
}) {
  return (
    <Code.Inline>
      <Code.Keyword>import</Code.Keyword>
      {' { createConfig } '}
      <Code.Keyword>from</Code.Keyword> <Code.StringLiteral>{"'@tokenami/css'"}</Code.StringLiteral>
      {'\n\n'}
      <Code.Keyword>export default</Code.Keyword> <Code.Call>createConfig</Code.Call>
      {'({\n  '}
      <Code.Property>include</Code.Property>
      {': ['}
      <Code.StringLiteral>{"'./src/**/*.{ts,tsx}'"}</Code.StringLiteral>
      {'],\n  '}
      <Code.Property>themeSelector</Code.Property>
      {': () => '}
      <Code.StringLiteral>{"':root'"}</Code.StringLiteral>
      {',\n  '}
      {!hasTheme && (
        <>
          <Code.Property>theme</Code.Property>
          {': {},\n  '}
        </>
      )}
      {children}
      {'\n})'}
    </Code.Inline>
  )
}
