import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { formatPence } from '@/lib/money'
import { jobFilterOf, nextStepForTrade, plannedStartShort, JOB_STATUS_LABEL, type JobFilter } from '@/lib/jobs/status'
import { LinkButton, Pill } from '@/components/ui'
import { RequestCard, type RequestCardData } from '@/components/quote-requests/request-card'
import type { PaymentStage, Quote } from '@/types/v42'

export const metadata = { title: 'Jobs | WorkedWith' }

const FILTERS: { key: JobFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'drafts', label: 'Drafts' },
  { key: 'quotes', label: 'Quotes' },
  { key: 'booked', label: 'Booked' },
  { key: 'in_progress', label: 'In progress' },
  { key: 'awaiting_payment', label: 'Awaiting payment' },
  { key: 'paid', label: 'Paid' },
]

/** One list of quotes and jobs (PRD 18 Jobs). */
export default async function JobsPage({ searchParams }: { searchParams: { f?: string } }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/sign-in')
  const admin = createAdminClient()
  const filter = (FILTERS.find(f => f.key === searchParams.f)?.key ?? 'all') as JobFilter

  const { data: jobs } = await admin
    .from('jobs')
    .select('id, title, status, agreed_start_date, started_at, current_quote_id, total_pence, created_at')
    .eq('flow', 'quote')
    .eq('trade_user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(200)
  const ids = (jobs ?? []).map(j => j.id as string)

  // New quote requests from the profile sit above the list until quoted or turned down
  const { data: tp } = await admin.from('trade_profiles').select('id').eq('user_id', user.id).maybeSingle()
  const { data: reqRows } = tp
    ? await admin.from('quote_requests').select('id, client_name, description, job_postcode, created_at').eq('trade_profile_id', tp.id as string).eq('status', 'new').order('created_at', { ascending: false }).limit(20)
    : { data: [] }
  const requests: RequestCardData[] = (reqRows ?? []).map(r => ({
    id: r.id as string,
    clientName: r.client_name as string,
    description: r.description as string,
    area: ((r.job_postcode as string | null) ?? '').split(' ')[0],
    receivedLabel: new Date(r.created_at as string).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
  }))
  const [{ data: quotes }, { data: stages }] = await Promise.all([
    ids.length ? admin.from('quotes').select('id, job_id, status, deposit_required, client_name, client_company_name, planned_start_type, planned_start_date, total_pence').in('job_id', ids) : Promise.resolve({ data: [] }),
    ids.length ? admin.from('payment_stages').select('job_id, status, is_deposit, name, position').in('job_id', ids).order('position') : Promise.resolve({ data: [] }),
  ])
  const quoteById = new Map((quotes ?? []).map(q => [q.id as string, q as unknown as Quote]))
  const latestByJob = new Map<string, Quote>()
  for (const q of (quotes ?? []) as unknown as Quote[]) if (!latestByJob.has(q.job_id)) latestByJob.set(q.job_id, q)
  const stagesByJob = new Map<string, PaymentStage[]>()
  for (const s of (stages ?? []) as unknown as PaymentStage[]) stagesByJob.set(s.job_id, [...(stagesByJob.get(s.job_id) ?? []), s])

  const rows = (jobs ?? []).map(j => {
    const q = (j.current_quote_id ? quoteById.get(j.current_quote_id as string) : null) ?? latestByJob.get(j.id as string) ?? null
    const st = stagesByJob.get(j.id as string) ?? []
    return {
      id: j.id as string,
      title: (j.title as string | null) ?? 'Job',
      client: q ? (q.client_company_name ?? q.client_name) : '',
      status: j.status as string,
      filter: (q?.status === 'draft' ? 'drafts' : jobFilterOf({ status: j.status as never }, st)) as JobFilter,
      start: plannedStartShort(q?.planned_start_type, q?.planned_start_date, j.agreed_start_date as string | null),
      next: nextStepForTrade({ status: j.status as never, agreed_start_date: j.agreed_start_date as string | null, started_at: j.started_at as string | null }, q, st),
      total: (j.total_pence as number | null) ?? q?.total_pence ?? 0,
    }
  }).filter(r => filter === 'all' || r.filter === filter)

  const all = (jobs ?? []).map(j => {
    const st = stagesByJob.get(j.id as string) ?? []
    return { filter: jobFilterOf({ status: j.status as never }, st), total: (j.total_pence as number | null) ?? 0 }
  })
  const count = (k: JobFilter) => all.filter(r => r.filter === k).length
  const owed = all.filter(r => r.filter === 'awaiting_payment').reduce((n, r) => n + r.total, 0)
  const tone = (status: string): 'green' | 'grey' | 'blue' | 'amber' =>
    status === 'paid' ? 'green' : status === 'cancelled' ? 'grey' : status === 'completed' ? 'amber' : 'blue'

  return (
    <div className="pb-8">
      <section className="bg-brand-navy px-4 pb-6 pt-5 text-white sm:px-6">
        <div className="mx-auto max-w-4xl">
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-2xl font-bold">Jobs</h1>
            <a href="/quotes/new" className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-brand-amber px-4 text-sm font-bold text-brand-navy">
              <span className="text-lg leading-none">+</span> New quote
            </a>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2">
            <a href="/jobs?f=quotes" className="rounded-xl bg-white/10 px-3 py-2.5">
              <p className="text-xl font-bold tabular-nums">{count('quotes')}</p>
              <p className="text-xs text-white/70">Quotes out</p>
            </a>
            <a href="/jobs?f=booked" className="rounded-xl bg-white/10 px-3 py-2.5">
              <p className="text-xl font-bold tabular-nums">{count('booked') + count('in_progress')}</p>
              <p className="text-xs text-white/70">Booked and on</p>
            </a>
            <a href="/jobs?f=awaiting_payment" className="rounded-xl bg-white/10 px-3 py-2.5">
              <p className="text-xl font-bold tabular-nums">{formatPence(owed)}</p>
              <p className="text-xs text-white/70">Owed to you</p>
            </a>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-4xl space-y-4 px-4 pt-4 sm:px-6">
        <nav aria-label="Filter jobs" className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1.5 sm:mx-0 sm:px-0">
          {FILTERS.map(f => (
            <a key={f.key} href={f.key === 'all' ? '/jobs' : `/jobs?f=${f.key}`} aria-current={filter === f.key ? 'page' : undefined}
              className={`flex min-h-[40px] shrink-0 items-center rounded-full px-4 text-sm font-semibold ${filter === f.key ? 'bg-brand-navy text-white' : 'bg-white text-gray-700 ring-1 ring-gray-200'}`}>
              {f.label}
            </a>
          ))}
        </nav>

        {requests.length > 0 && filter === 'all' && (
          <section aria-labelledby="requests-heading">
            <h2 id="requests-heading" className="mb-2 text-sm font-bold text-brand-navy">Quote requests ({requests.length})</h2>
            <ul className="space-y-2">{requests.map(r => <RequestCard key={r.id} r={r} />)}</ul>
          </section>
        )}

        {rows.length === 0 && requests.length > 0 && filter === 'all' ? null : rows.length === 0 ? (
          filter === 'all' ? (
            <div className="rounded-2xl border border-gray-200 bg-white p-6">
              <h2 className="text-lg font-bold text-brand-navy">Your first job starts with a quote</h2>
              <ol className="mt-4 space-y-3 text-sm text-gray-700">
                <li className="flex gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-100 text-xs font-bold text-amber-800">1</span><span><b className="text-gray-900">Send a quote</b> from your phone. Add items you&apos;ve charged before in a tap.</span></li>
                <li className="flex gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-100 text-xs font-bold text-amber-800">2</span><span><b className="text-gray-900">Your client accepts</b> in their own account, so the price is on record.</span></li>
                <li className="flex gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-100 text-xs font-bold text-amber-800">3</span><span><b className="text-gray-900">Get paid</b> and you both leave a review.</span></li>
              </ol>
              <LinkButton href="/quotes/new" full className="mt-5">Send your first quote</LinkButton>
            </div>
          ) : (
            <div className="rounded-2xl border border-gray-200 bg-white p-6 text-center text-sm text-gray-600">Nothing in {FILTERS.find(f => f.key === filter)?.label.toLowerCase()} right now.</div>
          )
        ) : (
          <ul className="space-y-2">
            {rows.map(r => (
              <li key={r.id}>
                <a href={`/jobs/${r.id}`} className="flex items-center gap-3 rounded-2xl border border-gray-200 bg-white p-4 hover:border-brand-navy/30">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-navy/5 text-sm font-bold text-brand-navy" aria-hidden="true">
                    {(r.client || r.title).trim().charAt(0).toUpperCase() || 'J'}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="truncate font-semibold text-brand-navy">{r.title}</span>
                      <span className="shrink-0 text-sm font-semibold tabular-nums text-gray-900">{formatPence(r.total)}</span>
                    </span>
                    <span className="mt-0.5 flex items-center justify-between gap-2">
                      <span className="truncate text-sm text-gray-500">{r.client}{r.start ? ` · ${r.start}` : ''}</span>
                      <Pill tone={tone(r.status)}>{JOB_STATUS_LABEL[r.status] ?? r.status}</Pill>
                    </span>
                    {r.next && <span className="mt-1.5 block text-sm text-gray-700">{r.next}</span>}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
