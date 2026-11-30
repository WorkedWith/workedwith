import type { Metadata } from 'next'
import { MarketingNav } from '@/components/marketing/site/marketing-nav'
import { MarketingFooter } from '@/components/marketing/site/marketing-footer'
import { FindForm } from '../find/find-form'

export const metadata: Metadata = {
  title: 'Find a trade you can trust | WorkedWith',
  description:
    'Find trades near you where every review comes from a real, paid job. Always free for clients.',
}

const POPULAR = [
  'Plumber', 'Electrician', 'Builder', 'Painter and Decorator', 'Roofer', 'Joiner',
  'Plasterer', 'Flooring Fitter', 'Kitchen Fitter', 'Bathroom Fitter', 'Landscaper', 'Handyman',
]

const TRUST = [
  { title: 'Real, paid jobs only', body: 'A trade can only be reviewed after a job that ran through WorkedWith and was paid for. Reviews cannot be bought or invented.' },
  { title: 'Honest on both sides', body: 'Neither review shows until both are in, then they publish together. Nobody can write back in revenge.' },
  { title: 'More than a star rating', body: 'See how many paid jobs a trade has done, how long they have been with us, and whether they are ID checked and insured.' },
]

export default function ForClientsPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <MarketingNav dark />

      <header className="bg-brand-navy px-4 pb-14 pt-10 sm:px-6 sm:pt-16">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="text-balance text-4xl font-bold leading-[1.1] text-white sm:text-5xl">
            Find a trade you can trust.
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-balance text-lg leading-relaxed text-white/75">
            Every review on WorkedWith comes from a real, paid job. Always free for clients.
          </p>
          <div className="mt-8 rounded-2xl bg-white/10 p-5 text-left shadow-xl ring-1 ring-white/20">
            <FindForm />
          </div>
          <div className="mt-6">
            <p className="text-sm font-semibold text-white/60">Popular trades</p>
            <ul className="mt-3 flex flex-wrap justify-center gap-2">
              {POPULAR.map(t => (
                <li key={t}>
                  <a href={`/find?trade=${encodeURIComponent(t)}`} className="inline-flex min-h-[40px] items-center rounded-full bg-white/10 px-4 text-sm font-medium text-white ring-1 ring-white/20 hover:bg-white/20">
                    {t}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </header>

      <section className="px-4 py-14 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-center text-2xl font-bold text-brand-navy sm:text-3xl">Why you can trust the reviews</h2>
          <ul className="mt-8 grid gap-4 sm:grid-cols-3">
            {TRUST.map(f => (
              <li key={f.title} className="rounded-2xl bg-white p-6 shadow-sm">
                <h3 className="text-lg font-bold text-brand-navy">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">{f.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="px-4 pb-14 sm:px-6">
        <div className="mx-auto grid max-w-6xl items-center gap-8 rounded-3xl bg-white p-8 shadow-sm sm:p-10 lg:grid-cols-[1fr_380px]">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-amber-700">Your reviews</p>
            <h2 className="mt-3 text-3xl font-bold text-brand-navy">Trades review you too</h2>
            <p className="mt-4 leading-relaxed text-gray-600">
              After each job, you and your trade review each other. Clear about what you want and paid on time? Your record
              shows it, and good trades are happy to work for you.
            </p>
            <ul className="mt-6 space-y-3 text-sm text-gray-700">
              <li className="flex gap-3"><span className="font-bold text-green-700">✓</span><span><b>Private.</b> Your record is never public or searchable by name. Only trades quoting you can see it.</span></li>
              <li className="flex gap-3"><span className="font-bold text-green-700">✓</span><span><b>Fair.</b> Every review comes from a real job, and you can reply to any review or dispute it.</span></li>
              <li className="flex gap-3"><span className="font-bold text-green-700">✓</span><span><b>In your hands.</b> Nothing on a job is agreed unless you approve it in your own account.</span></li>
            </ul>
          </div>
          <div aria-hidden="true" className="rounded-2xl border border-gray-100 bg-gray-50 p-5">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-500 text-base font-bold text-white">PS</span>
              <div>
                <p className="font-bold text-brand-navy">Priya Shah</p>
                <p className="text-xs text-gray-500">Client since 2025</p>
              </div>
            </div>
            <div className="mt-4 flex items-center gap-3 rounded-xl bg-green-50 p-4">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-green-600 text-white">✓</span>
              <div>
                <p className="font-bold text-green-900">Good payer</p>
                <p className="text-xs text-green-800">8 jobs, every one paid on time</p>
              </div>
            </div>
            <div className="mt-3 rounded-xl bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-brand-amber">★★★★★</span>
                <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-800">Paid job</span>
              </div>
              <p className="mt-2 text-sm text-gray-700">“Clear about what she wanted and paid the same day.”</p>
              <p className="mt-1 text-xs text-gray-500">Hale Plumbing</p>
            </div>
          </div>
        </div>
      </section>

      <section className="px-4 pb-16 sm:px-6">
        <div className="mx-auto max-w-3xl rounded-3xl bg-brand-navy p-8 text-center text-white sm:p-10">
          <h2 className="text-2xl font-bold">Had a quote from a trade on WorkedWith?</h2>
          <p className="mt-3 text-white/70">
            Open the link in your text or email. It takes you straight to your quote, with no app or password.
          </p>
          <a href="/sign-in" className="mt-6 inline-flex min-h-[48px] items-center justify-center rounded-xl bg-brand-amber px-6 text-sm font-bold text-brand-navy">
            See my jobs
          </a>
        </div>
      </section>

      <MarketingFooter />
    </div>
  )
}
