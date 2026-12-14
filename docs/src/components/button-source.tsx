import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import * as Code from './code'
import { ButtonCode, VariantLine } from './variants'

// Highlight the same module that renders the preview, omitting its JSDoc.
export async function ButtonSource() {
  const source = await readFile(join(process.cwd(), 'src/components/button.jsx'), 'utf8')
  return (
    <ButtonCode>
      <Code.Source
        renderLine={(line, content, index) => (
          <VariantLine key={index} variant={line.trimStart().match(/^(sm|lg|coral|mint):/)?.[1]}>
            {content}
          </VariantLine>
        )}
      >
        {source.trim().replace(/^\/\*\* @param .*\n/gm, '')}
      </Code.Source>
    </ButtonCode>
  )
}
