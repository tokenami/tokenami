import type { Variants } from '@/css';
import type { ComponentProps, ReactNode } from 'react';
import { css, type TokenamiStyle } from '@/css';

export function Root(props: TokenamiStyle<ComponentProps<'pre'>>) {
  const [className, style] = root(props);
  return <pre {...props} className={className} style={style} />;
}

const root = css.compose({
  '--font-family': 'var(--font_mono)',
  '--font-size': 'var(--font-size_code)',
  '--line-height': 'var(--leading_relaxed)',
  '--color': 'var(--color_syntax)',
  '--margin': '0',
});

export function Inline(props: TokenamiStyle<ComponentProps<'code'>>) {
  const [className, style] = inline(props);
  return <code {...props} className={className} style={style} />;
}

const inline = css.compose({ '--font-family': 'var(--font_mono)' });

export function Mention(props: TokenamiStyle<ComponentProps<'code'>>) {
  const [className, style] = code(props);
  return <code {...props} className={className} style={style} />;
}

const code = css.compose({
  '--font-size': 'var(--font-size_inline-token)',
  '--color': 'var(--color_peach)',
  '--white-space': 'nowrap',
});

export function Highlight(props: TokenamiStyle<ComponentProps<'mark'>>) {
  const [className, style] = highlight(props);
  return <mark {...props} className={className} style={style} />;
}

const highlight = css.compose({
  '--color': 'var(--color_prop)',
  '--background': 'var(--color_demo-highlight)',
  '--border-radius': 'var(--radius_demo-meter)',
});

type SpanProps = TokenamiStyle<ComponentProps<'span'>>;

export function Line({
  highlighted,
  ...props
}: SpanProps & { highlighted?: boolean | 'previous' }) {
  const [className, style] = line(
    { highlight: highlighted === true ? 'current' : highlighted || undefined },
    props
  );
  return (
    <span
      {...props}
      data-highlighted={highlighted ? '' : undefined}
      className={className}
      style={style}
    />
  );
}

// Highlights are painted behind the line so they never move the code. Adjacent ones join up.
const line = css.compose({
  '--display': 'block',
  '--min-height': '1lh',
  '--position': 'relative',
  '--after_position': 'absolute',
  '--after_inset': '0 -0.375rem',
  '--after_z-index': -1,
  '--after_border-radius': 'var(--radius_2xs)',
  '--highlight-above_border-top-left-radius': 0,
  '--highlight-above_border-top-right-radius': 0,
  '--highlight-below_border-bottom-left-radius': 0,
  '--highlight-below_border-bottom-right-radius': 0,
  variants: {
    highlight: {
      current: {
        '--isolation': 'isolate',
        '--after_content': "''",
        '--after_background': 'var(--color_demo-highlight)',
      },
      previous: {
        '--isolation': 'isolate',
        '--after_content': "''",
        '--after_background': 'var(--color_soft)',
      },
    },
  },
});

type TokenKind = NonNullable<Variants<typeof syntaxToken>['kind']>;

export function Token({ kind, ...props }: SpanProps & { kind: TokenKind }) {
  const [className, style] = syntaxToken({ kind }, props);
  return <span {...props} className={className} style={style} />;
}

const syntaxToken = css.compose({
  variants: {
    kind: {
      comment: { '--color': 'var(--color_muted)' },
      keyword: { '--color': 'var(--color_keyword)' },
      string: { '--color': 'var(--color_string)' },
      property: { '--color': 'var(--color_prop)' },
      key: { '--color': 'var(--color_peach)' },
      variable: { '--color': 'var(--color_prop)' },
      tag: { '--color': 'var(--color_peach)' },
      number: { '--color': 'var(--color_peach)' },
      call: { '--color': 'var(--color_function)' },
    },
  },
});

const kinds = [
  'keyword',
  'string',
  'property',
  'key',
  'call',
  'variable',
  'tag',
  'number',
] as const satisfies readonly TokenKind[];
const tokens =
  /(?<key>'[^']*'(?=:))|(?<string>'[^']*'|"[^"]*")|(?<keyword>\b(?:import|from|const|return|export|function|typeof|type(?![=]))\b)|(?<tag>(?<=<|<\/)\w+)|(?<property>[\w-]+(?=[:=]))|(?<call>\b(?:[A-Z]\w*|\w+(?=\()))|(?<variable>\b(?:size|tone|children|props|className|style|css|button|link)\b)|(?<number>\b\d+\b)/g;

// Lightweight highlighting for the TSX snippets used in the demos.
export function Source({
  children,
  highlights = [],
  renderLine,
}: {
  children: string;
  highlights?: readonly number[];
  renderLine?: (text: string, content: ReactNode, index: number) => ReactNode;
}) {
  return children.split('\n').map((line, index) => {
    let start = 0;
    const parts: ReactNode[] = [];
    for (const token of line.matchAll(tokens)) {
      const kind = kinds.find((key) => token.groups?.[key] !== undefined);
      if (!kind) continue;
      parts.push(
        line.slice(start, token.index),
        <Token kind={kind} key={token.index}>
          {token[0]}
        </Token>
      );
      start = token.index + token[0].length;
    }
    parts.push(line.slice(start));

    return renderLine ? (
      renderLine(line, parts, index)
    ) : (
      <Line key={index} highlighted={highlights.includes(index + 1)}>
        {parts}
      </Line>
    );
  });
}
