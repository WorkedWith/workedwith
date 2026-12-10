import { getStripeClient } from '@/lib/stripe/client'
import { APP_URL } from '@/lib/app-url'
import { cardsMode } from './mode'

/** The Stripe API version that allows Express accounts with Stripe pricing and Stripe owned losses. */
const EXPRESS_API_VERSION = '2026-11-18.endive'

export type TradeForStripe = {
  email: string
  businessName: string
  fullName: string | null
  phone: string | null
  postcode: string | null
  profileUrl: string | null
  tradeTypes: string[]
}

/** Stripe's merchant category for the trade's main trade (special trade contractors by default). */
function mccFor(tradeTypes: string[]): string {
  const t = tradeTypes.join(' ').toLowerCase()
  if (/electric/.test(t)) return '1731'
  if (/plumb|heating|gas|boiler|bathroom|air con|hvac/.test(t)) return '1711'
  if (/roof|sheet metal/.test(t)) return '1761'
  if (/carpent|joiner|kitchen fitter/.test(t)) return '1750'
  if (/brick|plaster|stone|tiling|tiler|mason|concrete/.test(t)) return '1740'
  if (/builder|general|construction|loft|extension/.test(t)) return '1520'
  return '1799'
}

/**
 * A Stripe Express account for the trade (PRD 4, 9): a short, WorkedWith branded set up with no separate
 * Stripe login. Stripe handles pricing (the trade's account pays Stripe's fees; WorkedWith sends the pay
 * by bank fee back) and Stripe owns losses from negative balances. Everything WorkedWith already knows is
 * filled in, so the trade mostly confirms, then adds ID and bank details.
 */
export async function createConnectedAccount(t: TradeForStripe): Promise<string> {
  if (cardsMode() === 'mock') return `acct_mock_${Math.random().toString(36).slice(2, 10)}`
  const [first, ...rest] = (t.fullName ?? '').trim().split(/\s+/)
  const account = await getStripeClient().accounts.create({
    country: 'GB',
    email: t.email,
    business_type: 'individual',
    business_profile: {
      name: t.businessName,
      mcc: mccFor(t.tradeTypes),
      product_description: `${t.tradeTypes.length ? t.tradeTypes.join(', ') : 'Trade'} work for homeowners and businesses, quoted and invoiced through WorkedWith.`,
      ...(t.profileUrl ? { url: t.profileUrl } : {}),
    },
    individual: {
      email: t.email,
      ...(first ? { first_name: first } : {}),
      ...(rest.length ? { last_name: rest.join(' ') } : {}),
      ...(t.phone ? { phone: t.phone } : {}),
      ...(t.postcode ? { address: { postal_code: t.postcode, country: 'GB' } } : {}),
    },
    capabilities: { card_payments: { requested: true }, pay_by_bank_payments: { requested: true }, transfers: { requested: true } },
    controller: {
      fees: { payer: 'account' },
      losses: { payments: 'stripe' },
      requirement_collection: 'stripe',
      stripe_dashboard: { type: 'express' },
    },
  }, { apiVersion: EXPRESS_API_VERSION })
  return account.id
}

/** True for accounts made with the old full Stripe dashboard set up (before Express). */
export async function isOldStyleAccount(accountId: string): Promise<boolean> {
  if (cardsMode() === 'mock' || accountId.startsWith('acct_mock_')) return false
  const a = await getStripeClient().accounts.retrieve(accountId)
  return a.controller?.stripe_dashboard?.type === 'full' && !a.charges_enabled
}

export async function onboardingLink(accountId: string, resumeQuoteId?: string | null): Promise<string> {
  const resume = resumeQuoteId ? `resume=${encodeURIComponent(resumeQuoteId)}` : ''
  if (cardsMode() === 'mock') return `${APP_URL}/api/cards/return?mock=1&account=${encodeURIComponent(accountId)}${resume ? `&${resume}` : ''}`
  const link = await getStripeClient().accountLinks.create({
    account: accountId,
    type: 'account_onboarding',
    // Only what Stripe needs today: more is asked for later, if the trade's volume ever needs it
    collection_options: { fields: 'currently_due', future_requirements: 'omit' },
    refresh_url: `${APP_URL}/profile/getting-paid?cards=refresh${resume ? `&${resume}` : ''}`,
    return_url: `${APP_URL}/api/cards/return${resume ? `?${resume}` : ''}`,
  })
  return link.url
}

/** A one time link into the trade's Express dashboard (payouts, balance, statements). */
export async function dashboardLink(accountId: string): Promise<string | null> {
  if (cardsMode() === 'mock') return null
  try {
    return (await getStripeClient().accounts.createLoginLink(accountId)).url
  } catch {
    return null
  }
}

export async function accountStatus(accountId: string): Promise<{ charges: boolean; payouts: boolean }> {
  if (cardsMode() === 'mock') return { charges: true, payouts: true }
  const a = await getStripeClient().accounts.retrieve(accountId)
  return { charges: !!a.charges_enabled, payouts: !!a.payouts_enabled }
}

/**
 * A Checkout Session on the trade's own Stripe account (a direct charge). No application fee, no saved
 * cards, no surcharge: the price is the same whichever way the client pays (PRD 9).
 */
export type OnlineMethod = 'pay_by_bank' | 'card'

export async function cardCheckout(p: { accountId: string; amountPence: number; description: string; stageId: string; invoiceId: string; jobId: string; email: string | null; method?: OnlineMethod; towardsJob?: boolean }): Promise<string> {
  const method: OnlineMethod = p.method ?? 'card'
  const kind = p.towardsJob ? 'job' : 'stage'
  if (cardsMode() === 'mock') {
    return `${APP_URL}/my/pay/mock?stage=${encodeURIComponent(p.stageId)}&amount=${p.amountPence}&method=${method}`
  }
  const stripe = getStripeClient()
  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    // Pay by bank: the client approves in their banking app. Card includes Apple Pay and Google Pay.
    payment_method_types: [method],
    customer_email: p.email ?? undefined,
    line_items: [{ quantity: 1, price_data: { currency: 'gbp', unit_amount: p.amountPence, product_data: { name: p.description } } }],
    payment_intent_data: { metadata: { stage_id: p.stageId, invoice_id: p.invoiceId, job_id: p.jobId, method, kind }, setup_future_usage: undefined },
    metadata: { stage_id: p.stageId, invoice_id: p.invoiceId, job_id: p.jobId, method, kind },
    success_url: `${APP_URL}/my/jobs/${p.jobId}?card=paid&session={CHECKOUT_SESSION_ID}`,
    cancel_url: `${APP_URL}/my/jobs/${p.jobId}?card=cancelled`,
  }, { stripeAccount: p.accountId })
  return session.url ?? `${APP_URL}/my/jobs/${p.jobId}`
}

export async function refundCard(accountId: string, paymentIntentId: string, amountPence: number): Promise<void> {
  if (cardsMode() === 'mock') return
  await getStripeClient().refunds.create({ payment_intent: paymentIntentId, amount: amountPence }, { stripeAccount: accountId })
}

/** Stripe's fee on a card payment, from the balance transaction, so it shows in exports and syncs. */
export async function stripeFeeFor(accountId: string, paymentIntentId: string): Promise<number | null> {
  if (cardsMode() === 'mock') return null
  try {
    const pi = await getStripeClient().paymentIntents.retrieve(paymentIntentId, { expand: ['latest_charge.balance_transaction'] }, { stripeAccount: accountId })
    const charge = pi.latest_charge
    if (charge && typeof charge !== 'string' && charge.balance_transaction && typeof charge.balance_transaction !== 'string') return charge.balance_transaction.fee
  } catch (err) {
    console.error('Stripe fee lookup failed (non-fatal):', err)
  }
  return null
}

/**
 * WorkedWith pays the pay by bank fee, not the trade: the charge is made on the trade's own Stripe
 * account (so Stripe takes its fee there), then WorkedWith sends the same amount back to that account
 * from the platform balance. Idempotent per payment. Returns true when the fee was covered.
 */
export async function coverPayByBankFee(accountId: string, paymentIntentId: string, feePence: number | null): Promise<boolean> {
  if (cardsMode() === 'mock' || !feePence || feePence <= 0) return false
  try {
    await getStripeClient().transfers.create({
      amount: feePence,
      currency: 'gbp',
      destination: accountId,
      description: 'WorkedWith covers the pay by bank fee',
      metadata: { payment_intent: paymentIntentId, reason: 'pay_by_bank_fee' },
    }, { idempotencyKey: `pbb-fee-${paymentIntentId}` })
    return true
  } catch (err) {
    // Most likely the platform balance is too low. The payment itself is fine; the trade paid the fee.
    console.error(`Covering the pay by bank fee failed for ${paymentIntentId} (${feePence}p):`, err)
    return false
  }
}

export async function submitDisputeEvidence(accountId: string, disputeId: string, evidence: { summary: string; customerName: string; email: string | null; serviceDate: string | null }): Promise<void> {
  if (cardsMode() === 'mock') return
  // TODO(test mode): also upload the job report PDF with stripe.files.create (purpose dispute_evidence) and attach it as uncategorized_file
  await getStripeClient().disputes.update(disputeId, {
    evidence: { customer_name: evidence.customerName, customer_email_address: evidence.email ?? undefined, service_date: evidence.serviceDate ?? undefined, uncategorized_text: evidence.summary.slice(0, 20000) },
    submit: true,
  }, { stripeAccount: accountId })
}
