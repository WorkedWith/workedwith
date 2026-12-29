import type { EmailContent } from '@/lib/email/layout'
import { ukDate } from '@/lib/email/format'
import type { OutreachEmail } from '@/lib/email/outreach'
import { APP_URL } from '@/lib/app-url'
import { companyLine } from '@/lib/company'

/**
 * Trade emails after sign up, sequence v2. Two formats, one voice:
 * - Notes from Adam: plain layout, from adam@, with the tips switch off link in the small print.
 * - Account emails: the branded layout with one button, from hello@.
 * No hyphens or dashes in any copy. Never name the card processor.
 */

export const TRADE_LINKS = {
  finishSetup: `${APP_URL}/onboarding/trade`,
  newQuote: `${APP_URL}/quotes/new`,
  gettingPaid: `${APP_URL}/profile/getting-paid`,
  plan: `${APP_URL}/subscription`,
  joinTrade: `${APP_URL}/join/trade`,
  review: (jobId: string) => `${APP_URL}/jobs/${jobId}/review`,
}

/** "Sam Hughes" → "Sam"; nothing → "there". */
export function firstName(fullName: string | null | undefined): string {
  return fullName?.trim().split(/\s+/)[0] || 'there'
}

/** "8th January", in UK time. */
export function dayMonth(d: Date | string): string {
  return ukDate(d)
}

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** "You've sent 3 quotes and been paid for 1 job", leaving out the paid part when nothing's been paid. */
function progress(quotes: number, paid: number): string {
  const q = count(quotes, 'quote', 'quotes')
  return paid > 0 ? `${q} and been paid for ${count(paid, 'job', 'jobs')}` : q
}

// ─── Notes from Adam ───

type NoteBase = { unsubscribeUrl: string }

function note(e: Pick<OutreachEmail, 'subject' | 'preheader' | 'paragraphs'>, unsubscribeUrl: string): OutreachEmail {
  const company = companyLine()
  return {
    ...e,
    signature: ['Adam', 'WorkedWith'],
    smallPrint: `You're getting this because you have a WorkedWith account. Don't want tips and check ins? [Switch them off here](${unsubscribeUrl}).${company ? ` ${company}` : ''} [Privacy policy](https://workedwith.co.uk/privacy)`,
  }
}

export function finishSettingUpNote(p: NoteBase & { name: string | null }): OutreachEmail {
  return note({
    subject: 'Two minutes and you\'re set up',
    preheader: 'Your free trial starts when you finish.',
    paragraphs: [
      `Hi ${firstName(p.name)},`,
      'You started signing up to WorkedWith but didn\'t quite get to the end.',
      'All that\'s left is your trades, your business name and the areas you cover. It takes about two minutes, then your free trial starts. No card needed.',
      `Pick up where you left off: ${TRADE_LINKS.finishSetup}`,
      'If you\'ve changed your mind, no problem. This is the only reminder you\'ll get.',
    ],
  }, p.unsubscribeUrl)
}

export function welcomeNote(p: NoteBase & { name: string | null; freeUntil: string; founding: boolean }): OutreachEmail {
  return note({
    subject: `You're in, ${firstName(p.name)}`,
    preheader: `Free until ${p.freeUntil}. Here's where to start.`,
    paragraphs: [
      `Hi ${firstName(p.name)},`,
      `Welcome to WorkedWith. Everything is free until ${p.freeUntil}, with no card needed.`,
      ...(p.founding ? ['You\'re one of the first trades in Altrincham and Hale, which is why you\'ve got 3 months rather than 30 days.'] : []),
      'Three things worth doing this week:',
      [
        '• Check your profile. It\'s what clients see when they look you up, so add the areas you cover and a few photos of your work.',
        '• Look up your next client. Pop in their email or mobile before you quote and see what other trades have said about them.',
        '• Send a real quote from your phone. Your client accepts it in their own account, so the price is agreed in writing.',
      ].join('\n'),
      'Every job you\'re paid for through WorkedWith builds your reputation, and your clients get reviewed too.',
      `Send your first quote: ${TRADE_LINKS.newQuote}`,
      'If anything\'s unclear, just reply. It comes straight to me.',
    ],
  }, p.unsubscribeUrl)
}

export function firstQuoteNote(p: NoteBase & { name: string | null }): OutreachEmail {
  return note({
    subject: 'Got a job to price this week?',
    preheader: 'Send it through WorkedWith and see how it works.',
    paragraphs: [
      `Hi ${firstName(p.name)},`,
      'The quickest way to get a feel for WorkedWith is to send one real quote.',
      'Pick a job you\'re pricing this week. Add the client, add your items and tap send. They get a text and an email, and accept in their own account. You\'ll see when they\'ve opened it.',
      'Already done a small job? Tick "The work is already done" and your client confirms it and pays in one go.',
      `Start a quote: ${TRADE_LINKS.newQuote}`,
    ],
  }, p.unsubscribeUrl)
}

export function howsItGoingNote(p: NoteBase & { name: string | null; freeUntil: string; quotes: number; paid: number }): OutreachEmail {
  return note({
    subject: `How's it going, ${firstName(p.name)}?`,
    preheader: 'Halfway through your free trial. Just reply.',
    paragraphs: [
      `Hi ${firstName(p.name)},`,
      'You\'re halfway through your free trial, so I wanted to ask how WorkedWith is going for you.',
      p.quotes > 0
        ? `So far you've sent ${progress(p.quotes, p.paid)}.`
        : 'You haven\'t sent a quote yet. If something\'s getting in the way, I\'d really like to know.',
      'What\'s working, what\'s annoying, and what\'s missing? Just hit reply. I read every one, and it shapes what we build next.',
      `You're free until ${p.freeUntil}.`,
    ],
  }, p.unsubscribeUrl)
}

export function sevenDaysLeftNote(p: NoteBase & { name: string | null; freeUntil: string; quotes: number; paid: number }): OutreachEmail {
  return note({
    subject: 'A week left of your free trial',
    preheader: 'Add a card and nothing changes.',
    paragraphs: [
      `Hi ${firstName(p.name)},`,
      `Your free trial ends on ${p.freeUntil}, a week today.`,
      ...(p.quotes > 0 ? [`You've sent ${progress(p.quotes, p.paid)} so far, and all of it stays on your account.`] : []),
      'To carry on, add a card before then. It\'s £19.99 a month with everything included. Your profile stays listed, your reminders keep going out and your clients can keep paying you.',
      `Add a card: ${TRADE_LINKS.plan}`,
      'Not sure yet? Reply and tell me what\'s holding you back.',
    ],
  }, p.unsubscribeUrl)
}

export function trialEndedNote(p: NoteBase & { name: string | null; freeUntil: string }): OutreachEmail {
  return note({
    subject: 'Your WorkedWith account is paused',
    preheader: 'Everything\'s kept. Add a card to pick up where you left off.',
    paragraphs: [
      `Hi ${firstName(p.name)},`,
      `Your free trial ended on ${p.freeUntil}, so your account is paused. Your profile is out of the directory and new quotes are switched off.`,
      'Nothing\'s been deleted. Your jobs, invoices, reviews and client records are all there, and clients can still pay what you\'ve already sent.',
      `Add a card and you're straight back where you left off: ${TRADE_LINKS.plan}`,
      'If WorkedWith wasn\'t for you, I\'d like to know why. Just reply.',
    ],
  }, p.unsubscribeUrl)
}

/** Launch day, to the early access list (sent from admin). Small print replaces the account line. */
export function launchDayNote(p: { name: string | null; founding: boolean }): OutreachEmail {
  const company = companyLine()
  return {
    subject: 'WorkedWith is open',
    preheader: 'You asked to hear first. You can sign up today.',
    paragraphs: [
      `Hi ${firstName(p.name)},`,
      'You joined the WorkedWith early access list, so you\'re hearing first: you can sign up today.',
      'A quick reminder of what it does. You send quotes from your phone and clients accept them in their own account. Deposits, stage payments and late payment reminders are handled for you, and clients pay by bank transfer straight to you at no extra cost. After every job you review each other, so your clients have a reputation to protect too.',
      p.founding
        ? 'You\'re in Altrincham or Hale, so as one of the first trades there, your first 3 months are free. No card needed.'
        : 'It\'s free for 30 days, no card needed, then £19.99 a month.',
      `Sign up: ${TRADE_LINKS.joinTrade}`,
    ],
    signature: ['The WorkedWith team'],
    smallPrint: `You're getting this because you joined the early access list at workedwith.co.uk. Reply "remove" and we'll take you off the list.${company ? ` ${company}` : ''} [Privacy policy](https://workedwith.co.uk/privacy)`,
  }
}

// ─── Account emails (branded, one button) ───

export function nowGetPaidEmail(p: { client: string; job: string }): EmailContent {
  return {
    subject: `${p.client} has accepted your quote`,
    preheader: 'Here\'s how getting paid works.',
    heading: 'Your first quote is accepted',
    paragraphs: [
      `${p.client} has accepted your quote for ${p.job}. The price, and anything they approve from here, is now on record.`,
      'When you ask for a deposit or send the invoice, they can pay by bank transfer straight into your account, at no extra cost to them or you.',
      'Want them to be able to tap and pay instead? Switch on pay by bank or cards in Getting paid. It takes a few minutes, and you\'ll see exactly what each one costs before you turn it on.',
    ],
    button: { label: 'Set up getting paid', url: TRADE_LINKS.gettingPaid },
  }
}

export function firstOnePaidEmail(p: { client: string; job: string; jobId: string }): EmailContent {
  return {
    subject: 'First one paid',
    preheader: `Now you and ${p.client} can review each other.`,
    heading: 'Your first paid job on WorkedWith',
    paragraphs: [
      `${p.client} has paid in full for ${p.job}. That's your first job paid through WorkedWith.`,
      'You can now review each other. Theirs goes on your profile for future clients to see, and yours helps the next trade they hire. Neither shows until you\'ve both submitted, or the 14 days are up.',
    ],
    button: { label: 'Leave your review', url: TRADE_LINKS.review(p.jobId) },
  }
}

export function lastDayEmail(): EmailContent {
  return {
    subject: 'Your free trial ends today',
    preheader: 'Add a card today and nothing changes.',
    heading: 'Last day of your free trial',
    paragraphs: [
      'Your free trial ends tonight. Add a card today and nothing changes.',
      'If you don\'t, your profile comes out of the directory and you can\'t send new quotes. Clients can still pay invoices you\'ve already sent, and you keep every job, invoice and review.',
      '£19.99 a month. Cancel any time.',
    ],
    button: { label: 'Add a card', url: TRADE_LINKS.plan },
  }
}

/** freeUntil set: card saved during the trial. Null: paid straight away. */
export function cardAddedEmail(p: { freeUntil: string | null }): EmailContent {
  return {
    subject: 'You\'re all set',
    preheader: p.freeUntil ? `Nothing to pay until ${p.freeUntil}.` : 'Your plan is active.',
    heading: 'Thanks, you\'re all set',
    paragraphs: [
      p.freeUntil
        ? `Your card's saved. You won't pay anything until ${p.freeUntil}, then it's £19.99 a month.`
        : 'Your plan is active and your first £19.99 has been taken. Your profile is back in the directory and quotes are switched back on.',
      'You can change your card or cancel any time from your plan page.',
    ],
    button: { label: 'Manage your plan', url: TRADE_LINKS.plan },
  }
}

export function paymentFailedEmail(): EmailContent {
  return {
    subject: 'Your WorkedWith payment didn\'t go through',
    preheader: 'We\'ll try again automatically. Here\'s the quickest fix.',
    heading: 'Your payment didn\'t go through',
    paragraphs: [
      'We couldn\'t take this month\'s £19.99. We\'ll try again automatically over the next few days, so there may be nothing to do.',
      'If your card has changed, updating it now is the quickest fix. Your account carries on as normal while we retry.',
    ],
    button: { label: 'Update your card', url: TRADE_LINKS.plan },
  }
}

export function planCancelledEmail(p: { endsOn: string }): EmailContent {
  return {
    subject: 'Your plan is cancelled',
    preheader: `Everything keeps working until ${p.endsOn}.`,
    heading: 'Your plan is cancelled',
    paragraphs: [
      `You won't be charged again, and everything keeps working until ${p.endsOn}.`,
      'After that, your profile comes out of the directory and you can\'t send new quotes. Clients can still pay invoices you\'ve already sent, and you keep every job, invoice and review. Restart any time and you pick up where you left off.',
      'If you\'ve got a minute, reply and tell us why. It helps.',
    ],
    button: { label: 'Manage your plan', url: TRADE_LINKS.plan },
  }
}

// Free access: admin grants only

export function freeAccessStartedEmail(p: { endsOn: string }): EmailContent {
  return {
    subject: `WorkedWith is free for you until ${p.endsOn}`,
    preheader: 'Everything included, no card needed.',
    heading: `Free until ${p.endsOn}`,
    paragraphs: [
      `Good news. Your account is free until ${p.endsOn}, with everything included and no card needed. To keep going after that, add a card any time. It's £19.99 a month.`,
    ],
    button: { label: 'See your plan', url: TRADE_LINKS.plan },
  }
}

export function freeAccessEndingEmail(p: { endsOn: string; daysLeft: 14 | 3 }): EmailContent {
  return {
    subject: p.daysLeft === 14 ? `Your free access ends on ${p.endsOn}` : '3 days left of your free access',
    preheader: 'Add a card before then and nothing changes.',
    heading: p.daysLeft === 14 ? `Your free access ends on ${p.endsOn}` : '3 days left of your free access',
    paragraphs: [
      `Your free access ends on ${p.endsOn}. Add a card before then and nothing changes. If you don't, your profile comes out of the directory and you can't send new quotes. Your jobs, invoices and reviews stay put.`,
    ],
    button: { label: 'Add a card', url: TRADE_LINKS.plan },
  }
}

export function freeAccessEndedEmail(p: { endsOn: string }): EmailContent {
  return {
    subject: 'Your free access has ended',
    preheader: 'Nothing\'s been deleted. Add a card to pick up where you left off.',
    heading: 'Your free access has ended',
    paragraphs: [
      `Your free access ended on ${p.endsOn}, so your account is paused. Nothing's been deleted, and clients can still pay what you've already sent. Add a card and you're straight back where you left off.`,
    ],
    button: { label: 'Add a card', url: TRADE_LINKS.plan },
  }
}
