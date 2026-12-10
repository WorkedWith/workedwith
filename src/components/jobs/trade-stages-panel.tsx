import type { createAdminClient } from '@/lib/supabase/admin'
import { loadStageDetails } from '@/lib/stages/details'
import { stageLabel, METHOD_LABEL, isPaidElsewhere } from '@/lib/payments/labels'
import { canRequestPaymentAnyway } from '@/lib/jobs/cancel'
import { sendApprovalReminder, undoStagesDone } from '@/actions/stages'
import { formatPence, penceToInput } from '@/lib/money'
import { Card, Pill } from '@/components/ui'
import { ActionButton } from './action-button'
import { PhotoStrip } from './photo-strip'
import { IssueThread } from './issue-thread'
import { MarkDoneForm, MarkJobCompleteForm, MarkPaidForm, RequestAnywayForm } from './stage-forms'
import { RefundButton } from './refund-button'
import { CardRefundButton } from './card-refund-button'
import type { JobBundle } from '@/lib/jobs/load'

type AdminClient = ReturnType<typeof createAdminClient>
const DUE = ['approved', 'requested_by_trade', 'part_paid', 'overdue']
const days = (iso: string | null) => (iso ? Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000) : 0)

/** "£250", "£250 · £100 paid, £150 left", "£363 · paid early by the client" */
function amountLine(s: { amount_pence: number; amount_paid_pence: number; status: string }): string {
  const total = formatPence(s.amount_pence)
  const paid = s.amount_paid_pence
  if (paid <= 0 || s.status === 'paid') return total
  const early = !DUE.includes(s.status)
  if (paid >= s.amount_pence) return `${total} · ${early ? 'paid early by the client' : 'paid'}`
  return `${total} · ${formatPence(paid)} ${early ? 'paid early by the client' : 'paid'}, ${formatPence(s.amount_pence - paid)} left`
}

/** Stages with status, mark done (photos optional), issues, request payment anyway and payments (PRD 18). */
export async function TradeStagesPanel({ admin, bundle, userId }: { admin: AdminClient; bundle: JobBundle; userId: string }) {
  const { stages, job } = bundle
  if (stages.length === 0) return null
  const d = await loadStageDetails(admin, job.id, stages.map(s => s.id))
  // Stages still to do. With only one left, finishing it finishes the job, so one button says that.
  const toDo = stages.filter(s => !s.is_deposit && (s.status === 'upcoming' || s.status === 'issue_raised'))
  const canFinish = job.status === 'in_progress' && toDo.length > 0
  const awaiting = stages.filter(s => s.status === 'awaiting_approval')
  const left = stages.filter(s => s.status !== 'cancelled').reduce((t, s) => t + Math.max(0, s.amount_pence - s.amount_paid_pence), 0)
  return (
    <Card>
      <h2 className="text-lg font-bold text-brand-navy">Stages and payments</h2>
      {canFinish && toDo.length > 1 && (
        <div className="mt-3 rounded-xl bg-amber-50 p-4">
          <p className="text-sm font-semibold text-brand-navy">Finished the whole job?</p>
          <p className="mt-1 text-sm text-gray-700">Sends all {toDo.length} remaining stages to the client to approve in one go.</p>
          <div className="mt-3"><MarkJobCompleteForm jobId={job.id} remaining={formatPence(left)} /></div>
        </div>
      )}
      {awaiting.length > 1 && job.status === 'in_progress' && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-gray-50 p-3 text-sm">
          <span className="text-gray-700">{awaiting.length} stages are with the client to approve.</span>
          <ActionButton variant="ghost" confirm="Take these stages back? The client is told the job isn’t finished yet." action={undoStagesDone.bind(null, job.id, null)}>Undo, not finished yet</ActionButton>
        </div>
      )}
      <ol className="mt-3 space-y-4">
        {stages.map(s => {
          const issues = d.issues.get(s.id) ?? []
          const openIssue = issues.find(i => i.status === 'open')
          const invoice = d.invoices.get(s.id)
          const payments = d.payments.get(s.id) ?? []
          const evidence = d.evidence.get(s.id) ?? []
          const balance = s.amount_pence - s.amount_paid_pence
          const requestable = canRequestPaymentAnyway(s, openIssue?.created_at ?? null)
          return (
            <li key={s.id} className="rounded-xl border border-gray-200 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-gray-900">{s.name}</p>
                  <p className="text-sm text-gray-600">{amountLine(s)}{invoice ? ` · ${invoice.invoice_number}` : ''}</p>
                </div>
                <Pill tone={s.status === 'paid' ? 'green' : s.status === 'issue_raised' || s.status === 'overdue' ? 'red' : DUE.includes(s.status) ? 'amber' : 'grey'}>{stageLabel(s)}</Pill>
              </div>
              {s.status === 'awaiting_approval' && <p className="mt-1 text-sm text-gray-600">{days(s.marked_done_at) === 0 ? 'Sent to the client today to approve.' : `You’ve been waiting ${days(s.marked_done_at)} ${days(s.marked_done_at) === 1 ? 'day' : 'days'} for the client to approve this.`} We remind them on day 5, 10 and 14.</p>}
              {s.client_says_paid_at && DUE.includes(s.status) && <p className="mt-1 text-sm text-blue-800">The client says they have paid. Chasing is paused for up to 3 working days.</p>}
              {s.request_note && <p className="mt-1 text-sm text-gray-600">Your request note: {s.request_note}</p>}
              {evidence.map(e => (
                <div key={e.id} className="mt-2">
                  {e.note && <p className="text-sm text-gray-700">{e.note}</p>}
                  <PhotoStrip paths={e.photo_paths} urls={d.photoUrl} />
                </div>
              ))}
              <IssueThread issues={issues} urls={d.photoUrl} viewerId={userId} canReply />
              {payments.length > 0 && (
                <ul className="mt-3 space-y-1 text-sm">
                  {payments.map(p => (
                    <li key={p.id} className="flex flex-wrap items-center justify-between gap-2">
                      <span>{formatPence(p.amount_pence)} by {METHOD_LABEL[p.method]} on {new Date(p.paid_at).toLocaleDateString('en-GB')}
                        {isPaidElsewhere(p.method) && (p.client_confirmed_at ? ', confirmed by the client' : p.client_disputed_at ? ', the client says they did not pay this way' : ', waiting for the client to confirm')}
                        {p.refunded_pence > 0 && `, ${formatPence(p.refunded_pence)} refunded${p.refund_client_confirmed_at ? ' (client confirmed)' : ''}`}
                      </span>
                      {p.status !== 'failed' && p.refunded_pence < p.amount_pence && (p.method === 'card' || p.method === 'pay_by_bank'
                        ? <CardRefundButton paymentId={p.id} max={penceToInput(p.amount_pence - p.refunded_pence)} byBank={p.method === 'pay_by_bank'} />
                        : <RefundButton paymentId={p.id} max={penceToInput(p.amount_pence - p.refunded_pence)} />)}
                    </li>
                  ))}
                </ul>
              )}
              {job.status !== 'cancelled' && (
                <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                  {s.status === 'upcoming' && !s.is_deposit && job.status === 'in_progress' && <MarkDoneForm stageId={s.id} last={toDo.length === 1} />}
                  {s.status === 'awaiting_approval' && awaiting.length === 1 && job.status === 'in_progress' && <ActionButton variant="ghost" confirm="Take this stage back? The client is told it isn’t finished yet." action={undoStagesDone.bind(null, job.id, s.id)}>Undo, not finished yet</ActionButton>}
                  {s.status === 'issue_raised' && <MarkDoneForm stageId={s.id} resubmit />}
                  {s.status === 'awaiting_approval' && <ActionButton variant="ghost" action={sendApprovalReminder.bind(null, s.id)} done="Reminder sent.">Send a reminder</ActionButton>}
                  {requestable && <RequestAnywayForm stageId={s.id} />}
                </div>
              )}
              {DUE.includes(s.status) && balance > 0 && <div className="mt-3"><MarkPaidForm stageId={s.id} balance={penceToInput(balance)} /></div>}
            </li>
          )
        })}
      </ol>
      {d.invoices.size > 0 && (
        <a href={`/api/exports/invoices-pdf?job=${job.id}`} className="mt-4 inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-brand-navy underline">⬇ Download a statement of this job’s invoices (PDF)</a>
      )}
    </Card>
  )
}
