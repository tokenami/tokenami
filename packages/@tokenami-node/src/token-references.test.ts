import ts from 'typescript/lib/tsserverlibrary.js';
import { expect, it } from 'vitest';
import { TokenamiDiagnostics } from './ts-plugin/diagnostics';

function check(code: string, strict = false) {
  const file = ts.createSourceFile('test.tsx', code, ts.ScriptTarget.Latest, true);
  const diagnostics = new TokenamiDiagnostics({
    strict,
    include: [],
    themeSelector: () => ':root',
    selectors: { hover: '&:hover' },
    responsive: { md: '@media (width >= 40rem)' },
    theme: {
      root: { color: { text: 'red' }, radii: { sm: '2px' } },
      modes: { dark: { color: { darkOnly: 'white' } } },
    },
    aliases: { fg: ['color'], 'margin-top': ['margin-block-start'] },
    properties: {
      color: ['color'],
      background: ['surface'],
      'margin-top': ['radii'],
      'margin-block-start': ['grid'],
    },
    customProperties: { accent: ['color'] },
  });
  return diagnostics.getSemanticDiagnostics(file).map((d) => ({
    text: code.slice(d.start!, d.start! + d.length!),
    message: d.messageText,
  }));
}

it.each([false, true])('reports unknown tokens with strict=%s', (strict) => {
  expect(check(`css({ '--color': 'var(--color_txet)' })`, strict)).toEqual([
    { text: '--color_txet', message: expect.stringContaining("Did you mean 'var(--color_text)'?") },
  ]);
});

it('checks standalone references against property mappings, including aliases and variants', () => {
  const errors = check(`css.compose({
    '--md_hover_fg': 'var(--radii_sm)',
    '--accent': 'var(--radii_sm)',
    '--{&:hover}_color': 'var(--radii_sm)',
  })`);
  expect(errors).toHaveLength(3);
  for (const error of errors) expect(error.message).toContain('expects tokens from color');
});

it('checks each reference in compound values and fallbacks without enforcing the outer scale', () => {
  const errors = check(`css({
    '--background': 'linear-gradient(var(--color_text), var(--color_missing, var(--color_unknown)))',
  })`);
  expect(errors.map((e) => e.text)).toEqual(['--color_missing', '--color_unknown']);
});

it('allows raw values, mode tokens, quoted content, property references and external variables', () => {
  expect(
    check(`css({
    '--color': 'blue',
    '--constructor': 'var(--color_text)',
    '--hover_fg': 'var(--color_darkOnly)',
    '--margin-top': 'var(--radii_sm)',
    '--background': 'var(--color-surface, var(---local))',
    '--accent': 'var(--hover_color)',
    '--content': '"var(--color_unknown)"',
  })`)
  ).toEqual([]);
});
