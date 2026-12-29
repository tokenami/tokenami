import ts from 'typescript/lib/tsserverlibrary.js';
import { expect, it } from 'vitest';
import { TokenamiDiagnostics } from './ts-plugin/diagnostics';

function check(code: string, strict = false) {
  const file = ts.createSourceFile('test.tsx', code, ts.ScriptTarget.Latest, true);
  const diagnostics = new TokenamiDiagnostics({
    strict,
    include: [],
    output: 'tokenami.css',
    system: {
      themeSelector: () => ':root',
      selectors: { hover: '&:hover' },
      queries: { md: '@media (width >= 40rem)' },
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
      customProperties: { accent: ['color'], 'control-font-size': [] },
    },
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

it('checks uppercase VAR() references', () => {
  expect(check("css({ '--color': 'VAR(--color_missing)' })")).toEqual([
    { text: '--color_missing', message: "Unknown theme token 'color.missing'." },
  ]);
});

it('underlines the whole literal when escapes shift token offsets', () => {
  const literal = String.raw`'\x20var(--color_missing)'`;
  expect(check(`css({ '--color': ${literal} })`)).toEqual([
    { text: literal, message: "Unknown theme token 'color.missing'." },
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
    '--background-color': 'var(--md_color)',
    '--content': '"var(--color_unknown)"',
  })`)
  ).toEqual([]);
});

it.each([false, true])('rejects private variables in styles with strict=%s', (strict) => {
  const errors = check(
    `css({
      '--font': '500 var(--_control-font-size, 1rem)/1.5 sans-serif',
      '--md_min-height': 'var(--_control-min-height, auto)',
      '--margin-left': 'calc(-1 * var(--_workspace-panel-gutter, 0px))',
      '---local': 'var(--accent, var( --_accent ))',
    })`,
    strict
  );

  expect(errors.map((error) => error.text)).toEqual([
    '--_control-font-size',
    '--_control-min-height',
    '--_workspace-panel-gutter',
    '--_accent',
  ]);
  expect(errors[0]?.message).toBe("Cannot reference private variable '--_control-font-size'.");
});

it('suggests config.grid only for the private grid variable', () => {
  const errors = check(`css({ '--background-size': 'calc(var(--_grid) * 5) var(--_grid-size)' })`);
  expect(errors).toEqual([
    {
      text: '--_grid',
      message:
        "Cannot reference private variable '--_grid'. Use 'config.grid' to define a theme token.",
    },
    { text: '--_grid-size', message: "Cannot reference private variable '--_grid-size'." },
  ]);
});

it('ignores private names outside CSS variable references in Tokenami styles', () => {
  expect(
    check(`
      const generated = ':root { --height: var(--_grid) }';
      const style = { color: 'var(--_other)' };
      css({
        '--content': '"var(--_quoted)"',
        '--background': 'var(--accent, var(--color_text)) /* var(--_comment) */',
        '--color': 'var(---_local)',
      });
    `)
  ).toEqual([]);
});

it('checks both conditional branches and the static CSS in template literals', () => {
  const errors = check(`
    css({
      '--padding-inline': preview ? 0 : 'var(--_gutter)',
      '--padding-inline-start': first ? 'calc(var(--_gutter, var(--space_md)) - 2px)' : 1.25,
      '--padding-block': \`var(--_control-padding-y, \${spacing.md})\`,
      '--margin': \`\${spacing.sm} var(--_offset)\`,
    })
  `);
  expect(errors.map((error) => error.text)).toEqual([
    '--_gutter',
    '--_gutter',
    '--space_md',
    '--_control-padding-y',
    '--_offset',
  ]);
});

it.each([false, true])(
  'checks theme references in branches and templates with strict=%s',
  (strict) => {
    const errors = check(
      `css({
        '--color': active ? 'var(--color_txet)' : 'var(--color_darkOnly)',
        '--padding': compact ? 0 : \`var(--space_typo, \${spacing.md})\`,
        '--background': \`linear-gradient(\${start}, var(--color_missing, var(--color_text)))\`,
      })`,
      strict
    );
    expect(errors).toEqual([
      {
        text: '--color_txet',
        message: expect.stringContaining("Did you mean 'var(--color_text)'?"),
      },
      { text: '--space_typo', message: "Unknown theme token 'space.typo'." },
      { text: '--color_missing', message: "Unknown theme token 'color.missing'." },
    ]);
  }
);

it('enforces property mappings only on standalone references in branches and templates', () => {
  const errors = check(`css({
    '--md_hover_fg': active ? 'var(--color_text)' : 'var(--radii_sm)',
    '--accent': \`var(--radii_sm, \${fallback})\`,
    '--background': \`\${image} var(--color_text)\`,
  })`);
  expect(errors).toHaveLength(2);
  for (const error of errors) {
    expect(error.text).toBe('--radii_sm');
    expect(error.message).toContain('expects tokens from color');
  }
});

it('skips dynamic token names while checking their static fallbacks', () => {
  const errors = check(`css({
    '--color': \`var(--color_brand-\${tone}, var(--color_missing))\`,
    '--accent': \`var(--\${scale}_accent)\`,
    '--background': \`var(--color_\${tone}-dark)\`,
  })`);
  expect(errors).toEqual([
    { text: '--color_missing', message: "Unknown theme token 'color.missing'." },
  ]);
});

it('ignores conditions, call arguments, interpolated JavaScript and quoted CSS', () => {
  expect(
    check(`
      css({
        '--padding': matches('var(--_test)') ? 0 : lookup('var(--_argument)'),
        '--margin': \`\${lookup('var(--_argument)')}px\`,
        '--content': \`"\${label} var(--_quoted)"\`,
        '--color': \`var(--color_\${tone})\`,
      })
    `)
  ).toEqual([]);
});
