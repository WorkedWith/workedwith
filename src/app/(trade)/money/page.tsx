import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { formatPence } from '@/lib/money'
import { PageShell, PageTitle } from '@/components/ui'
import type { PaymentStage } from '@/types/v42'

export const metadata = { title: 'Money | WorkedWith' }

type View = 'owed' | 'overdue' | 'awaiting' | 'paid'
const VIEWS: { key: View; label: string; empty: string }[] = [
  { key: 'owed', label: 'Owed to you', empty: 'Nothing is owed to you right now.' },
  { key: 'overdue', label: 'Overdue', empty: 'Nothing is overdue.' },
  { key: 'awaiting', label: 'Awaiting client approval', empty: 'Nothing is waiting on a client.' },
  { key: 'paid', label: 'Paid this month', empty: 'No payments yet this month.' },
]
const DUE = ['approved', 'requested_by_trade', 'part_paid', 'overdue']
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

type Row = { key: string; title: string; sub: string; amount: number; note: string; href: string; tone?: string }

/** The list behind each figure on the trade's home: what is owed, overdue, waiting on a client, or paid. */
export default async function MoneyPage({ searchParams }: { searchParams: { view?: string } }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/sign-in')
  const view: View = VIEWS.some(v => v.key === searchParams.view) ? (searchParams.view as View) : 'owed'
  const admin = createAdminClient()

  const { data: jobs } = await admin.from('jobs').select('id, title').eq('flow', 'quote').eq('trade_user_id', user.id)
  const jobIds = (jobs ?? []).map(j => j.id as string)
  const title = new Map((jobs ?? []).map(j => [j.id as string, (j.title as string | null) ?? 'Job']))
  const { data: qs } = jobIds.length ? await admin.from('quotes').select('id, job_id, client_name, total_pence, status, sent_at').in('job_id', jobIds) : { data: [] }
  const client = new Map((qs ?? []).map(q => [q.job_id as string, (q.client_name as string | null) ?? 'Client']))
  const now = new Date()
  let rows: Row[] = []

  if (view === 'paid') {
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString()
    const { data: pays } = jobIds.length ? await admin.from('payments').select('id, job_id, amount_pence, refunded_pence, status, paid_at').in('job_id', jobIds).gte('paid_at', monthStart).neq('status', 'failed').order('paid_at', { ascending: false }) : { data: [] }
    rows = (pays ?? []).map(p => ({
      key: p.id as string, title: title.get(p.job_id as string) ?? 'Job', sub: client.get(p.job_id as string) ?? '',
      amount: (p.amount_pence as number) - ((p.refunded_pence as number) ?? 0), note: `Paid ${fmtDate(p.paid_at as string)}`, href: `/jobs/${p.job_id}`, tone: 'text-green-700',
    }))
  } else {
    const { data: st } = jobIds.length ? await admin.from('payment_stages').select('*').in('job_id', jobIds).order('due_at', { ascending: true }) : { data: [] }
    const stages = (st ?? []) as PaymentStage[]
    const pick = view === 'awaiting'
      ? stages.filter(s => s.status === 'awaiting_approval')
      : stages.filter(s => DUE.includes(s.status) && s.amount_pence > s.amount_paid_pence && (view === 'owed' || (s.due_at && new Date(s.due_at) < now)))
    rows = pick.map(s => ({
      key: s.id, title: `${title.get(s.job_id) ?? 'Job'}: ${s.name}`, sub: client.get(s.job_id) ?? '',
      amount: view === 'awaiting' ? s.amount_pence : s.amount_pence - s.amount_paid_pence,
      note: view === 'awaiting' ? 'Waiting for the client to approve' : s.due_at ? `${new Date(s.due_at) < now ? 'Was due' : 'Due'} ${fmtDate(s.due_at)}` : 'Due',
      href: `/jobs/${s.job_id}`, tone: view === 'overdue' || (s.due_at && new Date(s.due_at) < now) ? 'text-red-700' : undefined,
    }))
    if (view === 'awaiting') {
      // Quotes the client hasn't answered yet
      const open = (qs ?? []).filter(q => ['sent', 'viewed', 'changes_requested'].includes(q.status as string))
      rows = [...open.map(q => ({
        key: q.id as string, title: `${title.get(q.job_id as string) ?? 'Job'}: quote`, sub: client.get(q.job_id as string) ?? '',
        amount: q.total_pence as number, note: q.status === 'changes_requested' ? 'Client asked for changes' : q.status === 'viewed' ? 'Client has opened it' : `Sent ${q.sent_at ? fmtDate(q.sent_at as string) : ''}`,
        href: `/jobs/${q.job_id}`,
      })), ...rows]
    }
  }
  const total = rows.reduce((t, r) => t + r.amount, 0)
  const current = VIEWS.find(v => v.key === view)!

  return (
    <PageShell>
      <PageTitle title={current.label} sub={`${formatPence(total)} in total`} back={{ href: '/dashboard', label: 'Home' }} />
      <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1.5" aria-label="Money">
        {VIEWS.map(v => (
          <a key={v.key} href={`/money?view=${v.key}`} aria-current={v.key === view ? 'page' : undefined}
            className={`flex min-h-[40px] shrink-0 items-center rounded-full px-4 text-sm font-semibold ${v.key === view ? 'bg-brand-navy text-white' : 'bg-white text-gray-700 ring-1 ring-gray-200'}`}>
            {v.label}
          </a>
        ))}
      </nav>
      {rows.length === 0 ? (
        <p className="rounded-2xl bg-white p-6 text-center text-sm text-gray-500 ring-1 ring-gray-200">{current.empty}</p>
      ) : (
        <ul className="divide-y divide-gray-100 overflow-hidden rounded-2xl bg-white ring-1 ring-gray-200">
          {rows.map(r => (
            <li key={r.key}>
              <a href={r.href} className="flex min-h-[64px] items-center justify-between gap-3 px-4 py-3">
                <span className="min-w-0">
                  <span className="block truncate font-semibold text-brand-navy">{r.title}</span>
                  <span className="block truncate text-sm text-gray-500">{[r.sub, r.note].filter(Boolean).join(' · ')}</span>
                </span>
                <span className={`shrink-0 font-bold tabular-nums ${r.tone ?? 'text-brand-navy'}`}>{formatPence(r.amount)}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </PageShell>
  )
}
