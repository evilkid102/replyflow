import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono, Instrument_Serif } from 'next/font/google'
import Script from 'next/script'
import type { ReactNode } from 'react'
import { Toaster } from '@/components/ui/toaster'
import { publicEnv } from '@/lib/env'
import './globals.css'

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] })
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] })
const instrumentSerif = Instrument_Serif({
  variable: '--font-instrument-serif',
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
})

export const metadata: Metadata = {
  metadataBase: new URL(publicEnv.appUrl),
  title: {
    default: 'ReplyFlow: the calm shared inbox for small teams',
    template: '%s · ReplyFlow',
  },
  description:
    'ReplyFlow is a shared inbox for small support teams, with AI reply drafts, summaries and triage included in every paid plan.',
  applicationName: 'ReplyFlow',
  openGraph: { type: 'website', siteName: 'ReplyFlow' },
  twitter: { card: 'summary_large_image' },
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fafaf9' },
    { media: '(prefers-color-scheme: dark)', color: '#12100f' },
  ],
}

// Applies the saved theme before paint to avoid a light→dark flash.
const THEME_SCRIPT = `try{var t=localStorage.getItem('rf-theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}`

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${instrumentSerif.variable} h-full`}
    >
      <body className="min-h-full">
        <Script id="theme" strategy="beforeInteractive">
          {THEME_SCRIPT}
        </Script>
        {children}
        <Toaster />
      </body>
    </html>
  )
}
