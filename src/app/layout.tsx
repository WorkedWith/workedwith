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

const SITE_TITLE = 'WorkedWith | Every job agreed. Every job paid.'
const SITE_DESCRIPTION = 'Quoting, invoicing and payments for UK trades, where your clients build a reputation too. No transaction fees, and always free for clients.'

export const metadata: Metadata = {
  metadataBase: new URL('https://workedwith.co.uk'),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    siteName: 'WorkedWith',
    type: 'website',
    locale: 'en_GB',
  },
  twitter: { card: 'summary_large_image', title: SITE_TITLE, description: SITE_DESCRIPTION },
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
