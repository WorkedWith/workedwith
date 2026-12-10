import { NextResponse } from 'next/server'
import type Stripe from 'stripe'
import { getStripeClient } from '@/lib/stripe/client'
import { createAdminClient } from '@/lib/supabase/admin'
import { handleConnectEvent } from '@/lib/cards/connect-webhook'

export const dynamic = 'force-dynamic'

const URL_ = 'https://workedwith.co.uk/api/stripe/webhook'
const EVENTS: Stripe.WebhookEndpointCreateParams.EnabledEvent[] = [
  'account.updated', 'checkout.session.completed', 'checkout.session.async_payment_succeeded',
  'checkout.session.async_payment_failed', 'charge.dispute.created', 'charge.dispute.closed',
]

/**
 * Preview only, one off (test mode): creates the Connect webhook if missing, records the first of the
 * two £300 deposits paid on 10th December and refunds the duplicate. Safe to call twice.
 */
export async function GET() {
  if (process.env.VERCEL_ENV !== 'preview' || !process.env.STRIPE_SECRET_KEY?.startsWith('sk_test_')) return NextResponse.json({ error: 'Preview, test mode only' }, { status: 404 })
  const stripe = getStripeClient()
  const out: Record<string, unknown> = {}
  const existing = (await stripe.webhookEndpoints.list({ limit: 20 })).data.find(e => e.url === URL_ && (e as unknown as { connect?: boolean }).connect)
  if (existing) out.webhook = { id: existing.id, note: 'already existed, secret not shown again' }
  else {
    const created = await stripe.webhookEndpoints.create({ url: URL_, connect: true, enabled_events: EVENTS, description: 'WorkedWith: payments on trades accounts' })
    out.webhook = { id: created.id, secret: created.secret }
  }

  const admin = createAdminClient()
  const { data: acc } = await admin.from('trade_card_accounts').select('stripe_account_id').limit(1).maybeSingle()
  const account = acc?.stripe_account_id as string
  const sessions = (await stripe.checkout.sessions.list({ limit: 10 }, { stripeAccount: account })).data
    .filter(s => s.payment_status === 'paid' && s.metadata?.stage_id)
    .sort((a, b) => a.created - b.created)
  const [first, ...dups] = sessions
  if (first) {
    const events = (await stripe.events.list({ limit: 50, type: 'checkout.session.async_payment_succeeded' }, { stripeAccount: account })).data
    const ev = events.find(e => (e.data.object as Stripe.Checkout.Session).id === first.id)
    if (ev) { await handleConnectEvent(admin, { ...ev, account } as Stripe.Event); out.recorded = first.id.slice(-8) }
  }
  out.refunded = []
  for (const s of dups) {
    if (s.metadata?.stage_id !== first?.metadata?.stage_id) continue
    const pi = typeof s.payment_intent === 'string' ? s.payment_intent : s.payment_intent?.id
    if (!pi) continue
    const { data: rec } = await admin.from('payments').select('id').eq('stripe_payment_intent_id', pi).maybeSingle()
    if (rec) continue
    const r = await stripe.refunds.create({ payment_intent: pi, reason: 'duplicate' }, { stripeAccount: account, idempotencyKey: `dup-refund-${pi}` })
    ;(out.refunded as string[]).push(`${s.id.slice(-8)} ${r.status}`)
  }
  const { data: pays } = await admin.from('payments').select('method, amount_pence, stripe_fee_pence, created_at')
  out.payments = pays
  out.platformBalance = (await stripe.balance.retrieve()).available.map(b => `${b.amount} ${b.currency}`)
  return NextResponse.json(out)
}
