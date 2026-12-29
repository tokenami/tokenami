import * as Code from './code';
import type { ReactNode } from 'react';

export function ConfigCode({ children }: { children: ReactNode }) {
  return (
    <Code.Inline>
      <Code.Token kind="keyword">export default</Code.Token>
      {' () => '}
      <Code.Token kind="call">createConfig</Code.Token>
      {'({\n  '}
      <Code.Token kind="property">include</Code.Token>
      {': ['}
      <Code.Token kind="string">{"'./src/**/*.{ts,tsx}'"}</Code.Token>
      {'],\n  '}
      <Code.Token kind="property">system</Code.Token>
      {': {\n    '}
      <Code.Token kind="comment">{'// ...'}</Code.Token>
      {'\n    '}
      {children}
      {'\n  },\n});'}
    </Code.Inline>
  );
}
