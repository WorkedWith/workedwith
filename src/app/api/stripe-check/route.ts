import { NextResponse } from 'next/server'
import { getStripeClient } from '@/lib/stripe/client'
import { createAdminClient } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'

/** Preview only, temporary: what Stripe knows about webhooks and the latest payments. No card or bank data. */
export async function GET() {
  if (process.env.VERCEL_ENV !== 'preview') return NextResponse.json({ error: 'Preview only' }, { status: 404 })
  const stripe = getStripeClient()
  const { data: acc } = await createAdminClient().from('trade_card_accounts').select('stripe_account_id').limit(1).maybeSingle()
  const account = acc?.stripe_account_id as string | undefined
  const endpoints = await stripe.webhookEndpoints.list({ limit: 10 })
  const out: Record<string, unknown> = {
    keyMode: process.env.STRIPE_SECRET_KEY?.slice(0, 8),
    connectSecretSet: !!process.env.STRIPE_CONNECT_WEBHOOK_SECRET,
    platformSecretSet: !!process.env.STRIPE_WEBHOOK_SECRET,
    endpoints: endpoints.data.map(e => ({ url: e.url, status: e.status, connect: (e as unknown as { connect?: boolean }).connect ?? null, events: e.enabled_events })),
    account,
  }
  if (account) {
    const sessions = await stripe.checkout.sessions.list({ limit: 5 }, { stripeAccount: account })
    out.sessions = sessions.data.map(s => ({ id: s.id.slice(-8), created: new Date(s.created * 1000).toISOString(), status: s.status, payment_status: s.payment_status, amount: s.amount_total, method: s.metadata?.method, stage: !!s.metadata?.stage_id }))
    const events = await stripe.events.list({ limit: 15 }, { stripeAccount: account })
    out.connectedEvents = events.data.map(e => ({ type: e.type, created: new Date(e.created * 1000).toISOString(), pending: e.pending_webhooks }))
    const a = await stripe.accounts.retrieve(account)
    out.accountCaps = a.capabilities
    out.dashboard = a.controller?.stripe_dashboard?.type
  }
  const bal = await stripe.balance.retrieve()
  out.platformBalance = bal.available.map(b => `${b.amount} ${b.currency}`)
  return NextResponse.json(out)
}
