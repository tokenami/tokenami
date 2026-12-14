import { type CSSProperty } from './config';

const borderParts = '-width -style -color';
const logical = '-start -end';
const sides = '-top -right -bottom -left -block -inline';
const logicalBorder = '-width -style -color -start -end';

// A leading hyphen extends the shorthand name. Other entries are complete
// property names. Keep direct edges in order for the stylesheet generator.
// prettier-ignore
const shorthandsToLonghands = [
  ['all', ''],
  ['animation', '-name -duration -timing-function -delay -iteration-count -direction -fill-mode -play-state -timeline'],
  ['background', '-attachment -clip -color -image -position -repeat -size'],
  ['background-position', '-x -y'],
  ['border', '-top -right -bottom -left -color -style -width -image -block -inline'],
  ['border-top', borderParts],
  ['border-right', borderParts],
  ['border-bottom', borderParts],
  ['border-left', borderParts],
  ['border-color', 'border-top-color border-right-color border-bottom-color border-left-color border-inline-color border-block-color'],
  ['border-style', 'border-top-style border-right-style border-bottom-style border-left-style border-inline-style border-block-style'],
  ['border-width', 'border-top-width border-right-width border-bottom-width border-left-width border-inline-width border-block-width'],
  ['border-image', '-source -slice -width -outset -repeat'],
  ['border-radius', 'border-top-left-radius border-top-right-radius border-bottom-right-radius border-bottom-left-radius border-start-start-radius border-start-end-radius border-end-start-radius border-end-end-radius'],
  ['border-block', logicalBorder],
  ['border-block-width', 'border-block-start-width border-block-end-width'],
  ['border-block-style', 'border-block-start-style border-block-end-style'],
  ['border-block-color', 'border-block-start-color border-block-end-color'],
  ['border-block-start', borderParts],
  ['border-block-end', borderParts],
  ['border-inline', logicalBorder],
  ['border-inline-width', 'border-inline-start-width border-inline-end-width'],
  ['border-inline-style', 'border-inline-start-style border-inline-end-style'],
  ['border-inline-color', 'border-inline-start-color border-inline-end-color'],
  ['border-inline-start', borderParts],
  ['border-inline-end', borderParts],
  ['column-rule', borderParts],
  ['columns', 'column-width column-count'],
  ['container', '-name -type'],
  ['contain-intrinsic-size', 'contain-intrinsic-width contain-intrinsic-height'],
  ['flex', '-grow -shrink -basis'],
  ['flex-flow', 'flex-direction flex-wrap'],
  ['font', '-style -variant -weight -stretch -size line-height -family'],
  ['font-variant', '-alternates -caps -east-asian -emoji -ligatures -numeric -position'],
  ['gap', 'row-gap column-gap'],
  ['grid', '-auto-columns -auto-flow -auto-rows -template-areas -template-columns -template-rows'],
  ['grid-area', 'grid-row-start grid-column-start grid-row-end grid-column-end'],
  ['grid-column', logical],
  ['grid-row', logical],
  ['grid-template', '-rows -columns -areas'],
  ['inset', 'top right bottom left -block -inline'],
  ['list-style', '-type -position -image'],
  ['inset-block', logical],
  ['inset-inline', logical],
  ['margin', sides],
  ['margin-block', logical],
  ['margin-inline', logical],
  ['mask', '-image -mode -position -size -repeat -origin -clip -composite -type'],
  ['mask-border', '-mode -outset -repeat -slice -source -width'],
  ['offset', '-position -path -distance -anchor -rotate'],
  ['outline', '-color -style -width'],
  ['overflow', '-x -y -block -inline'],
  ['overscroll-behavior', '-x -y -block -inline'],
  ['padding', sides],
  ['padding-block', logical],
  ['padding-inline', logical],
  ['place-content', 'align-content justify-content'],
  ['place-items', 'align-items justify-items'],
  ['place-self', 'align-self justify-self'],
  ['scroll-margin', sides],
  ['scroll-margin-block', logical],
  ['scroll-margin-inline', logical],
  ['scroll-padding', sides],
  ['scroll-padding-block', logical],
  ['scroll-padding-inline', logical],
  ['scroll-timeline', '-name -axis'],
  ['text-decoration', '-line -style -color -thickness'],
  ['text-emphasis', '-style -color'],
  ['transition', '-delay -duration -property -timing-function'],
] satisfies [CSSProperty, string][];

export const mapShorthandToLonghands = new Map(
  shorthandsToLonghands.map(([k, v]) => [
    k,
    v ? v.split(' ').map((s) => (s[0] === '-' ? k + s : s)) : [],
  ])
);
