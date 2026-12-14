import emotionHash from '@emotion/hash';
import { generateClassName, hash } from '@tokenami/config';
import { expect, it } from 'vitest';

it('matches the published hash for full and partial words, including UTF-16 input', () => {
  for (const text of ['abcdefghijk', '\x00\xff\u0100\uffff🌿café', '--color,var(--color_blue)']) {
    for (let i = 0; i <= text.length; i++) {
      const input = text.slice(0, i);
      expect(hash(input)).toBe(emotionHash(input));
    }
  }
});

it('keeps class names compatible with existing stylesheets', () => {
  const style = { '--padding': 2, '--color': 'var(--color_ink)' };
  expect(generateClassName(style)).toBe(
    'tk-' + emotionHash('--color,var(--color_ink),--padding,2')
  );
});
