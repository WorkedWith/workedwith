import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { formatPence } from '@/lib/money'
import { ukDate } from '@/lib/email/format'
import { Card, Pill } from '@/components/ui'

export const metadata = { title: 'Invoices | WorkedWith', robots: { index: false } }

/** Every invoice from the client's jobs, with PDF downloads for one invoice, one job or a date range. */
export default async function ClientInvoicesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/sign-in/code?next=/my/invoices')
  const admin = createAdminClient()
  const { data: jobs } = await admin.from('jobs').select('id, title, trade_user_id').eq('client_user_id', user.id)
  const jobIds = (jobs ?? []).map(j => j.id as string)
  const { data: rows } = jobIds.length
    ? await admin.from('invoices').select('id, job_id, invoice_number, issued_at, total_pence, amount_paid_pence, status').in('job_id', jobIds).neq('status', 'credited').order('issued_at', { ascending: false })
    : { data: [] }
  const tradeIds = Array.from(new Set((jobs ?? []).map(j => j.trade_user_id as string).filter(Boolean)))
  const { data: tps } = tradeIds.length ? await admin.from('trade_profiles').select('user_id, company_name').in('user_id', tradeIds) : { data: [] }
  const tradeName = new Map((tps ?? []).map(t => [t.user_id as string, (t.company_name as string | null) ?? 'Trade']))
  const jobById = new Map((jobs ?? []).map(j => [j.id as string, j]))
  const invoices = rows ?? []
  const byJob = Array.from(new Set(invoices.map(i => i.job_id as string)))
  const today = new Date().toISOString().slice(0, 10)
  const yearStart = `${today.slice(0, 4)}-01-01`

  return (
    <main className="mx-auto max-w-2xl space-y-4 px-4 pb-28 pt-6 sm:px-6">
      <a href="/my/jobs" className="inline-flex min-h-[44px] items-center text-sm text-gray-500">‹ My jobs</a>
      <h1 className="text-2xl font-bold text-brand-navy">Invoices</h1>
      {invoices.length === 0 ? (
        <Card><p className="text-sm text-gray-600">No invoices yet. They appear here as your trades send them.</p></Card>
      ) : (
        <>
          <Card>
            <h2 className="text-base font-bold text-brand-navy">Download as PDF</h2>
            <p className="mt-1 text-sm text-gray-600">All the invoices between two dates in one PDF, for your records or your accountant.</p>
            <form method="GET" action="/api/exports/invoices-pdf" className="mt-3 space-y-3">
              <input type="hidden" name="as" value="client" />
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-sm text-gray-700">From<input type="date" name="from" defaultValue={yearStart} max={today} className="mt-1 h-12 w-full rounded-lg border border-gray-200 px-3 text-base" /></label>
                <label className="block text-sm text-gray-700">To<input type="date" name="to" defaultValue={today} max={today} className="mt-1 h-12 w-full rounded-lg border border-gray-200 px-3 text-base" /></label>
              </div>
              <button type="submit" className="h-12 w-full rounded-lg bg-brand-amber px-4 text-sm font-bold text-brand-navy">Download PDF</button>
            </form>
          </Card>
          {byJob.map(jobId => {
            const job = jobById.get(jobId)
            const list = invoices.filter(i => i.job_id === jobId)
            return (
              <Card key={jobId}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs text-gray-500">{tradeName.get(job?.trade_user_id as string) ?? 'Trade'}</p>
                    <h2 className="font-semibold text-brand-navy">{(job?.title as string | null) ?? 'Job'}</h2>
                  </div>
                  <a href={`/api/exports/invoices-pdf?job=${jobId}`} className="inline-flex min-h-[40px] items-center text-sm font-semibold text-brand-navy underline">Download all (PDF)</a>
                </div>
                <ul className="mt-2 divide-y divide-gray-100">
                  {list.map(i => {
                    const paid = i.status === 'paid'
                    return (
                      <li key={i.id as string} className="flex items-center justify-between gap-3 py-3">
                        <a href={`/my/invoices/${i.id}`} className="min-w-0">
                          <p className="text-sm font-medium text-gray-900">{i.invoice_number as string}</p>
                          <p className="text-xs text-gray-500">{ukDate(i.issued_at as string, { year: true })}</p>
                        </a>
                        <div className="flex shrink-0 items-center gap-3">
                          <span className="text-sm tabular-nums">{formatPence(i.total_pence as number)}</span>
                          <Pill tone={paid ? 'green' : 'amber'}>{paid ? 'Paid' : (i.amount_paid_pence as number) > 0 ? 'Part paid' : 'To pay'}</Pill>
                          <a href={`/api/invoices/${i.id}/pdf`} className="text-sm text-brand-navy underline" aria-label={`Download ${i.invoice_number} as PDF`}>PDF</a>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </Card>
            )
          })}
        </>
      )}
    </main>
  )
}
