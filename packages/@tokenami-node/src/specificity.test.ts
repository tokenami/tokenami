import { expect, it } from 'vitest';
import { getSpecificity } from './specificity';

it.each([
  ['&', [0, 1, 0]],
  ['@media (hover: hover)', [0, 1, 0]],
  ['& > * + svg|*', [0, 1, 0]],
  ['#app .menu > &[open]:hover span::before', [1, 4, 2]],
  ['&:after', [0, 1, 1]],
  ['&:where(#id:hover):focus', [0, 2, 0]],
  ['&:is(.a.b.c, #id, div)', [1, 1, 0]],
  ['&:not(:where(#id), .a > img)', [0, 2, 1]],
  ['&:has(> a:hover, > :is(.a, #id))', [1, 1, 0]],
  ['&:nth-child(odd)', [0, 2, 0]],
  ['&:nth-last-child(2n + 1 of .item, #id)', [1, 2, 0]],
  ['&::slotted(.item)', [0, 2, 1]],
] as const)('calculates specificity for %s', (selector, expected) => {
  expect(getSpecificity(selector)).toEqual(expected);
});
