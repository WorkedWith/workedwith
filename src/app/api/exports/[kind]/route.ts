import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { creditNotesCsv, invoicesCsv, paymentsCsv } from '@/lib/exports/build'
import { loadInvoiceDoc } from '@/lib/invoices/document'
import { renderInvoicePdf, renderInvoiceStatementPdf } from '@/lib/pdf/invoice-pdf'
import { PdfWriter } from '@/lib/pdf/writer'

export const dynamic = 'force-dynamic'

const DATE = /^\d{4}-\d{2}-\d{2}$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** One PDF of invoices the user can see: for a job (either side), or all of a client's jobs in a date range. */
async function invoicesPdfFor(admin: ReturnType<typeof createAdminClient>, userId: string, p: { jobId: string | null; from: string | null; to: string | null }): Promise<NextResponse> {
  let jobIds: string[]
  let title = 'invoices'
  if (p.jobId) {
    const { data: job } = await admin.from('jobs').select('id, title, trade_user_id, client_user_id').eq('id', p.jobId).maybeSingle()
    if (!job || (job.trade_user_id !== userId && job.client_user_id !== userId)) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    jobIds = [job.id as string]
    title = `invoices-${String(job.title ?? 'job').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40)}`
  } else {
    const { data: jobs } = await admin.from('jobs').select('id').eq('client_user_id', userId)
    jobIds = (jobs ?? []).map(j => j.id as string)
  }
  let q = admin.from('invoices').select('id').in('job_id', jobIds.length ? jobIds : ['00000000-0000-0000-0000-000000000000']).neq('status', 'credited')
  if (p.from) q = q.gte('issued_at', p.from)
  if (p.to) q = q.lte('issued_at', `${p.to}T23:59:59.999Z`)
  const { data } = await q.order('issued_at').limit(200)
  const docs = (await Promise.all((data ?? []).map(row => loadInvoiceDoc(admin, row.id as string)))).filter((d): d is NonNullable<typeof d> => !!d)
  let bytes: Uint8Array
  if (docs.length === 0) {
    const empty = await PdfWriter.create()
    empty.text('No invoices for this choice yet.')
    bytes = await empty.bytes()
  } else {
    // A job: one statement page listing every invoice. A date range (for records or an accountant):
    // the statement first, then each full invoice
    const statement = await (await renderInvoiceStatementPdf(docs, p.jobId ? 'Job statement' : `${p.from ?? ''} to ${p.to ?? ''}`)).bytes()
    const each = p.jobId ? [] : await Promise.all(docs.map(async d => (await renderInvoicePdf(d)).bytes()))
    bytes = each.length ? await PdfWriter.merge([statement, ...each]) : statement
  }
  const name = p.from && p.to ? `workedwith-invoices-${p.from}-to-${p.to}` : `workedwith-${title}`
  return new NextResponse(Buffer.from(bytes), { headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${name}.pdf"` } })
}

export async function GET(req: NextRequest, { params }: { params: { kind: string } }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Sign in' }, { status: 401 })
  const from = req.nextUrl.searchParams.get('from') ?? ''
  const to = req.nextUrl.searchParams.get('to') ?? ''
  const jobId = req.nextUrl.searchParams.get('job') ?? ''
  const admin = createAdminClient()
  // Invoices as PDFs for one job (trade or client on that job), or a client's invoices in a date range
  if (params.kind === 'invoices-pdf' && (UUID.test(jobId) || req.nextUrl.searchParams.get('as') === 'client')) {
    return invoicesPdfFor(admin, user.id, { jobId: UUID.test(jobId) ? jobId : null, from: DATE.test(from) ? from : null, to: DATE.test(to) ? to : null })
  }
  if (!DATE.test(from) || !DATE.test(to)) return NextResponse.json({ error: 'Pick a date range' }, { status: 400 })
  const r = { from, to }
  const name = `workedwith-${params.kind}-${from}-to-${to}`
  const csv = (body: string) => new NextResponse(body, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${name}.csv"` } })

  switch (params.kind) {
    case 'invoices': return csv(await invoicesCsv(admin, user.id, r))
    case 'payments': return csv(await paymentsCsv(admin, user.id, r))
    case 'credit-notes': return csv(await creditNotesCsv(admin, user.id, r))
    case 'invoices-pdf': {
      const { data } = await admin.from('invoices').select('id').eq('trade_id', user.id).gte('issued_at', from).lte('issued_at', `${to}T23:59:59.999Z`).order('sequence').limit(500)
      const parts: Uint8Array[] = []
      for (const row of data ?? []) {
        const doc = await loadInvoiceDoc(admin, row.id as string)
        if (doc) parts.push(await (await renderInvoicePdf(doc)).bytes())
      }
      if (parts.length === 0) {
        const empty = await PdfWriter.create()
        empty.text('No invoices in this period.')
        parts.push(await empty.bytes())
      }
      const bytes = await PdfWriter.merge(parts)
      return new NextResponse(Buffer.from(bytes), { headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${name}.pdf"` } })
    }
    default:
      return NextResponse.json({ error: 'Unknown export' }, { status: 404 })
  }
}
