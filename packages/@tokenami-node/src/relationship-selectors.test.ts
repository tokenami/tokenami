import { expect, it } from 'vitest';
import { repeatedRelationships } from './ts-plugin/relationship-selectors';

it.each([' ', ' > ', ' + ', ' ~ '])('groups only distinct markers across %j', (relation) => {
  const selector = (name: string) => [
    '@media (hover: hover)',
    `:where(.${name}[data-state="open"]):hover${relation}&`,
  ];
  expect(
    repeatedRelationships({
      first: selector('one'),
      alias: selector('one'),
      second: selector('two'),
      third: selector('three'),
    })
  ).toEqual([['first', 'second', 'third']]);
});

it('keeps scope, wrappers and predicates distinct', () => {
  expect(
    repeatedRelationships({
      a: '.a:hover &',
      b: '.b:hover > &',
      c: ':where(.c:hover) &',
      d: ':is(.d:hover) &',
      e: '.e:focus &',
      f: ['@media print', '.f:hover &'],
      g: ['@media screen', '.g:hover &'],
      h: '.h[data-state=open] &',
      i: '.i[data-state=closed] &',
      alias: '.a:hover &',
    })
  ).toEqual([]);
});

it.each([
  '.x.extra &',
  '.x .child &',
  '.x:hover, .other &',
  '.x:has(.item) &',
  '& .x',
  '.x & &',
  '.x &[data-label]',
])('skips ambiguous or unrelated %s', (a) => {
  expect(repeatedRelationships({ a, b: a.replace('.x', '.y') })).toEqual([]);
});
