import type { Metadata } from 'next'
import { MarketingFooter } from '@/components/marketing/site/marketing-footer'
import { EarlyAccessForm } from './early-access-form'
import { AppPreview } from './app-preview'
import { JoinButton } from './join-button'

const SHARE_DESCRIPTION = 'Quoting and invoicing for UK trades, where your clients have a reputation to protect too. Opening soon: join the list and get in first.'

export const metadata: Metadata = {
  title: 'Get early access | WorkedWith',
  description: SHARE_DESCRIPTION,
  // A page's own share settings replace the site ones, so the picture and the rest are repeated here
  openGraph: {
    title: 'Get early access to WorkedWith',
    description: SHARE_DESCRIPTION,
    siteName: 'WorkedWith',
    type: 'website',
    locale: 'en_GB',
    images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'WorkedWith: every job agreed, every job paid' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Get early access to WorkedWith',
    description: SHARE_DESCRIPTION,
    images: ['/opengraph-image'],
  },
}

// One page for every advert while the adverts themselves are being tested. One line from each advert below.
const TICKS = [
  'See how a client has paid other trades before you take the job',
  'Every extra approved by your client before you do it',
  'Paid straight to your bank, with late payments chased for you',
]

/** Landing page for adverts: headline, form, three ticks, then a look at the app. */
export default function EarlyAccessPage({ searchParams }: { searchParams: { from?: string } }) {
  const source = searchParams.from?.slice(0, 60)
  return (
    <div className="min-h-screen bg-brand-navy">
      <header className="px-5 pt-4 sm:px-6 sm:pt-5">
        <div className="mx-auto max-w-5xl">
          <a href="/" className="text-xl font-bold tracking-tight text-white">
            Worked<span className="text-brand-amber">With</span>
          </a>
        </div>
      </header>
      <main className="px-5 pb-14 pt-4 sm:px-6 sm:pt-12">
        <div className="mx-auto grid max-w-5xl gap-5 lg:grid-cols-[1.25fr_1fr] lg:items-center lg:gap-16">
          <div className="text-white">
            <h1 className="text-[2.35rem] font-extrabold leading-[1.05] tracking-tight sm:text-[3.4rem]">
              <span className="block">Every job agreed.</span>
              <span className="block text-brand-amber">Every job paid.</span>
            </h1>
            <p className="mt-3 text-lg leading-snug text-white/75">Quoting and invoicing for UK trades, where your clients build a reputation too.</p>
            <ul className="mt-6 hidden space-y-3 lg:block">
              {TICKS.map(t => <Tick key={t} text={t} />)}
            </ul>
          </div>
          <div id="join" className="scroll-mt-4 rounded-2xl bg-white p-5 shadow-xl sm:p-8">
            <EarlyAccessForm source={source} />
          </div>
          <ul className="space-y-3 text-white lg:hidden">
            {TICKS.map(t => <Tick key={t} text={t} />)}
          </ul>
        </div>

        <section className="mx-auto mt-14 grid max-w-5xl items-center gap-8 lg:mt-20 lg:grid-cols-2 lg:gap-16">
          <div className="text-white">
            <h2 className="text-2xl font-bold sm:text-3xl">Both sides on record</h2>
            <p className="mt-3 leading-relaxed text-white/70">
              Your client accepts the quote and every extra in their own account, so nothing is agreed on a nod.
              When the job&apos;s done, you review each other. Reviews stay hidden until you&apos;ve both submitted, or the review window closes, so neither side can retaliate.
            </p>
            <p className="mt-3 leading-relaxed text-white/70">
              Every job adds to the client&apos;s record, so the next trade can see how they pay before quoting.
            </p>
          </div>
          <AppPreview />
        </section>

        <div className="mx-auto mt-12 max-w-5xl">
          <JoinButton />
        </div>

        <p className="mx-auto mt-6 max-w-5xl text-sm text-white/55">
          30 days free, no card needed, then £19.99 a month. Always free for your clients.
        </p>
      </main>
      {/* Thin line so the page and the footer, both navy, read as separate */}
      <div className="border-t border-white/20" />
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
