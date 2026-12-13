import type { ComponentProps } from 'react'
import { css, type TokenamiStyle } from '@/css'

export function Guide({ className, style, ...props }: TokenamiStyle<ComponentProps<'svg'>>) {
  const [cn, sx] = guide()
  return (
    <svg
      {...props}
      className={cn('guide', className)}
      style={sx(style)}
      viewBox="-720 -720 1440 1440"
      aria-hidden="true"
      fill="none"
      stroke="#edb58d"
    >
      <g strokeOpacity=".32">
        <circle r="674" />
        <circle r="694" opacity=".44" />
        <circle r="509" opacity=".68" />
        <path d="M-716 0H716M0-716V716M-565-565 565 565M-565 565 565-565" strokeDasharray="3 6" />
      </g>
      <path d="M669.0 0.0h10m-5 -5v10" opacity=".8" />
      <circle cx="671.44" cy="58.74" r="1" opacity=".58" />
      <circle cx="663.76" cy="117.04" r="1" opacity=".58" />
      <circle cx="651.03" cy="174.44" r="1" opacity=".58" />
      <circle cx="633.35" cy="230.52" r="1" opacity=".58" />
      <circle cx="610.85" cy="284.84" r="1" opacity=".58" />
      <circle cx="583.7" cy="337.0" r="1" opacity=".58" />
      <circle cx="552.11" cy="386.59" r="1" opacity=".58" />
      <circle cx="516.31" cy="433.24" r="1" opacity=".58" />
      <path d="M471.59 476.59h10m-5 -5v10" opacity=".8" />
      <circle cx="433.24" cy="516.31" r="1" opacity=".58" />
      <circle cx="386.59" cy="552.11" r="1" opacity=".58" />
      <circle cx="337.0" cy="583.7" r="1" opacity=".58" />
      <circle cx="284.84" cy="610.85" r="1" opacity=".58" />
      <circle cx="230.52" cy="633.35" r="1" opacity=".58" />
      <circle cx="174.44" cy="651.03" r="1" opacity=".58" />
      <circle cx="117.04" cy="663.76" r="1" opacity=".58" />
      <circle cx="58.74" cy="671.44" r="1" opacity=".58" />
      <path d="M-5.0 674.0h10m-5 -5v10" opacity=".8" />
      <circle cx="-58.74" cy="671.44" r="1" opacity=".58" />
      <circle cx="-117.04" cy="663.76" r="1" opacity=".58" />
      <circle cx="-174.44" cy="651.03" r="1" opacity=".58" />
      <circle cx="-230.52" cy="633.35" r="1" opacity=".58" />
      <circle cx="-284.84" cy="610.85" r="1" opacity=".58" />
      <circle cx="-337.0" cy="583.7" r="1" opacity=".58" />
      <circle cx="-386.59" cy="552.11" r="1" opacity=".58" />
      <circle cx="-433.24" cy="516.31" r="1" opacity=".58" />
      <path d="M-481.59 476.59h10m-5 -5v10" opacity=".8" />
      <circle cx="-516.31" cy="433.24" r="1" opacity=".58" />
      <circle cx="-552.11" cy="386.59" r="1" opacity=".58" />
      <circle cx="-583.7" cy="337.0" r="1" opacity=".58" />
      <circle cx="-610.85" cy="284.84" r="1" opacity=".58" />
      <circle cx="-633.35" cy="230.52" r="1" opacity=".58" />
      <circle cx="-651.03" cy="174.44" r="1" opacity=".58" />
      <circle cx="-663.76" cy="117.04" r="1" opacity=".58" />
      <circle cx="-671.44" cy="58.74" r="1" opacity=".58" />
      <path d="M-679.0 0.0h10m-5 -5v10" opacity=".8" />
      <circle cx="-671.44" cy="-58.74" r="1" opacity=".58" />
      <circle cx="-663.76" cy="-117.04" r="1" opacity=".58" />
      <circle cx="-651.03" cy="-174.44" r="1" opacity=".58" />
      <circle cx="-633.35" cy="-230.52" r="1" opacity=".58" />
      <circle cx="-610.85" cy="-284.84" r="1" opacity=".58" />
      <circle cx="-583.7" cy="-337.0" r="1" opacity=".58" />
      <circle cx="-552.11" cy="-386.59" r="1" opacity=".58" />
      <circle cx="-516.31" cy="-433.24" r="1" opacity=".58" />
      <path d="M-481.59 -476.59h10m-5 -5v10" opacity=".8" />
      <circle cx="-433.24" cy="-516.31" r="1" opacity=".58" />
      <circle cx="-386.59" cy="-552.11" r="1" opacity=".58" />
      <circle cx="-337.0" cy="-583.7" r="1" opacity=".58" />
      <circle cx="-284.84" cy="-610.85" r="1" opacity=".58" />
      <circle cx="-230.52" cy="-633.35" r="1" opacity=".58" />
      <circle cx="-174.44" cy="-651.03" r="1" opacity=".58" />
      <circle cx="-117.04" cy="-663.76" r="1" opacity=".58" />
      <circle cx="-58.74" cy="-671.44" r="1" opacity=".58" />
      <path d="M-5.0 -674.0h10m-5 -5v10" opacity=".8" />
      <circle cx="58.74" cy="-671.44" r="1" opacity=".58" />
      <circle cx="117.04" cy="-663.76" r="1" opacity=".58" />
      <circle cx="174.44" cy="-651.03" r="1" opacity=".58" />
      <circle cx="230.52" cy="-633.35" r="1" opacity=".58" />
      <circle cx="284.84" cy="-610.85" r="1" opacity=".58" />
      <circle cx="337.0" cy="-583.7" r="1" opacity=".58" />
      <circle cx="386.59" cy="-552.11" r="1" opacity=".58" />
      <circle cx="433.24" cy="-516.31" r="1" opacity=".58" />
      <path d="M471.59 -476.59h10m-5 -5v10" opacity=".8" />
      <circle cx="516.31" cy="-433.24" r="1" opacity=".58" />
      <circle cx="552.11" cy="-386.59" r="1" opacity=".58" />
      <circle cx="583.7" cy="-337.0" r="1" opacity=".58" />
      <circle cx="610.85" cy="-284.84" r="1" opacity=".58" />
      <circle cx="633.35" cy="-230.52" r="1" opacity=".58" />
      <circle cx="651.03" cy="-174.44" r="1" opacity=".58" />
      <circle cx="663.76" cy="-117.04" r="1" opacity=".58" />
      <circle cx="671.44" cy="-58.74" r="1" opacity=".58" />
    </svg>
  )
}

const guide = css.compose({
  '--position': 'absolute',
  '--z-index': -1,
  '--pointer-events': 'none',
  '--left': '50%',
  '--top': '50%',
  '--transform': 'translate(-50%,-50%)',
  '--width': '115%',
  '--height': 'auto',
  '--aspect-ratio': '1',
  '--mask-image': 'linear-gradient(#0005 0%,black 18% 85%,transparent 96%)',
  '--stack_mask-image': 'none',
})
