import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { PwaSetup } from '@/components/pwa-setup'
import { ActivityBar } from '@/components/activity-bar'
import { Suspense } from 'react'
import { CookieBanner } from '@/components/cookie-banner'
import { MetaPixel } from '@/components/meta-pixel'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'WorkedWith | Know who you\'re working with',
  description: 'The only platform where both the tradesperson and the client have a reputation to protect. Mutual reviews. ID checks. Real accountability.',
  openGraph: {
    title: 'WorkedWith | Know who you\'re working with',
    description: 'The only platform where both the tradesperson and the client have a reputation to protect. Mutual reviews. ID checks. Real accountability.',
    siteName: 'WorkedWith',
    type: 'website',
  },
  manifest: '/manifest.json',
  appleWebApp: { capable: true, title: 'WorkedWith', statusBarStyle: 'black-translucent' },
  icons: { apple: '/apple-touch-icon.png' },
  // Meta Business domain verification: must be in the server rendered <head>
  other: { 'facebook-domain-verification': 'srjvtp6rlucd4cpqb1zkszbhwoahmy' },
}

export const viewport: Viewport = {
  themeColor: '#0F1F3D',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="antialiased font-sans">
        <ActivityBar />
        {children}
        <PwaSetup />
        <CookieBanner />
        <Suspense fallback={null}><MetaPixel /></Suspense>
      </body>
    </html>
  )
}
