import type { CSSProperty } from './config';

// Each line lists shorthands and the direct longhands they share. A leading dash
// extends the shorthand name and a trailing dash borrows its last word, so
// "border-color:border-top-" gives "border-top-color".
const partsByName: ReadonlyMap<string, string[]> = /* @__PURE__ */ new Map(
  /* @__PURE__ */ `animation:-name -duration -timing-function -delay -iteration-count -direction -fill-mode -play-state -timeline
background:-attachment -clip -color -image -position -repeat -size
background-position:-x -y
border:-top -right -bottom -left -block -inline -width -style -color -image
border-top border-right border-bottom border-left border-block-start border-block-end border-inline-start border-inline-end column-rule outline:-width -style -color
border-width border-style border-color:border-top- border-right- border-bottom- border-left- border-block- border-inline-
border-block border-inline:-width -style -color -start -end
border-block-width border-block-style border-block-color:border-block-start- border-block-end-
border-inline-width border-inline-style border-inline-color:border-inline-start- border-inline-end-
border-image:-source -slice -width -outset -repeat
border-radius:border-top-left- border-top-right- border-bottom-right- border-bottom-left- border-start-start- border-start-end- border-end-start- border-end-end-
columns:column-width column-count
container:-name -type
contain-intrinsic-size:contain-intrinsic-width contain-intrinsic-height
flex:-grow -shrink -basis
flex-flow:flex-direction flex-wrap
font:-style -variant -weight -stretch -size line-height -family
font-variant:-alternates -caps -east-asian -emoji -ligatures -numeric -position
gap:row- column-
grid:-auto-columns -auto-flow -auto-rows -template-areas -template-columns -template-rows
grid-area:grid-row-start grid-column-start grid-row-end grid-column-end
grid-template:-rows -columns -areas
inset:top right bottom left -block -inline
margin padding scroll-margin scroll-padding:-top -right -bottom -left -block -inline
margin-block margin-inline padding-block padding-inline scroll-margin-block scroll-margin-inline scroll-padding-block scroll-padding-inline inset-block inset-inline grid-column grid-row:-start -end
list-style:-type -position -image
mask:-image -mode -position -size -repeat -origin -clip -composite -type
mask-border:-mode -outset -repeat -slice -source -width
offset:-position -path -distance -anchor -rotate
overflow overscroll-behavior:-x -y -block -inline
place-content place-items place-self:align- justify-
scroll-timeline:-name -axis
text-decoration:-line -style -color -thickness
text-emphasis:-style -color
transition:-delay -duration -property -timing-function`
    .split('\n')
    .flatMap((line) => {
      const [names = '', longhands = ''] = line.split(':');
      const parts = longhands.split(' ');
      return names.split(' ').map((name) => [name, parts] as const);
    })
);

function getDirectLonghands(name: string): string[] {
  const parts = partsByName.get(name) ?? [];
  return parts.map((part) =>
    part.replace(/^-/, name + '-').replace(/-$/, '-' + name.split('-').pop())
  );
}

export function getLonghands(name: string): string[] {
  return getDirectLonghands(name).flatMap((key) => [key, ...getLonghands(key)]);
}

// Keep the full map out of the client bundle.
export const mapShorthandToLonghands = /* @__PURE__ */ new Map(
  /* @__PURE__ */ ['all', ...Array.from(partsByName, ([name]) => name)].map(
    (name) => [name as CSSProperty, getDirectLonghands(name)] as const
  )
);
