import type { Metadata } from 'next'
import { MarketingNav } from '@/components/marketing/site/marketing-nav'
import { MarketingFooter } from '@/components/marketing/site/marketing-footer'
import { EarlyAccessForm } from './early-access-form'

export const metadata: Metadata = {
  title: 'Get early access | WorkedWith',
  description: 'WorkedWith opens soon. Join early access to be one of the first trades on it.',
}

const NEXT = [
  { t: 'We email you when we open', d: 'Early access trades get in first, before we open to everyone.' },
  { t: '30 days free, no card needed', d: 'Try everything properly before you pay a penny.' },
  { t: 'Send your first quote', d: 'Set up your profile and send a quote from your phone in minutes.' },
]

const POINTS = [
  'Quotes and extras approved by the client, on record',
  'Paid by bank transfer, with no transaction fees',
  'Late payments chased for you',
  'A reputation built from every paid job',
]

export default function EarlyAccessPage({ searchParams }: { searchParams: { from?: string } }) {
  const { from } = searchParams
  return (
    <div className="min-h-screen bg-gray-50">
      <MarketingNav dark />
      <main className="border-b border-white/10 bg-brand-navy px-4 pb-16 pt-10 sm:px-6 sm:pt-14 lg:pb-24">
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1fr_540px] lg:items-start lg:gap-16">
          <div className="text-white">
            <p className="text-sm font-semibold uppercase tracking-widest text-brand-amber">Opening soon</p>
            <h1 className="mt-3 text-balance text-4xl font-bold leading-tight sm:text-5xl">Be one of the first trades on WorkedWith</h1>
            <p className="mt-4 max-w-lg text-lg leading-relaxed text-white/75">
              Leave your details and we&apos;ll email you the moment we open. £19.99 a month after a 30 day free trial, and always free for your clients.
            </p>
            <ul className="mt-6 space-y-3">
              {POINTS.map(p => (
                <li key={p} className="flex gap-3 text-white/85"><span className="font-bold text-brand-amber">✓</span>{p}</li>
              ))}
            </ul>
            <div className="mt-10 rounded-2xl border border-white/10 bg-white/5 p-6">
              <p className="text-sm font-semibold uppercase tracking-widest text-white/50">What happens next</p>
              <ol className="mt-4 space-y-4">
                {NEXT.map((n, i) => (
                  <li key={n.t} className="flex gap-4">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-amber text-sm font-bold text-brand-navy">{i + 1}</span>
                    <div>
                      <p className="font-semibold text-white">{n.t}</p>
                      <p className="mt-0.5 text-sm text-white/60">{n.d}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
          <div className="rounded-3xl bg-white p-6 shadow-xl sm:p-8">
            <EarlyAccessForm source={from} />
          </div>
        </div>
      </main>
      <MarketingFooter />
    </div>
  )
}
