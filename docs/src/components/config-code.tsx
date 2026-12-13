import type { ReactNode } from 'react'
import { css } from '@/css'

export function ConfigCode({
  children,
  hasTheme = false,
}: {
  children: ReactNode
  hasTheme?: boolean
}) {
  return (
    <code style={css({ '--font': 'inherit' })}>
      <span style={keyword}>import</span>
      {' { createConfig } '}
      <span style={keyword}>from</span> <span style={literal}>{"'@tokenami/css'"}</span>
      {'\n\n'}
      <span style={keyword}>export default</span>{' '}
      <span style={css({ '--color': 'var(--color_function)' })}>createConfig</span>
      {'({\n  '}
      <span style={key}>include</span>
      {': ['}
      <span style={literal}>{"'./src/**/*.{ts,tsx}'"}</span>
      {'],\n  '}
      <span style={key}>themeSelector</span>
      {': () => '}
      <span style={literal}>{"':root'"}</span>
      {',\n  '}
      {!hasTheme && (
        <>
          <span style={key}>theme</span>
          {': {},\n  '}
        </>
      )}
      {children}
      {'\n})'}
    </code>
  )
}

const keyword = css({ '--color': 'var(--color_keyword)' })
const literal = css({ '--color': 'var(--color_string)' })
const key = css({ '--color': 'var(--color_prop)' })
