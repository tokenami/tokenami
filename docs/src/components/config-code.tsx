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
      <Code.Token kind="keyword">import</Code.Token>
      {' { createConfig } '}
      <Code.Token kind="keyword">from</Code.Token>{' '}
      <Code.Token kind="string">{"'@tokenami/css'"}</Code.Token>
      {'\n\n'}
      <Code.Token kind="keyword">export default</Code.Token>{' '}
      <Code.Token kind="call">createConfig</Code.Token>
      {'({\n  '}
      <Code.Token kind="property">include</Code.Token>
      {': ['}
      <Code.Token kind="string">{"'./src/**/*.{ts,tsx}'"}</Code.Token>
      {'],\n  '}
      <Code.Token kind="property">themeSelector</Code.Token>
      {': () => '}
      <Code.Token kind="string">{"':root'"}</Code.Token>
      {',\n  '}
      {!hasTheme && (
        <>
          <Code.Token kind="property">theme</Code.Token>
          {': {},\n  '}
        </>
      )}
      {children}
      {'\n})'}
    </Code.Inline>
  )
}
