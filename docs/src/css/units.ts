// Match the numeric Tokenami grid in global rules, where CSS requires a length.
export const rem = (value: number) => `${value / 16}rem` as const
export const grid = (steps: number) => rem(steps * 4)
