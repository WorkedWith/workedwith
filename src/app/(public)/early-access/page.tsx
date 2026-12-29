import type { Metadata } from 'next'
import { MarketingFooter } from '@/components/marketing/site/marketing-footer'
import { EarlyAccessForm } from './early-access-form'

export const metadata: Metadata = {
  title: 'Get early access | WorkedWith',
  description: 'Quote, get paid and stop chasing. WorkedWith opens soon for UK trades. Join the list and get in first.',
  // A page's own share settings replace the site ones, so the picture and the rest are repeated here
  openGraph: {
    title: 'Get early access to WorkedWith',
    description: 'Quote, get paid and stop chasing. WorkedWith opens soon for UK trades. Join the list and get in first.',
    siteName: 'WorkedWith',
    type: 'website',
    locale: 'en_GB',
    images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'WorkedWith: every job agreed, every job paid' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Get early access to WorkedWith',
    description: 'Quote, get paid and stop chasing. WorkedWith opens soon for UK trades. Join the list and get in first.',
    images: ['/opengraph-image'],
  },
}

const TICKS = [
  'Clients approve quotes and extras in writing',
  'Paid straight to your bank, no fees',
  'Late payments chased for you',
]

/** Landing page for adverts: headline, form, three ticks. Nothing else to read before signing up. */
export default function EarlyAccessPage({ searchParams }: { searchParams: { from?: string } }) {
  const { from } = searchParams
  return (
    <div className="min-h-screen bg-brand-navy">
      <header className="px-5 pt-5 sm:px-6">
        <div className="mx-auto max-w-5xl">
          <a href="/" className="text-xl font-bold tracking-tight text-white">
            Worked<span className="text-brand-amber">With</span>
          </a>
        </div>
      </header>
      <main className="px-5 pb-14 pt-6 sm:px-6 sm:pt-12">
        <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[1.3fr_1fr] lg:items-center lg:gap-16">
          <div className="text-white">
            <h1 className="text-[2.6rem] font-extrabold leading-[1.02] tracking-tight sm:text-6xl">
              <span className="sm:whitespace-nowrap">Quote it. Get paid.</span>
              <span className="block text-brand-amber">Stop chasing.</span>
            </h1>
            <p className="mt-4 text-lg leading-snug text-white/75">
              The app for UK trades. Opening soon, and early sign ups get in first.
            </p>
            <ul className="mt-6 hidden space-y-3 lg:block">
              {TICKS.map(t => <Tick key={t} text={t} />)}
            </ul>
          </div>
          <div className="rounded-2xl bg-white p-5 shadow-xl sm:p-8">
            <EarlyAccessForm source={from} />
          </div>
          <ul className="space-y-3 text-white lg:hidden">
            {TICKS.map(t => <Tick key={t} text={t} />)}
          </ul>
        </div>
        <p className="mx-auto mt-8 max-w-5xl text-sm text-white/55">
          30 days free, no card needed, then £19.99 a month. Always free for your clients.
        </p>
      </main>
      <MarketingFooter />
    </div>
  )
}

function Tick({ text }: { text: string }) {
  return (
    <li className="flex items-start gap-3 text-base font-medium">
      <svg aria-hidden="true" viewBox="0 0 20 20" className="mt-0.5 h-5 w-5 shrink-0 text-brand-amber">
        <path d="M4 10.5 8 14.5 16 6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {text}
    </li>
  )
}
