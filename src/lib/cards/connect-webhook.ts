import type Stripe from 'stripe'
import { ukDate } from '@/lib/email/format'
import type { createAdminClient } from '@/lib/supabase/admin'
import { recordJobPayment, recordPayment } from '@/lib/payments/apply'
import { openCase } from '@/lib/moderation/cases'
import { messageTrade } from '@/lib/messages/send'
import { chargebackTradeEmail } from '@/lib/email/templates-v42'
import { smsChargeback } from '@/lib/sms/copy-v42'
import { logJobEvent } from '@/lib/jobs/events'
import { APP_URL } from '@/lib/app-url'
import { coverPayByBankFee, stripeFeeFor } from './stripe-connect'
import { getStripeClient } from '@/lib/stripe/client'
import type { Payment, PaymentStage } from '@/types/v42'

type AdminClient = ReturnType<typeof createAdminClient>

/** Events from trades' own Stripe accounts (PRD 9 cards and chargebacks). */
export async function handleConnectEvent(admin: AdminClient, event: Stripe.Event): Promise<void> {
  const account = event.account as string
  switch (event.type) {
    case 'account.updated': {
      const a = event.data.object as Stripe.Account
      await admin.from('trade_card_accounts').update({ charges_enabled: !!a.charges_enabled, payouts_enabled: !!a.payouts_enabled, updated_at: new Date().toISOString() }).eq('stripe_account_id', a.id)
      break
    }
    case 'checkout.session.completed':
    case 'checkout.session.async_payment_succeeded': {
      const s = event.data.object as Stripe.Checkout.Session
      const stageId = s.metadata?.stage_id
      const towardsJob = s.metadata?.kind === 'job' && !!s.metadata?.job_id
      const pi = typeof s.payment_intent === 'string' ? s.payment_intent : s.payment_intent?.id
      if ((!stageId && !towardsJob) || !pi || s.payment_status !== 'paid' || !s.amount_total) break
      const { data: dup } = await admin.from('payments').select('id').eq('stripe_payment_intent_id', pi).limit(1)
      if (dup && dup.length > 0) break
      const method = s.metadata?.method === 'pay_by_bank' ? 'pay_by_bank' : 'card'
      const fee = await stripeFeeFor(account, pi)
      // Pay by bank is free to the trade: WorkedWith sends the fee back, so it isn't the trade's cost
      const covered = method === 'pay_by_bank' ? await coverPayByBankFee(account, pi, fee) : false
      if (towardsJob) await recordJobPayment(admin, { jobId: s.metadata!.job_id, amountPence: s.amount_total, method, stripePaymentIntentId: pi, stripeFeePence: covered ? 0 : fee })
      else if (stageId) await recordPayment(admin, { stageId, amountPence: s.amount_total, method, stripePaymentIntentId: pi, stripeFeePence: covered ? 0 : fee })
      break
    }
    case 'charge.dispute.created': {
      const d = event.data.object as Stripe.Dispute
      const pi = typeof d.payment_intent === 'string' ? d.payment_intent : d.payment_intent?.id
      if (!pi) break
      await openChargeback(admin, pi, d.id, d.amount, d.reason, d.evidence_details?.due_by ? new Date(d.evidence_details.due_by * 1000).toISOString() : null)
      break
    }
    case 'charge.dispute.closed': {
      const d = event.data.object as Stripe.Dispute
      await closeChargeback(admin, d.id, d.status === 'won' ? 'won' : d.status === 'lost' ? 'lost' : 'warning_closed')
      break
    }
  }
}

export async function openChargeback(admin: AdminClient, paymentIntentId: string, disputeId: string, amount: number, reason: string | null, dueAt: string | null): Promise<void> {
  // A payment towards the whole job can be spread over several stages: the dispute hangs off the first part
  const { data: p } = await admin.from('payments').select('*').eq('stripe_payment_intent_id', paymentIntentId).order('created_at', { ascending: true }).limit(1).maybeSingle()
  const payment = p as Payment | null
  if (!payment) return
  const { data: job } = await admin.from('jobs').select('trade_user_id').eq('id', payment.job_id).maybeSingle()
  if (!job?.trade_user_id) return
  await admin.from('chargebacks').upsert({ payment_id: payment.id, job_id: payment.job_id, trade_id: job.trade_user_id, stripe_dispute_id: disputeId, amount_pence: amount, reason, evidence_due_at: dueAt }, { onConflict: 'stripe_dispute_id' })
  await logJobEvent(admin, payment.job_id, 'chargeback', 'The client disputed a card payment with their bank', null)
  await messageTrade(admin, {
    tradeUserId: job.trade_user_id, type: 'payment', title: 'A card payment has been disputed', body: 'We\'ve put the evidence together. Check it and send it before the deadline.', link: `/jobs/${payment.job_id}`,
    email: chargebackTradeEmail({ amountPence: amount, jobId: payment.job_id, dueOn: dueAt ? ukDate(dueAt) : null, reminder: false }),
    sms: smsChargeback(`${APP_URL}/jobs/${payment.job_id}`),
  })
}

/** A lost chargeback marks the stage unpaid again and counts on the client's record (PRD 9). */
export async function closeChargeback(admin: AdminClient, disputeId: string, outcome: 'won' | 'lost' | 'warning_closed'): Promise<void> {
  const { data: cb } = await admin.from('chargebacks').select('*').eq('stripe_dispute_id', disputeId).maybeSingle()
  if (!cb || cb.closed_at) return
  await admin.from('chargebacks').update({ outcome, closed_at: new Date().toISOString() }).eq('id', cb.id)
  await logJobEvent(admin, cb.job_id, 'chargeback_closed', `Card dispute ${outcome === 'won' ? 'won by the trade' : outcome === 'lost' ? 'lost: the payment was returned to the client' : 'closed'}`, null)
  if (outcome !== 'lost') return
  {
    const { data: j } = await admin.from('jobs').select('title, client_user_id, trade_user_id').eq('id', cb.job_id).maybeSingle()
    await openCase(admin, { kind: 'chargeback', summary: `A card payment on "${(j?.title as string | null) ?? 'a job'}" was disputed with the bank and the client won.`, jobId: cb.job_id, subjectUserId: (j?.client_user_id as string | null) ?? null, otherUserId: (j?.trade_user_id as string | null) ?? null, dedupeKey: `chargeback:${disputeId}` })
  }
  const { data: p } = await admin.from('payments').select('*').eq('id', cb.payment_id).maybeSingle()
  const first = p as Payment | null
  if (!first) return
  // Every part of the same payment goes back (a payment towards the job may cover several stages)
  const { data: parts } = first.stripe_payment_intent_id
    ? await admin.from('payments').select('*').eq('stripe_payment_intent_id', first.stripe_payment_intent_id)
    : { data: [first] }
  for (const payment of (parts ?? [first]) as Payment[]) {
    await admin.from('payments').update({ status: 'failed', client_disputed_at: new Date().toISOString() }).eq('id', payment.id)
    const { data: s } = await admin.from('payment_stages').select('*').eq('id', payment.stage_id).maybeSingle()
    const st = s as PaymentStage | null
    if (st) {
      const paid = Math.max(0, st.amount_paid_pence - payment.amount_pence)
      // A stage paid early that isn't due yet keeps its status; only the amount paid changes
      const notDueYet = ['upcoming', 'awaiting_approval', 'issue_raised'].includes(st.status)
      await admin.from('payment_stages').update(notDueYet
        ? { amount_paid_pence: paid }
        : { amount_paid_pence: paid, status: paid > 0 ? 'part_paid' : st.requested_by_trade_at && !st.approved_at ? 'requested_by_trade' : 'approved', paid_at: null }).eq('id', st.id)
    }
    if (payment.invoice_id) {
      const { data: inv } = await admin.from('invoices').select('amount_paid_pence').eq('id', payment.invoice_id).maybeSingle()
      const paid = Math.max(0, ((inv?.amount_paid_pence as number | undefined) ?? 0) - payment.amount_pence)
      await admin.from('invoices').update({ amount_paid_pence: paid, status: paid > 0 ? 'part_paid' : 'issued', paid_at: null }).eq('id', payment.invoice_id)
    }
  }
  await admin.from('jobs').update({ status: 'completed' }).eq('id', first.job_id).eq('status', 'paid')
}

/** Daily: remind the trade 3 days before the evidence deadline. */
export async function runChargebackReminders(admin: AdminClient): Promise<number> {
  const soon = new Date(Date.now() + 3 * 86_400_000).toISOString()
  const { data } = await admin.from('chargebacks').select('*').is('evidence_submitted_at', null).is('closed_at', null).is('deadline_reminder_sent_at', null).lte('evidence_due_at', soon)
  for (const cb of data ?? []) {
    await admin.from('chargebacks').update({ deadline_reminder_sent_at: new Date().toISOString() }).eq('id', cb.id)
    await messageTrade(admin, { tradeUserId: cb.trade_id, type: 'payment', title: 'Dispute evidence is due in 3 days', body: '', link: `/jobs/${cb.job_id}`, email: chargebackTradeEmail({ amountPence: cb.amount_pence, jobId: cb.job_id, dueOn: cb.evidence_due_at ? ukDate(cb.evidence_due_at) : null, reminder: true }), sms: smsChargeback(`${APP_URL}/jobs/${cb.job_id}`) })
  }
  return (data ?? []).length
}

/**
 * The client is back from paying: check the payment with Stripe straight away, so the page can confirm it
 * without waiting for the webhook. Records it if Stripe says it's paid (one record per payment, enforced
 * by a unique index, so this and the webhook can't both record it).
 */
export async function confirmReturnedPayment(admin: AdminClient, jobId: string, sessionId: string): Promise<'paid' | 'processing' | 'unknown'> {
  if (!/^cs_[A-Za-z0-9_]+$/.test(sessionId)) return 'unknown'
  const { data: job } = await admin.from('jobs').select('trade_user_id').eq('id', jobId).maybeSingle()
  const { data: acc } = job?.trade_user_id ? await admin.from('trade_card_accounts').select('stripe_account_id').eq('trade_id', job.trade_user_id as string).maybeSingle() : { data: null }
  const account = acc?.stripe_account_id as string | undefined
  if (!account || account.startsWith('acct_mock_')) return 'unknown'
  try {
    const session = await getStripeClient().checkout.sessions.retrieve(sessionId, {}, { stripeAccount: account })
    if (session.metadata?.job_id !== jobId) return 'unknown'
    if (session.payment_status === 'paid') {
      await handleConnectEvent(admin, { type: 'checkout.session.completed', account, data: { object: session } } as unknown as Stripe.Event)
      return 'paid'
    }
    return session.status === 'complete' ? 'processing' : 'unknown'
  } catch (err) {
    console.error('Checking a returned payment failed:', err)
    return 'unknown'
  }
}

/**
 * Pay by bank fees WorkedWith still owes trades. Stripe only works out the fee a few seconds after the
 * payment completes, so the first try often finds no fee yet. A pay by bank payment with no fee recorded
 * is one we haven't covered: look the fee up now and send it back. Runs after every connected account
 * event and each morning. Idempotent per payment (the transfer has its own idempotency key).
 */
export async function coverOutstandingPayByBankFees(admin: AdminClient): Promise<number> {
  const since = new Date(Date.now() - 30 * 86400000).toISOString()
  const { data: rows } = await admin.from('payments').select('id, stage_id, stripe_payment_intent_id')
    .eq('method', 'pay_by_bank').is('stripe_fee_pence', null).not('stripe_payment_intent_id', 'is', null).gte('created_at', since).limit(20)
  let covered = 0
  for (const r of rows ?? []) {
    const pi = r.stripe_payment_intent_id as string
    const { data: st } = await admin.from('payment_stages').select('job_id').eq('id', r.stage_id as string).maybeSingle()
    const { data: job } = st ? await admin.from('jobs').select('trade_user_id').eq('id', st.job_id as string).maybeSingle() : { data: null }
    const { data: acc } = job?.trade_user_id ? await admin.from('trade_card_accounts').select('stripe_account_id').eq('trade_id', job.trade_user_id as string).maybeSingle() : { data: null }
    const account = acc?.stripe_account_id as string | undefined
    if (!account) continue
    const fee = await stripeFeeFor(account, pi)
    if (fee === null) continue // still not worked out; try again next time
    if (fee === 0 || await coverPayByBankFee(account, pi, fee)) {
      await admin.from('payments').update({ stripe_fee_pence: 0 }).eq('id', r.id as string)
      covered++
    }
  }
  return covered
}
