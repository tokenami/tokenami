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

it('hashes component entries in code unit order regardless of locale or input order', () => {
  const expected = 't-' + emotionHash('[["--width","1px"],["--z-index","1"]]');
  expect(generateClassName({ '--z-index': '1', '--width': '1px' })).toBe(expected);
  expect(generateClassName({ '--width': '1px', '--z-index': '1' })).toBe(expected);
});

it('distinguishes numeric multipliers from literal CSS strings', () => {
  expect(generateClassName({ '--line-height': 2 })).not.toBe(
    generateClassName({ '--line-height': '2' })
  );
});
