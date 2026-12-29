export const gradientColors = {
  rose: 'var(--color_pink10)',
  coral: 'var(--color_tomato11)',
  amber: 'color-mix(in oklch, var(--color_amber9) 45%, var(--color_orange12))',
  mint: 'var(--color_mint11)',
  iris: 'var(--color_indigo11)',
} as const;

export const radialGradient = `radial-gradient(circle closest-side at 50% 5.5%,
  var(--gradient-from) 90%, transparent),
radial-gradient(circle closest-side at 5.5% 50%,
  var(--gradient-to) 90%, transparent),
conic-gradient(
  var(--gradient-from),
  var(--gradient-via) 37.5%,
  var(--gradient-to) 75%,
  transparent 75%
)`;
