import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { lookupClient } from '@/actions/client-lookup'
import { ClientRecordView } from '@/components/client-record/client-record-view'
import { Card, Notice } from '@/components/ui'

export const metadata = { title: 'Client lookup | WorkedWith' }

const WHAT_YOU_SEE = [
  { t: 'How they pay', d: 'Jobs paid on time, paid late or still owing, from other trades on WorkedWith.' },
  { t: 'What trades say', d: 'Reviews of the client from trades who did paid work for them.' },
  { t: 'Anything to watch', d: 'Disputes and red flags, so you can price the risk or walk away.' },
]

/** Look up a client by exact email or mobile before quoting (PRD 14). */
export default async function SearchPage({ searchParams }: { searchParams: { q?: string } }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/')
  const q = searchParams.q?.trim() ?? ''
  const result = q ? await lookupClient(q) : null
  if (result?.status === 'unauthorized') redirect('/dashboard')

  return (
    <div className="pb-8">
      <section className="bg-brand-navy px-4 pb-6 pt-5 text-white sm:px-6">
        <div className="mx-auto max-w-2xl">
          <h1 className="text-2xl font-bold">Know your client before you quote</h1>
          <p className="mt-1 text-sm text-white/70">Enter their exact email or mobile to see how they&apos;ve treated other trades.</p>
          <form method="GET" className="mt-4 flex gap-2">
            <div className="relative flex-1">
              <svg viewBox="0 0 24 24" aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400">
                <circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="m15.5 15.5 5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
              <input name="q" defaultValue={q} required autoComplete="off" autoCapitalize="none"
                placeholder="Email or mobile" aria-label="Client email or mobile"
                className="min-h-[52px] w-full rounded-xl border-0 bg-white pl-11 pr-3 text-base text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-amber" />
            </div>
            <button className="min-h-[52px] shrink-0 rounded-xl bg-brand-amber px-5 font-bold text-brand-navy">Look up</button>
          </form>
          <p className="mt-2 text-xs text-white/50">Up to 20 lookups a day. Every lookup is logged, and clients are never searchable by name.</p>
        </div>
      </section>

      <div className="mx-auto max-w-2xl space-y-4 px-4 pt-4 sm:px-6">
        {result?.status === 'invalid' && <Notice tone="amber">{result.error}</Notice>}
        {result?.status === 'rate_limited' && <Notice tone="red">You have used your 20 lookups for the last 24 hours. Try again later.</Notice>}
        {result?.status === 'not_found' && (
          <Card>
            <p className="font-semibold text-brand-navy">No record yet for {q}</p>
            <p className="mt-1 text-sm text-gray-600">They haven&apos;t had a job through WorkedWith. Send them a quote and their record starts with your job.</p>
            <a href="/quotes/new" className="mt-3 inline-flex min-h-[44px] items-center rounded-xl bg-brand-amber px-4 text-sm font-bold text-brand-navy">Send them a quote</a>
          </Card>
        )}
        {result?.status === 'found' && <Card><ClientRecordView r={result.record} /></Card>}

        {!result && (
          <Card>
            <h2 className="text-base font-bold text-brand-navy">What you&apos;ll see</h2>
            <dl className="mt-2 divide-y divide-gray-100">
              {WHAT_YOU_SEE.map(w => (
                <div key={w.t} className="py-3">
                  <dt className="font-semibold text-gray-900">{w.t}</dt>
                  <dd className="mt-0.5 text-sm text-gray-600">{w.d}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-2 text-xs text-gray-500">You&apos;ll also see a client&apos;s record automatically when you send them a quote.</p>
          </Card>
        )}
      </div>
    </div>
  )
}
