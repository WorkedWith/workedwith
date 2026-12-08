import { NextResponse } from 'next/server'
import { getStripeClient } from '@/lib/stripe/client'
import { boostPriceId, planPriceId } from '@/lib/stripe/prices'

export const dynamic = 'force-dynamic'

/** Yes/no check that the Stripe settings line up. Never returns a key or secret. */
export async function GET() {
  const key = process.env.STRIPE_SECRET_KEY ?? ''
  const out: Record<string, string | boolean | null> = {
    secretKeyMode: key.startsWith('sk_test_') ? 'test' : key.startsWith('sk_live_') ? 'live' : key.startsWith('rk_') ? 'restricted' : key ? 'unrecognised' : 'missing',
    publishableKeyMode: (process.env.STRIPE_PUBLISHABLE_KEY ?? '').startsWith('pk_test_') ? 'test' : (process.env.STRIPE_PUBLISHABLE_KEY ?? '').startsWith('pk_live_') ? 'live' : 'missing or unrecognised',
    webhookSecretSet: !!process.env.STRIPE_WEBHOOK_SECRET,
    connectWebhookSecretSet: !!process.env.STRIPE_CONNECT_WEBHOOK_SECRET,
    cardsMode: process.env.CARDS_MODE === 'live' ? 'live' : 'mock',
    keyWorks: false, planPriceFound: false, boostPriceFound: false, planPriceAmount: null, sameAccount: null,
  }
  try {
    const stripe = getStripeClient()
    const acct = await stripe.accounts.retrieveCurrent()
    out.keyWorks = true
    out.sameAccount = acct.id === 'acct_1TjOb9R0VNnHZ8JQ'
    const plan = planPriceId()
    if (plan) {
      const p = await stripe.prices.retrieve(plan).catch(() => null)
      out.planPriceFound = !!p
      out.planPriceAmount = p?.unit_amount != null ? `£${(p.unit_amount / 100).toFixed(2)} ${p.recurring?.interval ?? ''}` : null
    }
    const boost = boostPriceId()
    if (boost) out.boostPriceFound = !!(await stripe.prices.retrieve(boost).catch(() => null))
  } catch {
    out.keyWorks = false
  }
  return NextResponse.json(out)
}
