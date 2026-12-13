import { css } from '@/css'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { ReactNode } from 'react'
import { Code } from './variants'

// Highlight the same module that renders the preview.
const tokens =
  /(?<key>'[^']*'(?=:))|(?<string>'[^']*'|"[^"]*")|(?<keyword>\b(?:import|from|const|return|export|function)\b)|(?<tag>(?<=<|<\/)\w+)|(?<property>[\w-]+(?=[:=]))|(?<call>\b\w+(?=\())|(?<variable>\b(?:size|tone|children|cn|sx|css|button)\b)|(?<number>\b\d+\b)/g

export async function ButtonSource() {
  const source = await readFile(join(process.cwd(), 'src/components/Button.jsx'), 'utf8')
  const rows = source
    .trim()
    .split('\n')
    // Keep the JSX example focused on composition while type-checking the live button.
    .filter((line) => !line.startsWith('/** @param '))
    .map((line) => {
      const key = line.trimStart().match(/^(sm|lg|coral|mint):/)?.[1]
      let start = 0
      const parts: ReactNode[] = []
      for (const token of line.matchAll(tokens)) {
        const kind = Object.entries(token.groups ?? {}).find(([, v]) => v !== undefined)?.[0]
        parts.push(
          line.slice(start, token.index),
          <i style={syntax.get(kind ?? '')} key={token.index} className={kind}>
            {token[0]}
          </i>,
        )
        start = token.index + token[0].length
      }
      parts.push(line.slice(start))
      return { key, parts }
    })

  return <Code rows={rows} />
}

const syntax = new Map([
  ['string', css({ '--font-style': 'normal', '--color': 'var(--color_string)' })],
  ['keyword', css({ '--font-style': 'normal', '--color': 'var(--color_keyword)' })],
  ['tag', css({ '--font-style': 'normal', '--color': 'var(--color_peach)' })],
  ['key', css({ '--font-style': 'normal', '--color': 'var(--color_peach)' })],
  ['number', css({ '--font-style': 'normal', '--color': 'var(--color_peach)' })],
  ['property', css({ '--font-style': 'normal', '--color': 'var(--color_prop)' })],
  ['variable', css({ '--font-style': 'normal', '--color': 'var(--color_prop)' })],
  ['call', css({ '--font-style': 'normal', '--color': 'var(--color_function)' })],
])
