import type { ComponentProps } from 'react';
import { css, type TokenamiStyle } from '@/css';

export function Root(props: TokenamiStyle<ComponentProps<'section'>>) {
  const [className, style] = section(props);
  return <section {...props} className={className} style={style} />;
}

const section = css.compose({
  '--padding-block': 'var(--fluid-py-clamp_md-2xl)',
  '--fluid-py-min': 11.25,
  '--fluid-py-max': 20.25,
});

export function Title(props: TokenamiStyle<ComponentProps<'h2'>>) {
  const [className, style] = title(props);
  return <h2 {...props} className={className} style={style} />;
}

const title = css.compose({
  '--text-wrap': 'pretty',
  '--margin': '0',
  '--font-size': 'var(--font-size_title)',
  '--line-height': 'var(--leading_tight)',
  '--font-weight': 'var(--weight_medium)',
  '--letter-spacing': 'var(--tracking_title)',
});

export function Description(props: TokenamiStyle<ComponentProps<'p'>>) {
  const [className, style] = description(props);
  return <p {...props} className={className} style={style} />;
}

const description = css.compose({
  '--margin': '0.9375rem 0 0',
  '--color': 'var(--color_dim)',
  '--font-size': 'var(--font-size_description)',
  '--letter-spacing': 'var(--tracking_copy)',
  '--max-width': '52.8125rem',
  '--text-wrap': 'pretty',
});

export function LiveDot() {
  const [className, style] = liveDot();
  return <i aria-hidden="true" className={className} style={style} />;
}

const liveDot = css.compose({
  '--width': '0.5rem',
  '--height': '0.5rem',
  '--border-radius': 'var(--radius_round)',
  '--background': 'var(--color_mint)',
});

type HeaderProps = {
  layout: 'fluid' | 'fixed';
  label: React.ReactNode;
  children: React.ReactNode;
};

export function Header({ layout, label, children }: HeaderProps) {
  const [className, style] = header({ layout });
  const [labelCn, labelSx] = headerLabel();
  return (
    <div className={className} style={style}>
      <div className={labelCn} style={labelSx}>
        {label}
      </div>
      {children}
    </div>
  );
}

const header = css.compose({
  '--background': 'var(--color_panel)',
  '--justify-content': 'space-between',
  '--font-size': 'var(--fluid-text-size-clamp_sm-xl)',
  '--fluid-text-size-min': 'var(--fluid-text-size_sm)',
  '--fluid-text-size-max': 'var(--fluid-text-size_base)',
  '--font-weight': 'var(--weight_medium)',
  '--border-bottom': 'var(--border_panel)',
  '--display': 'flex',
  '--align-items': 'center',
  '--flex-wrap': 'wrap',
  '--gap': 'var(--fluid-gap-clamp_sm-xl)',
  '--fluid-gap-min': 1.5,
  '--fluid-gap-max': 3,
  variants: {
    layout: {
      fluid: {
        '--min-height': 'var(--fluid-min-height-clamp_lg-xl)',
        '--fluid-min-height-min': 15,
        '--fluid-min-height-max': 17,
        '--padding-block': 2.5,
        '--padding-inline': 'var(--fluid-px-clamp_sm-xl)',
        '--fluid-px-min': 3,
        '--fluid-px-max': 7.5,
        '--letter-spacing': 'var(--tracking_nav)',
        '--tiny-card_font-size': 'var(--font-size_xs)',
      },
      fixed: {
        '--padding-block': 3,
        '--padding-inline': 'var(--fluid-px-clamp_sm-xl)',
        '--fluid-px-min': 4,
        '--fluid-px-max': 6.5,
        '--min-height': 'var(--fluid-min-height-clamp_lg-xl)',
        '--fluid-min-height-min': 15.5,
        '--fluid-min-height-max': 18,
      },
    },
  },
});

const headerLabel = css.compose({
  '--display': 'flex',
  '--align-items': 'center',
  '--gap': 'var(--fluid-gap-clamp_sm-xl)',
  '--fluid-gap-min': 1.5,
  '--fluid-gap-max': 3,
});
