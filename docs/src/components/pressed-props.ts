export function pressedProps(pressed: boolean) {
  return {
    'aria-pressed': pressed,
    'data-pressed': pressed ? '' : undefined,
  };
}
