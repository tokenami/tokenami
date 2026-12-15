import { css } from '@/css'
import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import './fonts.css'
import './tokenami.css'

export const metadata: Metadata = {
  title: 'Tokenami — What if hover:bg-${color} just worked?',
  description:
    'Utility-first CSS for dynamic UIs. Built for type-safe design systems, and powered by intent-driven compilation.',
  icons: { icon: '/logo.svg' },
}

export default function RootLayout({ children }: { children: ReactNode }) {
  const [documentRootCn] = documentRoot()

  return (
    <html className={documentRootCn()} lang="en-GB">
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

const documentRoot = css.compose({ '--motion_scroll-behavior': 'smooth' })
