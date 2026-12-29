import { css, type Variants } from '@/css';

export function Garden({ variant }: Required<Variants<typeof garden>>) {
  const [cn, sx] = garden({ variant });
  return (
    <svg aria-hidden="true" viewBox="0 0 400 240" className={cn} style={sx}>
      <use href={`/paper-garden.svg#${variant}`} />
    </svg>
  );
}

const garden = css.compose({
  '--position': 'absolute',
  '--display': 'block',
  '--pointer-events': 'none',
  '--height': 'auto',
  '--bottom': '0',
  variants: {
    variant: {
      fronds: {
        '--width': '32%',
        '--max-width': '23rem',
        '--left': '0',
        '--opacity': 0.68,
      },
      grove: {
        '--width': '32%',
        '--max-width': '22rem',
        '--right': '-5%',
        '--opacity': 0.68,
      },
      shore: {
        '--width': '24vw',
        '--max-width': '24rem',
        '--left': '0',
        '--z-index': -1,
      },
      bank: {
        '--width': '21vw',
        '--max-width': '21rem',
        '--right': '0',
        '--transform': 'scaleX(-1)',
        '--z-index': -1,
      },
    },
  },
});
