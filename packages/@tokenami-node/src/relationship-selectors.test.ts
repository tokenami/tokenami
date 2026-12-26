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

it('leaves state classes alone even inside wrappers', () => {
  expect(
    repeatedRelationships({
      dark: '.dark &',
      light: '.light &',
      open: '.is-open > &',
      closed: '.is-closed > &',
      a: ':where(.a) &',
      b: ':where(.b) &',
      c: ':is(.c) &',
      d: ':is(.d) &',
    })
  ).toEqual([]);
});

it('recognizes predicates inside or outside wrappers and normalizes combinator spacing', () => {
  expect(
    repeatedRelationships({
      a: ':where(.a):hover>&',
      b: ':where(.b):hover > &',
      c: ':is(.c[open]) &',
      d: ':is(.d[open]) &',
    })
  ).toEqual([
    ['a', 'b'],
    ['c', 'd'],
  ]);
});
