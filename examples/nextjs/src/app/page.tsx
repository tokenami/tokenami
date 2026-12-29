import * as React from 'react';
import Link from 'next/link';
import * as mockLibrary from '@/mock/library';
import { css } from '@/css';
import { ButtonGroup, Cover, Frame, Heading, Icon } from '@tokenami/example-design-system';

import './dashboard.css';

export default function DashboardPage() {
  return (
    <Frame color="iris">
      <div {...css({ '--display': 'grid', '--gap': 8, '--p': 5 })}>
        <ButtonGroup.Root>
          <ButtonGroup.Button>All</ButtonGroup.Button>
          <ButtonGroup.Button>Music</ButtonGroup.Button>
          <ButtonGroup.Button>Podcasts</ButtonGroup.Button>
        </ButtonGroup.Root>

        <section {...css({ '--display': 'grid', '--gap': 4 })}>
          <Heading level={1}>Good evening</Heading>
          <div
            {...css({
              '--display': 'grid',
              '--grid-template-columns': 'repeat(auto-fill, minmax(15rem, 1fr))',
              '--gap': 3,
            })}
          >
            {mockLibrary.list.map((item) => (
              <QuickLink
                key={item.id}
                href={`/library/${item.id}`}
                title={item.title}
                color={mockLibrary.colors[item.colorIndex]}
              />
            ))}
          </div>
        </section>

        <Shelf title="Made for you">
          {mockLibrary.list.map((item) => (
            <ShelfCard
              key={item.id}
              href={`/library/${item.id}`}
              title={item.title}
              description={`${item.tracks.length} songs by ${item.author}`}
              color={mockLibrary.colors[item.colorIndex]}
            />
          ))}
        </Shelf>

        <Shelf title="Recently played">
          {mockLibrary.list.map((item, index) => {
            const track = item.tracks[index];
            if (!track) return null;
            return (
              <ShelfCard
                key={item.id}
                href={`/library/${item.id}`}
                title={track.album}
                description={track.artist}
                color={mockLibrary.colors[mockLibrary.colors.length - 1 - index]}
              />
            );
          })}
        </Shelf>
      </div>
    </Frame>
  );
}

/* -------------------------------------------------------------------------------------------------
 * QuickLink
 * -----------------------------------------------------------------------------------------------*/

interface QuickLinkProps {
  href: string;
  title: string;
  color: React.ComponentProps<typeof Cover>['color'];
}

const QuickLink = ({ href, title, color }: QuickLinkProps) => {
  const [className, style] = quickLink();
  return (
    <Link href={href} className={`group ${className}`} style={style}>
      <Cover
        color={color}
        size="xl"
        style={{ '--size': 14, '--border-radius': 'var(--radii_none)' }}
      />
      <span {...css({ '--flex': 'var(--flex_1)', '--font-weight': 'var(--weight_bold)' })}>
        {title}
      </span>
      <PlayBadge />
    </Link>
  );
};

const quickLink = css.compose({
  '--display': 'flex',
  '--align-items': 'center',
  '--gap': 3,
  '--pr': 3,
  '--overflow': 'hidden',
  '--border-radius': 'var(--radii_base)',
  '--background-color': 'var(--color_whiteA3)',
  '--transition': 'var(--morph_colors)',
  '--hover_background-color': 'var(--color_whiteA6)',
});

/* -------------------------------------------------------------------------------------------------
 * Shelf
 * -----------------------------------------------------------------------------------------------*/

interface ShelfProps {
  title: string;
  children: React.ReactNode;
}

const Shelf = ({ title, children }: ShelfProps) => (
  <section {...css({ '--display': 'grid', '--gap': 3 })}>
    <Heading level={2} style={{ '--font-weight': 'var(--weight_bold)' }}>
      {title}
    </Heading>
    <div
      {...css({
        '--display': 'grid',
        '--grid-template-columns': 'repeat(auto-fill, minmax(10rem, 1fr))',
        '--gap': 2,
        '--mx': -3,
      })}
    >
      {children}
    </div>
  </section>
);

/* -------------------------------------------------------------------------------------------------
 * ShelfCard
 * -----------------------------------------------------------------------------------------------*/

interface ShelfCardProps extends QuickLinkProps {
  description: string;
}

const ShelfCard = ({ href, title, description, color }: ShelfCardProps) => {
  const [className, style] = shelfCard();
  return (
    <Link href={href} className={`group ${className}`} style={style}>
      <div {...css({ '--position': 'relative', '--mb': 2 })}>
        <Cover
          color={color}
          style={{
            '--width': 'var(--size_full)',
            '--height': 'var(--size_auto)',
            '--aspect-ratio': '1',
            '--box-shadow': 'var(--shadow_lg)',
            '--shadow-color': 'var(--color_blackA5)',
          }}
        />
        <div {...css({ '--position': 'absolute', '--right': 2, '--bottom': 2 })}>
          <PlayBadge />
        </div>
      </div>
      <Heading level={3} variant={5} style={{ '--font-weight': 'var(--weight_normal)' }}>
        {title}
      </Heading>
      <p {...css({ '--font': 'var(--text_sm)', '--color': 'var(--color_gray11)' })}>
        {description}
      </p>
    </Link>
  );
};

const shelfCard = css.compose({
  '--display': 'block',
  '--p': 3,
  '--border-radius': 'var(--radii_md)',
  '--transition': 'var(--morph_colors)',
  '--hover_background-color': 'var(--color_whiteA3)',
});

/* -------------------------------------------------------------------------------------------------
 * PlayBadge
 * -----------------------------------------------------------------------------------------------*/

const PlayBadge = () => (
  <span
    {...css({
      '--display': 'grid',
      '--place-items': 'center',
      '--size': 10,
      '--border-radius': 'var(--radii_full)',
      '--background-color': '#65D368',
      '--color': 'var(--color_black)',
      '--opacity': 0,
      '--transition': 'opacity 150ms',
      '--group-hover_opacity': 1,
    })}
  >
    <Icon name="play-large-fill" size="md" role="presentation" />
  </span>
);
