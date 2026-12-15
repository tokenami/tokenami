export const gradientColors = {
  flame: 'oklch(70.32% 0.1934 38.89)',
  peach: 'oklch(81.38% 0.1274 58.89)',
  orange: 'oklch(71.03% 0.1677 45.45)',
  ink: 'oklch(29.24% 0.0827 283.88)',
  iris: 'oklch(62.37% 0.1692 285.9)',
  lagoon: 'oklch(73.16% 0.1123 200.91)',
  mint: 'oklch(88.56% 0.0937 160.72)',
  coral: 'oklch(73.04% 0.1661 27.9)',
  honey: 'oklch(87.65% 0.1199 80.81)',
  rose: 'oklch(69.97% 0.1773 346.18)',
} as const

export const paperGlow = `radial-gradient(31% 45.68% at 50% 38.89%,
  color-mix(in srgb, var(--gradient-from) 25%, transparent),
  transparent),
radial-gradient(54% 67.9% at 50% 41.05%,
  color-mix(in srgb, var(--gradient-via) 29%, transparent),
  color-mix(in srgb, var(--gradient-to) 12.5%, transparent) 50%,
  transparent)`
