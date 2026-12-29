import { css } from '@/css';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './fonts.css';
import './tokenami.css';

const socialImage = {
  url: 'https://tokenami.com/tokenami-og.png',
  width: 1200,
  height: 630,
  alt: 'Tokenami — Utility-first CSS for dynamic UIs',
};

export const metadata: Metadata = {
  openGraph: { type: 'website', siteName: 'Tokenami', images: [socialImage] },
  twitter: { card: 'summary_large_image', images: [socialImage] },
  title: 'Tokenami — What if hover:bg-${color} just worked?',
  description:
    'Utility-first CSS for dynamic UIs. Built for type-safe design systems, and powered by intent-driven compilation.',
  icons: { icon: '/logo.svg' },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html {...css({ '--motion-safe_scroll-behavior': 'smooth' })} lang="en-GB">
      <head>
        <link
          rel="preload"
          href="/geist.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
