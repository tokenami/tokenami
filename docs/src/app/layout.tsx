import { css } from '@/css'
import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import './tokenami.css'

export const metadata: Metadata = {
  title: 'Tokenami — Utility-first CSS for dynamic UIs',
  description:
    'Everything you love about utility-first CSS, expressed through type-safe CSS variables.',
  icons: { icon: '/logo.svg' },
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html style={css({ '--motion_scroll-behavior': 'smooth' })} lang="en">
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
  )
}
