import type { Metadata } from 'next'
import { MarketingFooter } from '@/components/marketing/site/marketing-footer'
import { EarlyAccessForm } from './early-access-form'
import { AppPreview } from './app-preview'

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

/**
 * One version per advert, picked by ?v=a|b|c on the advert link, opening with that advert's own headline.
 * No v (or anything else) gets version a. The version is saved with the sign up, inside source.
 */
const VERSIONS = {
  // A: "That client"
  a: {
    lines: ['Your clients have'],
    amber: 'a reputation too.',
    sub: 'Quoting and invoicing for UK trades. See how a client has paid other trades before you take the job.',
  },
  // B: "Extras approved"
  b: {
    lines: ['Every extra', 'approved'],
    amber: 'before you do it.',
    sub: 'Quoting and invoicing for UK trades, where your clients have a reputation to protect. Price it on site, and they approve it from their own account.',
  },
  // C: "Getting paid"
  c: {
    lines: ['Quote it.', 'Get it approved.'],
    amber: 'Get paid.',
    sub: 'Quoting and invoicing for UK trades. Reminders go out in your business name, and your client gets reviewed too.',
  },
} as const
type Version = keyof typeof VERSIONS

const TICKS = [
  'Clients approve quotes and extras from their own account',
  'Paid straight to your bank, with reminders sent for you',
  'Every client gets reviewed after the job',
]

/** Landing page for adverts: headline, form, three ticks, then a look at the app. */
export default function EarlyAccessPage({ searchParams }: { searchParams: { from?: string; v?: string } }) {
  const v: Version = searchParams.v && searchParams.v in VERSIONS ? (searchParams.v as Version) : 'a'
  const copy = VERSIONS[v]
  const source = [searchParams.from?.slice(0, 50), searchParams.v ? v : null].filter(Boolean).join(':')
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
        <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[1.25fr_1fr] lg:items-center lg:gap-16">
          <div className="text-white">
            <p className="mb-3 inline-block rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-brand-amber">
              Opening soon. Your 30 days free start the day we open.
            </p>
            {/* Each line set on purpose so the advert's headline never breaks mid phrase */}
            <h1 className="text-[2.35rem] font-extrabold leading-[1.05] tracking-tight sm:text-[3.4rem]">
              {copy.lines.map(l => <span key={l} className="block">{l}</span>)}
              <span className="block text-brand-amber">{copy.amber}</span>
            </h1>
            <p className="mt-4 text-lg leading-snug text-white/75">{copy.sub}</p>
            <ul className="mt-6 hidden space-y-3 lg:block">
              {TICKS.map(t => <Tick key={t} text={t} />)}
            </ul>
          </div>
          <div className="rounded-2xl bg-white p-5 shadow-xl sm:p-8">
            <EarlyAccessForm source={source || undefined} />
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
              When the job&apos;s paid, you review each other. Neither review shows until you&apos;ve both submitted, so it&apos;s fair both ways.
            </p>
            <p className="mt-3 leading-relaxed text-white/70">
              Every job adds to the client&apos;s record, so the next trade can see how they pay before quoting.
            </p>
          </div>
          <AppPreview />
        </section>

        <p className="mx-auto mt-12 max-w-5xl text-sm text-white/55">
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
