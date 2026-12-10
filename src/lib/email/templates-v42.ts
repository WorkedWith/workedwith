// v4.2 emails (quotes to paid), in the one WorkedWith voice: the point first, short, one button, no dashes,
// never naming the card processor. Messages to clients are sent in the trade's name by messageClient().

import { APP_URL } from '@/lib/app-url'
import { ukDate } from '@/lib/email/format'
import { formatPence } from '@/lib/money'
import type { EmailContent } from '@/lib/email/layout'

const url = (path: string) => (path.startsWith('http') ? path : `${APP_URL}${path}`)

// ── Quotes to clients ─────────────────────────────────────────

export function quoteSentEmail(p: { business: string; title: string; totalPence: number; link: string; updated: boolean; validUntil: string; workDone?: boolean }): EmailContent {
  const price = formatPence(p.totalPence)
  if (p.workDone) {
    return {
      subject: `${p.business} has finished: ${p.title}`,
      preheader: `${price}. Confirm the work and pay.`,
      heading: `${p.business} has finished the work`,
      paragraphs: [
        `**${p.title}** is done, and the price is ${price}.`,
        'Have a look at what was done. If you\'re happy, confirm it and pay. If something isn\'t right, ask for changes.',
      ],
      button: { label: 'Check and pay', url: url(p.link) },
      small: ['We\'ll text you a code to open it. No password or app needed.'],
    }
  }
  if (p.updated) {
    return {
      subject: `${p.business} has updated your quote`,
      preheader: `${p.title}: ${price}`,
      heading: 'Your quote has changed',
      paragraphs: [
        `${p.business} has sent a new version of your quote for **${p.title}**. It's now ${price}.`,
        `Have a look and accept it again if you're happy. It's valid until ${p.validUntil}.`,
      ],
      button: { label: 'See the new quote', url: url(p.link) },
      small: ['We\'ll text you a code to open it. No password or app needed.'],
    }
  }
  return {
    subject: `Your quote from ${p.business}`,
    preheader: `${p.title}: ${price}`,
    heading: `${p.business} has sent you a quote`,
    paragraphs: [
      `**${p.title}**: ${price}.`,
      'It shows what\'s included, how you pay and when they plan to start. Accept it, ask for changes or say no, all from your phone.',
      `It's valid until ${p.validUntil}.`,
    ],
    button: { label: 'See your quote', url: url(p.link) },
    small: ['We\'ll text you a code to open it. No password or app needed.'],
  }
}

export function quoteNudgeEmail(p: { business: string; title: string; link: string; kind: 'viewed' | 'unopened' | 'expiring'; expiresOn: string }): EmailContent {
  const copy: Record<typeof p.kind, { s: string; h: string; b: string }> = {
    unopened: { s: `Your quote from ${p.business} is waiting`, h: 'Your quote is waiting', b: `${p.business} sent you a quote for **${p.title}**, and it hasn't been opened yet.` },
    viewed: { s: `Your quote from ${p.business}`, h: 'Still thinking it over?', b: `Your quote from ${p.business} for **${p.title}** is ready when you are. Accept it, ask for changes or say no.` },
    expiring: { s: `Your quote from ${p.business} ends on ${p.expiresOn}`, h: 'Your quote ends soon', b: `Your quote from ${p.business} for **${p.title}** is valid until ${p.expiresOn}. After that they'd need to send a new one.` },
  }
  const c = copy[p.kind]
  return { subject: c.s, heading: c.h, paragraphs: [c.b], button: { label: 'See your quote', url: url(p.link) } }
}

export function depositDueEmail(p: { business: string; title: string; depositPence: number; link: string; day: 0 | 1 | 3 | 6; expiresOn: string }): EmailContent {
  const dep = formatPence(p.depositPence)
  return {
    subject: p.day === 0 ? `Your deposit for ${p.title}` : `Reminder: your deposit for ${p.title}`,
    heading: p.day === 0 ? 'Thanks for accepting' : 'Your deposit is still to pay',
    paragraphs: [
      p.day === 0
        ? `You've accepted ${p.business}'s quote for **${p.title}**. A deposit of ${dep} books the job in.`
        : `${p.business} hasn't received the ${dep} deposit for **${p.title}** yet.`,
      `Pay it by bank transfer straight to ${p.business}, using the details and reference on the invoice. If it isn't paid by ${p.expiresOn}, the quote ends.`,
    ],
    button: { label: 'Pay the deposit', url: url(p.link) },
  }
}

export function quoteExpiredClientEmail(p: { business: string; title: string; reason: 'validity' | 'deposit' }): EmailContent {
  return {
    subject: `Your quote from ${p.business} has ended`,
    heading: 'Your quote has ended',
    paragraphs: [
      p.reason === 'deposit'
        ? `The deposit for **${p.title}** wasn't paid in time, so the quote has ended.`
        : `Your quote for **${p.title}** has passed its valid until date.`,
      `Still want the work done? Get in touch with ${p.business} and they can send a new quote.`,
    ],
  }
}

// ── Quotes to trades ─────────────────────────────────────────

export function tradeQuoteEventEmail(p: { title: string; client: string; event: 'viewed' | 'accepted' | 'declined' | 'expired' | 'changes' | 'deposit_expired'; jobId: string; note?: string | null }): EmailContent {
  const copy: Record<typeof p.event, { s: string; b: string; btn: string }> = {
    viewed: { s: `${p.client} has opened your quote`, b: `${p.client} has opened your quote for **${p.title}**. You'll hear as soon as they accept, ask for changes or say no.`, btn: 'Open the job' },
    accepted: { s: `${p.client} has accepted your quote`, b: `${p.client} has accepted your quote for **${p.title}**. The price is now agreed and on record.`, btn: 'Open the job' },
    declined: { s: `${p.client} has said no to your quote`, b: `${p.client} has said no to your quote for **${p.title}**.`, btn: 'Open the job' },
    expired: { s: `Your quote to ${p.client} has ended`, b: `Your quote to ${p.client} for **${p.title}** passed its valid until date without an answer. You can send a new one from the job.`, btn: 'Open the job' },
    changes: { s: `${p.client} wants changes to your quote`, b: `${p.client} has asked for changes to your quote for **${p.title}**. Edit it and send it back from the job.`, btn: 'Edit the quote' },
    deposit_expired: { s: `${p.client} hasn't paid the deposit`, b: `The deposit for **${p.title}** wasn't paid within 7 days, so the quote has ended. You can give them longer from the job.`, btn: 'Open the job' },
  }
  const c = copy[p.event]
  return {
    subject: c.s,
    heading: c.s,
    paragraphs: [c.b],
    ...(p.note ? { quote: { label: p.event === 'declined' ? 'Their reason' : 'What they asked', text: p.note } } : {}),
    button: { label: c.btn, url: url(`/jobs/${p.jobId}`) },
  }
}

// ── Job events ────────────────────────────────────────────────

export function jobEventClientEmail(p: { business: string; title: string; link: string; event: 'start_proposed' | 'start_confirmed' | 'materials_ordered' | 'consent_requested' | 'started'; date?: string ; startedOn?: string }): EmailContent {
  const copy = {
    start_proposed: { s: `${p.business} can start on ${p.date}`, h: 'Does this start date work?', b: [`${p.business} would like to start **${p.title}** on ${p.date}. Confirm it, or suggest a date that suits you better.`], btn: 'Confirm the date' },
    start_confirmed: { s: `${p.title} starts on ${p.date}`, h: 'Start date agreed', b: [`${p.business} will start **${p.title}** on ${p.date}.`], btn: 'See your job' },
    materials_ordered: { s: `${p.business} has ordered your materials`, h: 'Materials ordered', b: [`${p.business} has ordered the materials for **${p.title}**.`], btn: 'See your job' },
    consent_requested: {
      s: `${p.business} would like to start sooner`, h: 'Can the work start sooner?',
      b: [
        `${p.business} would like to start **${p.title}** within your 14 day cancellation period.`,
        'It\'s your choice. If you say yes and then cancel, you may have to pay for work already done.',
      ],
      btn: 'Give your answer',
    },
    started: { s: `${p.business} has started ${p.title}`, h: 'Work has started', b: [`${p.business} has started work on **${p.title}**${p.startedOn ? ` (started ${p.startedOn})` : ''}.`], btn: 'See your job' },
  }[p.event]
  return { subject: copy.s, heading: copy.h, paragraphs: copy.b, button: { label: copy.btn, url: url(p.link) } }
}

export function jobEventTradeEmail(p: { client: string; title: string; jobId: string; event: 'start_confirmed' | 'start_countered' | 'consent_given'; date?: string }): EmailContent {
  const copy = {
    start_confirmed: { s: `${p.client} has confirmed ${p.date}`, b: `${p.client} is happy for you to start **${p.title}** on ${p.date}.`, btn: 'Open the job' },
    start_countered: { s: `${p.client} has suggested ${p.date}`, b: `${p.client} would rather you started **${p.title}** on ${p.date}. Accept it or suggest another date.`, btn: 'Reply to the date' },
    consent_given: { s: `${p.client} is happy for you to start`, b: `${p.client} has agreed you can start **${p.title}** within their 14 day cancellation period. Mark it started when you begin.`, btn: 'Open the job' },
  }[p.event]
  return { subject: copy.s, heading: copy.s, paragraphs: [copy.b], button: { label: copy.btn, url: url(`/jobs/${p.jobId}`) } }
}

// ── Stages, invoices and payments ─────────────────────────────

type Payee = { accountName: string; sortCode: string; accountNumber: string } | null

function payLines(payee: Payee, reference: string): string[] {
  if (!payee) return [`Use **${reference}** as the payment reference.`]
  return [
    'Pay by bank transfer to:',
    `Account name: **${payee.accountName}**`,
    `Sort code: **${payee.sortCode.replace(/^(\d{2})(\d{2})(\d{2})$/, '$1 $2 $3')}**`,
    `Account number: **${payee.accountNumber}**`,
    `Reference: **${reference}**`,
  ]
}

/** The fixed label for a payment the trade requested without the client's approval (PRD). */
const NOT_APPROVED = 'This is marked "Payment requested by the trade. Not approved by the client". You can still approve the stage, or keep your issue open, in your account.'

export function invoiceIssuedEmail(p: { business: string; invoiceNumber: string; description: string; totalPence: number; dueAt: string; link: string; payee: Payee; requestedByTrade: boolean }): EmailContent {
  const due = ukDate(p.dueAt)
  return {
    subject: `Invoice ${p.invoiceNumber} from ${p.business}`,
    preheader: `${formatPence(p.totalPence)}, due by ${due}`,
    heading: `${formatPence(p.totalPence)} due by ${due}`,
    paragraphs: [
      `${p.business} has sent you invoice ${p.invoiceNumber} for ${p.description}.`,
      ...(p.requestedByTrade ? [NOT_APPROVED] : []),
      ...payLines(p.payee, p.invoiceNumber),
      `It goes straight to ${p.business}, at no extra cost to you.`,
    ],
    button: { label: 'See the invoice', url: url(p.link) },
  }
}

export function stageEventClientEmail(p: { business: string; title: string; stage: string; link: string; event: 'done' | 'job_done' | 'reminder' | 'requested' | 'issue_reply'; day?: number }): EmailContent {
  const copy = {
    done: { s: `${p.business} has finished the ${p.stage} stage`, h: 'A stage is ready for you to check', b: [`${p.business} has finished the **${p.stage}** stage of ${p.title}. Have a look, then approve it, or raise an issue if something isn't right.`], btn: 'Check the work' },
    job_done: { s: `${p.business} has finished ${p.title}`, h: 'Your job is finished', b: [`${p.business} has marked **${p.title}** as finished. Have a look, then approve it, or raise an issue if something isn't right.`, 'Once you approve, the rest of the price is due within the trade\'s payment terms. Nothing is ever approved for you.'], btn: 'Check the work' },
    reminder: { s: `${p.business} is waiting on ${p.stage}`, h: 'Waiting for your approval', b: [`${p.business} is waiting for you to check **${p.stage}** on ${p.title}${p.day ? `. It's been ${p.day} days` : ''}.`, 'Nothing is ever approved for you. Approve it, or raise an issue if something isn\'t right.'], btn: 'Check the work' },
    requested: { s: `${p.business} has asked to be paid for ${p.stage}`, h: 'Payment requested', b: [`${p.business} has asked to be paid for **${p.stage}** on ${p.title}, without your approval.`, NOT_APPROVED], btn: 'See the stage' },
    issue_reply: { s: `${p.business} has replied about ${p.stage}`, h: 'A reply to your issue', b: [`${p.business} has replied to the issue you raised on **${p.stage}**.`], btn: 'Read the reply' },
  }[p.event]
  return { subject: copy.s, heading: copy.h, paragraphs: copy.b, button: { label: copy.btn, url: url(p.link) } }
}

export function stageEventTradeEmail(p: { client: string; title: string; stage: string; jobId: string; event: 'approved' | 'issue' | 'issue_reply' | 'stalled' | 'client_says_paid'; note?: string | null }): EmailContent {
  const copy = {
    approved: { s: `${p.client} has approved ${p.stage}`, b: [`${p.client} has approved **${p.stage}** on ${p.title}, and the invoice has gone to them.`], btn: 'Open the job' },
    issue: { s: `${p.client} has raised an issue on ${p.stage}`, b: [`${p.client} isn't happy with **${p.stage}** on ${p.title} yet.`, 'Reminders for this stage are paused until you put it right and resubmit it, or ask to be paid anyway.'], btn: 'See the issue' },
    issue_reply: { s: `${p.client} has replied about ${p.stage}`, b: [`${p.client} has added a note to the issue on **${p.stage}**.`], btn: 'Read the reply' },
    stalled: { s: `You can now ask to be paid for ${p.stage}`, b: [`${p.client} hasn't approved **${p.stage}** on ${p.title} after 14 days.`, 'You can now ask to be paid anyway. It will always show as not approved by the client.'], btn: 'Ask to be paid' },
    client_says_paid: { s: `${p.client} says they've paid`, b: [`${p.client} says they've paid for **${p.stage}**.`, 'Reminders are paused for up to 3 working days while the money arrives.'], btn: 'Open the job' },
  }[p.event]
  return { subject: copy.s, heading: copy.s, paragraphs: copy.b, ...(p.note ? { quote: { label: 'Their note', text: p.note } } : {}), button: { label: copy.btn, url: url(`/jobs/${p.jobId}`) } }
}

export function receiptEmail(p: { business: string; invoiceNumber: string; amountPence: number; balancePence: number; method: string; link: string; depositNote?: string | null }): EmailContent {
  return {
    subject: `${p.business} has received ${formatPence(p.amountPence)}`,
    heading: 'Payment received, thank you',
    paragraphs: [
      `${p.business} has received your **${formatPence(p.amountPence)}** for invoice ${p.invoiceNumber}, paid by ${p.method}.`,
      p.balancePence > 0 ? `${formatPence(p.balancePence)} is still to pay on this invoice.` : 'This invoice is now paid in full.',
      ...(p.depositNote ? [p.depositNote] : []),
    ],
    button: { label: 'See your job', url: url(p.link) },
  }
}

/** The client paid an amount of their choice towards the whole job (spread over the stages in order). */
export function jobPaymentReceiptEmail(p: { business: string; title: string; amountPence: number; method: string; towards: string[]; balancePence: number; anyEarly: boolean; link: string }): EmailContent {
  return {
    subject: `${p.business} has received ${formatPence(p.amountPence)}`,
    heading: 'Payment received, thank you',
    paragraphs: [
      `${p.business} has received your **${formatPence(p.amountPence)}** towards ${p.title}, paid by ${p.method}.`,
      p.balancePence > 0 ? `${formatPence(p.balancePence)} is left on the job.` : 'The whole job is now paid.',
      ...(p.anyEarly ? ['Paying early doesn\'t approve any work. You still check and approve each stage when the trade marks it done.'] : []),
    ],
    list: p.towards,
    button: { label: 'See your job', url: url(p.link) },
  }
}

export function jobPaymentTradeEmail(p: { client: string; title: string; amountPence: number; method: string; towards: string[]; balancePence: number; jobId: string }): EmailContent {
  const amt = formatPence(p.amountPence)
  return {
    subject: `${p.client} has paid you ${amt} towards ${p.title}`,
    heading: `${p.client} has paid you ${amt}`,
    paragraphs: [`${p.client} chose to pay ${amt} towards ${p.title}, by ${p.method}. It's been applied to the stages in order.`, p.balancePence > 0 ? `${formatPence(p.balancePence)} is left on the job.` : 'The whole job is now paid.'],
    list: p.towards,
    button: { label: 'Open the job', url: url(`/jobs/${p.jobId}`) },
  }
}

export function paymentTradeEmail(p: { client: string; amountPence: number; invoiceNumber: string; jobId: string; event: 'received' | 'part' | 'suggested' | 'overpaid'; payer?: string | null }): EmailContent {
  const amt = formatPence(p.amountPence)
  const copy = {
    received: { s: `${p.client} has paid you ${amt}`, b: [`${p.client} has paid you ${amt}, and invoice ${p.invoiceNumber} is marked paid.`], btn: 'Open the job' },
    part: { s: `${p.client} has paid ${amt} of ${p.invoiceNumber}`, b: [`${p.client} has paid you ${amt} towards invoice ${p.invoiceNumber}.`, 'The rest is still due, and the reminders carry on for it.'], btn: 'Open the job' },
    suggested: { s: `Is this ${amt} for ${p.invoiceNumber}?`, b: [`${amt} from ${p.payer ?? 'someone'} has come in without a matching reference. It looks like it could be for invoice ${p.invoiceNumber}.`, 'Nothing is marked paid until you say so.'], btn: 'Check the payment' },
    overpaid: { s: `${p.client} has paid more than was due`, b: [`${p.client} has paid ${amt} towards invoice ${p.invoiceNumber}, which is more than was left to pay.`, 'Check it and refund the extra.'], btn: 'Open the job' },
  }[p.event]
  return { subject: copy.s, heading: copy.s, paragraphs: copy.b, button: { label: copy.btn, url: url(`/jobs/${p.jobId}`) } }
}

export function confirmPaymentClientEmail(p: { business: string; amountPence: number; method: string; link: string; kind: 'paid_elsewhere' | 'refund' }): EmailContent {
  const amt = formatPence(p.amountPence)
  return p.kind === 'refund'
    ? {
      subject: `${p.business} says they've refunded you ${amt}`,
      heading: 'Has your refund arrived?',
      paragraphs: [`${p.business} says they've refunded you **${amt}** by bank transfer. Let them know once it's in your account.`],
      button: { label: 'Confirm the refund', url: url(p.link) },
    }
    : {
      subject: `${p.business} has recorded ${amt} from you`,
      heading: 'Is this right?',
      paragraphs: [`${p.business} has recorded **${amt}** from you, paid by ${p.method}.`, 'If that\'s right, confirm it. If you didn\'t pay that way, tell them.'],
      button: { label: 'Confirm the payment', url: url(p.link) },
    }
}

export function jobCancelledEmail(p: { who: string; title: string; reason: string; link: string; depositNote: string | null }): EmailContent {
  return {
    subject: `${p.title} has been cancelled`,
    heading: 'This job has been cancelled',
    paragraphs: [
      `${p.who} has cancelled **${p.title}**.`,
      'Anything already due still needs paying. Stages that hadn\'t started are cancelled.',
      ...(p.depositNote ? [p.depositNote] : []),
    ],
    quote: { label: 'Reason given', text: p.reason },
    button: { label: 'See the job', url: url(p.link) },
  }
}

// ── Variations ────────────────────────────────────────────────

export function variationClientEmail(p: { business: string; title: string; description: string; amountPence: number; link: string }): EmailContent {
  const add = p.amountPence > 0
  const amt = formatPence(Math.abs(p.amountPence))
  return {
    subject: `${p.business} has sent a change to approve`,
    heading: 'A change to your job',
    paragraphs: [
      `${p.business} wants to make a change to **${p.title}**, and needs your OK before doing the work.`,
      `**${p.description}**: ${add ? `adds ${amt}` : `takes ${amt} off`} the price.`,
    ],
    button: { label: 'Approve the change', url: url(p.link) },
    small: ['You can say no to it in the same place.'],
  }
}

export function variationTradeEmail(p: { client: string; description: string; jobId: string; approved: boolean; note?: string | null }): EmailContent {
  return {
    subject: `${p.client} has ${p.approved ? 'approved' : 'said no to'} your change`,
    heading: p.approved ? 'Change approved' : 'Change not approved',
    paragraphs: [
      p.approved
        ? `${p.client} has approved **${p.description}**. It's added to the job, so go ahead.`
        : `${p.client} has said no to **${p.description}**. Don't do that work unless you agree something else.`,
    ],
    ...(p.note ? { quote: { label: 'Their note', text: p.note } } : {}),
    button: { label: 'Open the job', url: url(`/jobs/${p.jobId}`) },
  }
}

// ── Chasing. Firm but calm: never threaten anything the trade can't or won't do. ──

export type ChaseCopyStep = 'heads_up' | 'due_today' | 'late_1' | 'late_2' | 'final'

export function chaseEmail(p: { step: ChaseCopyStep; business: string; invoiceNumber: string; balancePence: number; dueOn: string; link: string; payee: Payee; requestedByTrade: boolean }): EmailContent {
  const amt = formatPence(p.balancePence)
  const copy: Record<ChaseCopyStep, { s: string; h: string; b: string }> = {
    heads_up: { s: `Invoice ${p.invoiceNumber} from ${p.business} is due on ${p.dueOn}`, h: `Due on ${p.dueOn}`, b: `Just a heads up: ${p.business}'s invoice ${p.invoiceNumber} for **${amt}** is due on ${p.dueOn}.` },
    due_today: { s: `Invoice ${p.invoiceNumber} from ${p.business} is due today`, h: 'Due today', b: `${p.business}'s invoice ${p.invoiceNumber} for **${amt}** is due today.` },
    late_1: { s: `Invoice ${p.invoiceNumber} from ${p.business} is overdue`, h: 'This invoice is overdue', b: `${p.business}'s invoice ${p.invoiceNumber} for **${amt}** was due on ${p.dueOn} and hasn't been paid yet. Please pay it now.` },
    late_2: { s: `Second reminder: invoice ${p.invoiceNumber} is overdue`, h: 'A week overdue', b: `${p.business}'s invoice ${p.invoiceNumber} for **${amt}** is now a week overdue. Please pay it now. If there's a problem, reply to this email and it goes to ${p.business}.` },
    final: { s: `Final reminder: invoice ${p.invoiceNumber} from ${p.business}`, h: 'Final reminder', b: `${p.business}'s invoice ${p.invoiceNumber} for **${amt}** is 14 days overdue. Please pay within 7 days. If it isn't paid, ${p.business} may take formal steps to recover the money.` },
  }
  const c = copy[p.step]
  return {
    subject: c.s,
    heading: c.h,
    paragraphs: [
      c.b,
      ...(p.requestedByTrade ? [NOT_APPROVED] : []),
      ...payLines(p.payee, p.invoiceNumber),
      'Already paid? Thank you. Tap "I’ve paid" in your account and the reminders pause while the money arrives.',
    ],
    button: { label: 'See the invoice', url: url(p.link) },
  }
}

export function lbaPromptTradeEmail(p: { client: string; invoiceNumber: string; balancePence: number; jobId: string }): EmailContent {
  return {
    subject: `${p.client} is 21 days late paying ${p.invoiceNumber}`,
    heading: 'You can now send a letter before action',
    paragraphs: [
      `${p.client} still owes you **${formatPence(p.balancePence)}** on invoice ${p.invoiceNumber}, and it's now 21 days overdue.`,
      'If you want to, you can send them a letter before action. It\'s drawn up from the job record, and you see it in full before it goes.',
      'WorkedWith doesn\'t collect debts or file claims. What happens next is your call.',
    ],
    button: { label: 'Preview the letter', url: url(`/jobs/${p.jobId}/letter`) },
  }
}

export function lbaClientEmail(p: { business: string; balancePence: number; respondBy: string; link: string }): EmailContent {
  return {
    subject: `Letter before action from ${p.business}`,
    heading: 'Letter before action',
    paragraphs: [
      `${p.business} has sent you a letter before action about **${formatPence(p.balancePence)}** owed on your job.`,
      `Please read the letter and respond by **${p.respondBy}**. You can pay the amount owed, or reply using the details given in the letter.`,
    ],
    button: { label: 'Read the letter', url: url(p.link) },
  }
}

// ── Reviews ───────────────────────────────────────────────────

export function reviewWindowEmail(p: { other: string; title: string; link: string; kind: 'open' | 'reminder' | 'published'; closesOn: string }): EmailContent {
  const copy = {
    open: {
      s: `You can now review ${p.other}`, h: `How did it go with ${p.other}?`,
      b: [
        `**${p.title}** is ready for reviews, and you've got until ${p.closesOn}.`,
        'Neither review shows until you\'ve both written yours. Then they publish together. If only one is in when the 14 days are up, that one publishes on its own.',
      ],
      btn: 'Write your review',
    },
    reminder: {
      s: `Reminder: review ${p.other} by ${p.closesOn}`, h: 'Your review is still to write',
      b: [`You've got until ${p.closesOn} to review ${p.other} for **${p.title}**.`, 'If only one review is in when the 14 days are up, that one publishes on its own.'],
      btn: 'Write your review',
    },
    published: { s: `Reviews for ${p.title} are live`, h: 'Reviews published', b: [`The reviews for **${p.title}** are now live.`], btn: 'See the reviews' },
  }[p.kind]
  return { subject: copy.s, heading: copy.h, paragraphs: copy.b, button: { label: copy.btn, url: url(p.link) } }
}

// ── Card payment disputes ─────────────────────────────────────

export function chargebackTradeEmail(p: { amountPence: number; jobId: string; dueOn: string | null; reminder: boolean }): EmailContent {
  const amt = formatPence(p.amountPence)
  return {
    subject: p.reminder ? `Evidence for a disputed ${amt} is due soon` : `A client has disputed a ${amt} card payment`,
    heading: p.reminder ? 'Evidence due in 3 days' : 'A card payment has been disputed',
    paragraphs: [
      p.reminder
        ? `Your evidence for the disputed ${amt} card payment is due by ${p.dueOn}.`
        : `A client has disputed a ${amt} card payment with their bank.`,
      'We\'ve put the evidence together from the job record: the accepted quote and terms, approvals, changes, photos, invoices and reminders. Check it, add anything else you have, and send it in one tap.',
    ],
    button: { label: 'Check the evidence', url: url(`/jobs/${p.jobId}`) },
  }
}

// ── Request a quote (from a profile) ───────────────────────────

type RequestDetails = { clientName: string; clientMobile: string; clientEmail: string; jobAddress: string; jobPostcode: string | null; description: string }

const requestLines = (r: RequestDetails) => [
  `**Name:** ${r.clientName}`,
  `**Mobile:** ${r.clientMobile}`,
  `**Email:** ${r.clientEmail}`,
  `**Job address:** ${[r.jobAddress, r.jobPostcode].filter(Boolean).join(', ')}`,
]

/** To a WorkedWith trade: a client asked for a quote from their profile. */
export function quoteRequestTradeEmail(p: RequestDetails & { requestId: string }): EmailContent {
  return {
    subject: `${p.clientName} wants a quote`,
    preheader: p.description.slice(0, 90),
    heading: `${p.clientName} wants a quote`,
    paragraphs: [`${p.clientName} found you on WorkedWith and asked you to quote.`, `**What they need:** ${p.description}`],
    list: requestLines(p),
    button: { label: 'Quote this job', url: url(`/quotes/new?request=${p.requestId}`) },
    small: ['Their details fill in for you when you start the quote. The request is in Jobs too.'],
  }
}

/** To an unclaimed seeded listing: forwarded at the client's request. Replies go straight to the client. */
export function quoteRequestSeededEmail(p: RequestDetails & { businessName: string; claimUrl: string | null }): EmailContent {
  return {
    subject: `${p.clientName} wants a quote from ${p.businessName}`,
    preheader: p.description.slice(0, 90),
    heading: `${p.clientName} wants a quote`,
    paragraphs: [
      `${p.clientName} found ${p.businessName} on WorkedWith and asked for a quote. Just reply to this email and it goes straight to them.`,
      `**What they need:** ${p.description}`,
    ],
    list: requestLines(p),
    ...(p.claimUrl ? { button: { label: 'Claim your free profile', url: p.claimUrl } } : {}),
    small: [p.claimUrl
      ? 'Claim your profile and requests like this come into your WorkedWith account, ready to quote from your phone.'
      : 'We forwarded this because the client asked us to. We won\'t email you for any other reason.'],
  }
}

/** To the client: their request was sent. */
export function quoteRequestClientEmail(p: { clientName: string; businessName: string; description: string }): EmailContent {
  return {
    subject: `Your request has gone to ${p.businessName}`,
    heading: `Your request has gone to ${p.businessName}`,
    paragraphs: [
      `${p.businessName} has your request and will be in touch. If they quote through WorkedWith, you'll get a text and an email to see it.`,
      `**What you asked for:** ${p.description}`,
    ],
    small: ['Nothing is agreed until you accept a quote in your own account.'],
  }
}

/** To the client: the trade can't take the job on. */
export function quoteRequestDeclinedEmail(p: { businessName: string }): EmailContent {
  return {
    subject: `${p.businessName} can't take your job on`,
    heading: `${p.businessName} can't take this one on`,
    paragraphs: [`Thanks for asking. ${p.businessName} isn't able to quote for this job right now.`, 'There are other trades near you on WorkedWith.'],
    button: { label: 'Find another trade', url: url('/find') },
  }
}
