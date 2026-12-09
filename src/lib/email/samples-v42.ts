import { APP_URL } from '@/lib/app-url'
import * as v from '@/lib/email/templates-v42'
import * as s from '@/lib/sms/copy-v42'
import type { EmailSample, SmsSample } from './samples'

// Quote to paid emails and texts for /admin/email-preview, with every variant.
const biz = 'Brown Leigh Construction'
const client = 'Sam Miller'
const title = 'Bathroom refit'
const link = `${APP_URL}/open/sample`
const payee = { accountName: 'Brown Leigh Construction Ltd', sortCode: '401276', accountNumber: '41234567' }
const inv = { business: biz, invoiceNumber: 'BLC0012', balancePence: 185000, dueOn: '12th January', link, payee, requestedByTrade: false }

const G = { quotes: 'Quotes', job: 'Job progress', money: 'Money', chase: 'Chasing', reviews: 'Reviews (paid jobs)', req: 'Quote requests' }

export const EMAIL_SAMPLES_V42: EmailSample[] = [
  { id: 'Q1', group: G.quotes, label: 'Quote sent', to: 'Client', content: v.quoteSentEmail({ business: biz, title, totalPence: 640000, link, updated: false, validUntil: '24th December' }) },
  { id: 'Q2', group: G.quotes, label: 'Quote updated (new version)', to: 'Client', content: v.quoteSentEmail({ business: biz, title, totalPence: 610000, link, updated: true, validUntil: '24th December' }) },
  { id: 'Q2b', group: G.quotes, label: 'Work already done: confirm and pay', to: 'Client', content: v.quoteSentEmail({ business: biz, title: 'Replace kitchen tap', totalPence: 18000, link, updated: false, validUntil: '24th December', workDone: true }) },
  { id: 'Q3', group: G.quotes, label: 'Follow up: opened, no answer', to: 'Client', content: v.quoteNudgeEmail({ business: biz, title, link, kind: 'viewed', expiresOn: '24th December' }) },
  { id: 'Q4', group: G.quotes, label: 'Follow up: never opened', to: 'Client', content: v.quoteNudgeEmail({ business: biz, title, link, kind: 'unopened', expiresOn: '24th December' }) },
  { id: 'Q5', group: G.quotes, label: 'Follow up: about to end', to: 'Client', content: v.quoteNudgeEmail({ business: biz, title, link, kind: 'expiring', expiresOn: '24th December' }) },
  { id: 'Q6', group: G.quotes, label: 'Deposit due (on accepting)', to: 'Client', content: v.depositDueEmail({ business: biz, title, depositPence: 80000, link, day: 0, expiresOn: '1st December' }) },
  { id: 'Q7', group: G.quotes, label: 'Deposit reminder (days 1, 3 and 6)', to: 'Client', content: v.depositDueEmail({ business: biz, title, depositPence: 80000, link, day: 3, expiresOn: '1st December' }) },
  { id: 'Q8', group: G.quotes, label: 'Quote ended: deposit not paid', to: 'Client', content: v.quoteExpiredClientEmail({ business: biz, title, reason: 'deposit' }) },
  { id: 'Q8b', group: G.quotes, label: 'Quote ended: past its date', to: 'Client', content: v.quoteExpiredClientEmail({ business: biz, title, reason: 'validity' }) },
  { id: 'Q9', group: G.quotes, label: 'Quote opened', to: 'Trade', content: v.tradeQuoteEventEmail({ title, client, event: 'viewed', jobId: 'sample' }) },
  { id: 'Q10', group: G.quotes, label: 'Quote accepted (after the first)', to: 'Trade', content: v.tradeQuoteEventEmail({ title, client, event: 'accepted', jobId: 'sample' }) },
  { id: 'Q11', group: G.quotes, label: 'Changes asked for', to: 'Trade', content: v.tradeQuoteEventEmail({ title, client, event: 'changes', jobId: 'sample', note: 'Can you price it without the vanity unit?' }) },
  { id: 'Q12', group: G.quotes, label: 'Quote declined', to: 'Trade', content: v.tradeQuoteEventEmail({ title, client, event: 'declined', jobId: 'sample', note: 'Gone with someone who can start sooner.' }) },
  { id: 'Q13', group: G.quotes, label: 'Quote ended without an answer', to: 'Trade', content: v.tradeQuoteEventEmail({ title, client, event: 'expired', jobId: 'sample' }) },
  { id: 'Q14', group: G.quotes, label: 'Deposit not paid in 7 days', to: 'Trade', content: v.tradeQuoteEventEmail({ title, client, event: 'deposit_expired', jobId: 'sample' }) },

  { id: 'J1', group: G.job, label: 'Start date suggested', to: 'Client', content: v.jobEventClientEmail({ business: biz, title, link, event: 'start_proposed', date: 'Monday 11th January' }) },
  { id: 'J2', group: G.job, label: 'Start date agreed', to: 'Client', content: v.jobEventClientEmail({ business: biz, title, link, event: 'start_confirmed', date: 'Monday 11th January' }) },
  { id: 'J3', group: G.job, label: 'Materials ordered', to: 'Client', content: v.jobEventClientEmail({ business: biz, title, link, event: 'materials_ordered' }) },
  { id: 'J4', group: G.job, label: 'Start within 14 days?', to: 'Client', content: v.jobEventClientEmail({ business: biz, title, link, event: 'consent_requested' }) },
  { id: 'J5', group: G.job, label: 'Work started', to: 'Client', content: v.jobEventClientEmail({ business: biz, title, link, event: 'started' }) },
  { id: 'J6', group: G.job, label: 'Client confirmed the date', to: 'Trade', content: v.jobEventTradeEmail({ client, title, jobId: 'sample', event: 'start_confirmed', date: 'Monday 11th January' }) },
  { id: 'J7', group: G.job, label: 'Client suggested another date', to: 'Trade', content: v.jobEventTradeEmail({ client, title, jobId: 'sample', event: 'start_countered', date: 'Wednesday 13th January' }) },
  { id: 'J8', group: G.job, label: 'Client agreed to an early start', to: 'Trade', content: v.jobEventTradeEmail({ client, title, jobId: 'sample', event: 'consent_given' }) },
  { id: 'J9', group: G.job, label: 'Change to approve', to: 'Client', content: v.variationClientEmail({ business: biz, title, description: 'Move the radiator to the other wall', amountPence: 28000, link }) },
  { id: 'J10', group: G.job, label: 'Change that lowers the price', to: 'Client', content: v.variationClientEmail({ business: biz, title, description: 'Reuse the existing towel rail', amountPence: -9000, link }) },
  { id: 'J11', group: G.job, label: 'Change approved', to: 'Trade', content: v.variationTradeEmail({ client, description: 'Move the radiator to the other wall', jobId: 'sample', approved: true }) },
  { id: 'J12', group: G.job, label: 'Change not approved', to: 'Trade', content: v.variationTradeEmail({ client, description: 'Move the radiator to the other wall', jobId: 'sample', approved: false, note: 'Leave it where it is please.' }) },
  { id: 'J13', group: G.job, label: 'Stage finished, please check', to: 'Client', content: v.stageEventClientEmail({ business: biz, title, stage: 'First fix plumbing', link, event: 'done' }) },
  { id: 'J14', group: G.job, label: 'Stage still waiting for approval', to: 'Client', content: v.stageEventClientEmail({ business: biz, title, stage: 'First fix plumbing', link, event: 'reminder', day: 5 }) },
  { id: 'J15', group: G.job, label: 'Payment asked for without approval', to: 'Client', content: v.stageEventClientEmail({ business: biz, title, stage: 'First fix plumbing', link, event: 'requested' }) },
  { id: 'J16', group: G.job, label: 'Trade replied to your issue', to: 'Client', content: v.stageEventClientEmail({ business: biz, title, stage: 'First fix plumbing', link, event: 'issue_reply' }) },
  { id: 'J17', group: G.job, label: 'Stage approved', to: 'Trade', content: v.stageEventTradeEmail({ client, title, stage: 'First fix plumbing', jobId: 'sample', event: 'approved' }) },
  { id: 'J18', group: G.job, label: 'Issue raised on a stage', to: 'Trade', content: v.stageEventTradeEmail({ client, title, stage: 'First fix plumbing', jobId: 'sample', event: 'issue', note: 'The waste pipe under the bath is dripping.' }) },
  { id: 'J19', group: G.job, label: 'Client replied about an issue', to: 'Trade', content: v.stageEventTradeEmail({ client, title, stage: 'First fix plumbing', jobId: 'sample', event: 'issue_reply', note: 'Thanks, that looks dry now.' }) },
  { id: 'J20', group: G.job, label: 'No approval after 14 days', to: 'Trade', content: v.stageEventTradeEmail({ client, title, stage: 'First fix plumbing', jobId: 'sample', event: 'stalled' }) },
  { id: 'J21', group: G.job, label: 'Client says they have paid', to: 'Trade', content: v.stageEventTradeEmail({ client, title, stage: 'First fix plumbing', jobId: 'sample', event: 'client_says_paid' }) },
  { id: 'J22', group: G.job, label: 'Job cancelled', to: 'Either side', content: v.jobCancelledEmail({ who: client, title, reason: 'We are selling the house.', link, depositNote: 'The deposit is non refundable because the work had started at your request.' }) },

  { id: 'M1', group: G.money, label: 'Invoice sent', to: 'Client', content: v.invoiceIssuedEmail({ business: biz, invoiceNumber: 'BLC0012', description: 'First fix plumbing', totalPence: 185000, dueAt: '2027-01-12', link, payee, requestedByTrade: false }) },
  { id: 'M2', group: G.money, label: 'Invoice for a stage not approved', to: 'Client', content: v.invoiceIssuedEmail({ business: biz, invoiceNumber: 'BLC0012', description: 'First fix plumbing', totalPence: 185000, dueAt: '2027-01-12', link, payee, requestedByTrade: true }) },
  { id: 'M3', group: G.money, label: 'Receipt, part paid', to: 'Client', content: v.receiptEmail({ business: biz, invoiceNumber: 'BLC0012', amountPence: 100000, balancePence: 85000, method: 'bank transfer', link }) },
  { id: 'M4', group: G.money, label: 'Receipt, paid in full', to: 'Client', content: v.receiptEmail({ business: biz, invoiceNumber: 'BLC0012', amountPence: 185000, balancePence: 0, method: 'pay by bank', link }) },
  { id: 'M5', group: G.money, label: 'Payment in', to: 'Trade', content: v.paymentTradeEmail({ client, amountPence: 185000, invoiceNumber: 'BLC0012', jobId: 'sample', event: 'received' }) },
  { id: 'M6', group: G.money, label: 'Part payment in', to: 'Trade', content: v.paymentTradeEmail({ client, amountPence: 100000, invoiceNumber: 'BLC0012', jobId: 'sample', event: 'part' }) },
  { id: 'M7', group: G.money, label: 'Payment with no matching reference', to: 'Trade', content: v.paymentTradeEmail({ client, amountPence: 185000, invoiceNumber: 'BLC0012', jobId: 'sample', event: 'suggested', payer: 'S MILLER' }) },
  { id: 'M8', group: G.money, label: 'Overpaid', to: 'Trade', content: v.paymentTradeEmail({ client, amountPence: 200000, invoiceNumber: 'BLC0012', jobId: 'sample', event: 'overpaid' }) },
  { id: 'M9', group: G.money, label: 'Trade recorded a payment, please confirm', to: 'Client', content: v.confirmPaymentClientEmail({ business: biz, amountPence: 50000, method: 'cash', link, kind: 'paid_elsewhere' }) },
  { id: 'M10', group: G.money, label: 'Refund sent, please confirm', to: 'Client', content: v.confirmPaymentClientEmail({ business: biz, amountPence: 50000, method: 'bank transfer', link, kind: 'refund' }) },
  { id: 'M11', group: G.money, label: 'Card payment disputed', to: 'Trade', content: v.chargebackTradeEmail({ amountPence: 185000, jobId: 'sample', dueOn: null, reminder: false }) },
  { id: 'M12', group: G.money, label: 'Dispute evidence due in 3 days', to: 'Trade', content: v.chargebackTradeEmail({ amountPence: 185000, jobId: 'sample', dueOn: '15th January', reminder: true }) },

  { id: 'C1', group: G.chase, label: '2 days before due', to: 'Client', content: v.chaseEmail({ ...inv, step: 'heads_up' }) },
  { id: 'C2', group: G.chase, label: 'Due today', to: 'Client', content: v.chaseEmail({ ...inv, step: 'due_today' }) },
  { id: 'C3', group: G.chase, label: '3 days late', to: 'Client', content: v.chaseEmail({ ...inv, step: 'late_1' }) },
  { id: 'C4', group: G.chase, label: '7 days late', to: 'Client', content: v.chaseEmail({ ...inv, step: 'late_2' }) },
  { id: 'C5', group: G.chase, label: '14 days late, final reminder', to: 'Client', content: v.chaseEmail({ ...inv, step: 'final' }) },
  { id: 'C6', group: G.chase, label: 'Final reminder, stage not approved', to: 'Client', content: v.chaseEmail({ ...inv, step: 'final', requestedByTrade: true }) },
  { id: 'C7', group: G.chase, label: '21 days late: letter before action available', to: 'Trade', content: v.lbaPromptTradeEmail({ client, invoiceNumber: 'BLC0012', balancePence: 185000, jobId: 'sample' }) },
  { id: 'C8', group: G.chase, label: 'Letter before action (formal)', to: 'Client', content: v.lbaClientEmail({ business: biz, balancePence: 185000, respondBy: '10th February 2027', link }) },

  { id: 'R5', group: G.reviews, label: 'Reviews open', to: 'Either side', content: v.reviewWindowEmail({ other: biz, title, link, kind: 'open', closesOn: '26th January' }) },
  { id: 'R6', group: G.reviews, label: 'Review reminder', to: 'Either side', content: v.reviewWindowEmail({ other: biz, title, link, kind: 'reminder', closesOn: '26th January' }) },
  { id: 'R7', group: G.reviews, label: 'Reviews published', to: 'Either side', content: v.reviewWindowEmail({ other: biz, title, link, kind: 'published', closesOn: '26th January' }) },
]

export const SMS_SAMPLES_V42: SmsSample[] = [
  { id: 'S10', label: 'Quote sent', to: 'Client', text: s.smsQuoteSent(biz, link, false) },
  { id: 'S11', label: 'Quote updated', to: 'Client', text: s.smsQuoteSent(biz, link, true) },
  { id: 'S12', label: 'Quote reminder', to: 'Client', text: s.smsQuoteNudge(biz, link) },
  { id: 'S13', label: 'Deposit due', to: 'Client', text: s.smsDepositDue(biz, link) },
  { id: 'S14', label: 'Start date suggested', to: 'Client', text: s.smsStartProposed(biz, 'Monday 11th January', link) },
  { id: 'S15', label: 'Start within 14 days?', to: 'Client', text: s.smsConsentRequested(biz, link) },
  { id: 'S16', label: 'Invoice sent', to: 'Client', text: s.smsInvoiceIssued(biz, 'BLC0012', link) },
  { id: 'S17', label: 'Stage finished', to: 'Client', text: s.smsStageDone(biz, 'First fix plumbing', link) },
  { id: 'S18', label: 'Stage still waiting', to: 'Client', text: s.smsApprovalReminder(biz, 'First fix plumbing', link) },
  { id: 'S19', label: 'Payment asked for without approval', to: 'Client', text: s.smsPaymentRequested(biz, 'First fix plumbing', link) },
  { id: 'S20', label: 'Change to approve', to: 'Client', text: s.smsVariation(biz, link) },
  ...(['heads_up', 'due_today', 'late_1', 'late_2', 'final'] as const).map((step, i) => ({ id: `S2${i + 1}`, label: `Chase: ${['2 days before due', 'due today', '3 days late', '7 days late', '14 days late'][i]}`, to: 'Client', text: s.smsChase(biz, step, 'BLC0012', link) })),
  { id: 'S26', label: 'Card payment disputed', to: 'Trade', text: s.smsChargeback(`${APP_URL}/jobs/sample`) },
]
