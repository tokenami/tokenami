export const coral = (alpha = 1) => `oklch(72.54% 0.1732 36.26 / ${alpha})` as const

export const gradientColors = {
  rose: 'oklch(69.97% 0.1773 346.18)',
  coral: coral(),
  amber: 'oklch(84.81% 0.1144 78.32)',
  mint: 'oklch(81.43% 0.058 170.7)',
  iris: 'oklch(71.26% 0.1166 279.17)',
} as const

export const radialGradient = `radial-gradient(circle closest-side at 50% 5.5%,
  var(--gradient-from) 90%, transparent),
radial-gradient(circle closest-side at 5.5% 50%,
  var(--gradient-to) 90%, transparent),
conic-gradient(
  var(--gradient-from),
  var(--gradient-via) 37.5%,
  var(--gradient-to) 75%,
  transparent 75%
)`
