import type { Metadata } from 'next'
import { MarketingNav } from '@/components/marketing/site/marketing-nav'
import { MarketingFooter } from '@/components/marketing/site/marketing-footer'
import { LandingVideo } from '@/components/marketing/site/landing-video'
import { AccountingLogos } from '@/components/marketing/site/accounting-logos'

export const metadata: Metadata = {
  title: 'WorkedWith | Every job agreed. Every job paid.',
  description:
    'Quoting and invoicing for UK trades where your clients build a reputation too. Quotes and extras approved by the client, paid by bank transfer with no fees, and late payments chased for you.',
}

const PROOF = [
  { title: 'Know your client before you quote', body: 'See how they have paid and treated other trades.' },
  { title: 'Every extra approved first', body: 'Quotes and extras are agreed in the client’s own account, on record.' },
  { title: 'Paid straight to your bank', body: 'No transaction fees. Invoices mark themselves paid, and late ones are chased for you.' },
]

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <MarketingNav dark />

      <header className="bg-brand-navy px-4 pb-16 pt-10 sm:px-6 sm:pt-16">
        <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[1fr_360px] lg:gap-16">
          <div className="text-center lg:text-left">
            <h1 className="text-balance text-4xl font-bold leading-[1.08] text-white sm:text-6xl">
              Every job agreed.
              <br />
              <span className="text-brand-amber">Every job paid.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-balance text-lg leading-relaxed text-white/75 lg:mx-0">
              Because on WorkedWith, your clients build a reputation too. Quote, invoice and get paid in one place, and
              every paid job builds your reviews.
            </p>
            <div className="mx-auto mt-8 flex max-w-md flex-col gap-3 sm:max-w-none sm:flex-row sm:justify-center lg:justify-start">
              <a href="/early-access" className="flex min-h-[52px] items-center justify-center rounded-xl bg-brand-amber px-7 text-base font-bold text-brand-navy hover:bg-amber-400">
                Get early access
              </a>
              <a href="/for-clients" className="flex min-h-[52px] items-center justify-center rounded-xl border-2 border-white/30 px-7 text-base font-semibold text-white hover:bg-white/10">
                Looking for a trade?
              </a>
            </div>
            <p className="mt-4 text-sm text-white/50">Opening soon. Join early access and be first in. Always free for clients.</p>
          </div>
          <LandingVideo />
        </div>
      </header>

      <section className="px-4 py-14 sm:px-6">
        <ul className="mx-auto grid max-w-6xl gap-4 sm:grid-cols-3">
          {PROOF.map((p, i) => (
            <li key={p.title} className="rounded-2xl bg-white p-6 shadow-sm">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-amber text-sm font-bold text-brand-navy">{i + 1}</span>
              <h2 className="mt-4 text-lg font-bold text-brand-navy">{p.title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-gray-600">{p.body}</p>
            </li>
          ))}
        </ul>
        <div className="mx-auto mt-4 flex max-w-6xl flex-col gap-5 rounded-2xl bg-white p-6 shadow-sm md:flex-row md:items-center md:justify-between">
          <div className="max-w-md">
            <h2 className="text-lg font-bold text-brand-navy">Your books stay up to date</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-gray-600">
              Invoices and payments sync to your accounting software, so there&apos;s nothing to type in twice. Switch it on whenever you&apos;re ready.
            </p>
          </div>
          <AccountingLogos />
        </div>
      </section>

      <section className="px-4 pb-14 sm:px-6">
        <div className="mx-auto max-w-3xl rounded-3xl bg-brand-navy p-8 text-center text-white sm:p-10">
          <h2 className="text-2xl font-bold sm:text-3xl">One price. No transaction fees.</h2>
          <p className="mt-3 text-white/70">
            £19.99 a month after a 30 day free trial, with no card needed to start. WorkedWith never holds your money.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <a href="/early-access" className="flex min-h-[48px] items-center justify-center rounded-xl bg-brand-amber px-6 text-sm font-bold text-brand-navy">Get early access</a>
            <a href="/pricing" className="flex min-h-[48px] items-center justify-center rounded-xl border-2 border-white/30 px-6 text-sm font-semibold text-white">See pricing</a>
          </div>
        </div>
      </section>

      <section className="px-4 pb-16 sm:px-6">
        <a href="/for-clients" className="mx-auto flex max-w-3xl flex-col items-center justify-between gap-3 rounded-2xl border-2 border-brand-amber bg-white p-6 text-center sm:flex-row sm:text-left">
          <span>
            <span className="block text-lg font-bold text-brand-navy">Looking for a trade?</span>
            <span className="block text-sm text-gray-600">Every review comes from a real, paid job. Always free for clients.</span>
          </span>
          <span className="inline-flex min-h-[44px] items-center rounded-xl bg-brand-navy px-5 text-sm font-bold text-white">How it works for clients</span>
        </a>
      </section>

      <MarketingFooter />
    </div>
  )
}
