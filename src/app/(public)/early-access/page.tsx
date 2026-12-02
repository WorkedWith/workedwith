import type { Metadata } from 'next'
import { MarketingNav } from '@/components/marketing/site/marketing-nav'
import { MarketingFooter } from '@/components/marketing/site/marketing-footer'
import { EarlyAccessForm } from './early-access-form'

export const metadata: Metadata = {
  title: 'Get early access | WorkedWith',
  description: 'WorkedWith opens soon. Join early access to be one of the first trades on it.',
}

const POINTS = [
  { t: 'Quotes and extras on record', d: 'Your client approves every quote and every extra from their own account.' },
  { t: 'Paid by bank transfer', d: 'Straight to your bank, with no transaction fees.' },
  { t: 'Late payments chased for you', d: 'Polite reminders go out on time, so you don\'t have to send them.' },
  { t: 'A reputation from real jobs', d: 'Every review comes from a paid job, and your clients get reviewed too.' },
]

export default function EarlyAccessPage({ searchParams }: { searchParams: { from?: string } }) {
  const { from } = searchParams
  return (
    <div className="min-h-screen bg-gray-50">
      <MarketingNav dark />
      <main className="border-b border-white/10 bg-brand-navy px-4 pb-16 pt-10 sm:px-6 sm:pt-14 lg:pb-24">
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-2 lg:items-stretch lg:gap-16">
          <div className="flex flex-col text-white">
            <h1 className="text-balance text-4xl font-bold leading-tight sm:text-5xl">Be one of the first trades on WorkedWith</h1>
            <p className="mt-4 max-w-lg text-lg leading-relaxed text-white/75">
              We open soon. Leave your details and we&apos;ll email you the day we do. £19.99 a month after a 30 day free trial, and always free for your clients.
            </p>
            <dl className="mt-8 divide-y divide-white/10 border-y border-white/10">
              {POINTS.map(p => (
                <div key={p.t} className="py-4">
                  <dt className="font-semibold text-white">{p.t}</dt>
                  <dd className="mt-1 text-sm leading-relaxed text-white/60">{p.d}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-8 text-sm leading-relaxed text-white/60 lg:mt-auto lg:pt-8">
              Early access trades get in first, with 30 days free and no card needed.
            </p>
          </div>
          <div className="flex flex-col justify-center rounded-2xl bg-white p-6 sm:p-8">
            <h2 className="text-xl font-bold text-brand-navy">Join the early access list</h2>
            <p className="mb-6 mt-1 text-sm text-gray-500">Takes a minute. We only use this to tell you when we open.</p>
            <EarlyAccessForm source={from} />
          </div>
        </div>
      </main>
      <MarketingFooter />
    </div>
  )
}
