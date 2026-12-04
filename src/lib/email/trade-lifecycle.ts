import { APP_URL } from '@/lib/app-url'
import type { EmailContent } from '@/lib/email/layout'

const first = (name: string) => name.trim().split(/\s+/)[0] || 'there'

/** Signed up, confirmed their email, but never finished their trade profile. Sent once, a day later. */
export function signupNudgeEmail(p: { name: string }): EmailContent {
  return {
    subject: 'Finish setting up WorkedWith',
    preheader: 'About two minutes, then your free trial starts.',
    heading: `You're nearly there, ${first(p.name)}`,
    paragraphs: [
      "You started signing up to WorkedWith but didn't finish your profile.",
      'It takes about two minutes: your trades, your business name and where you work. Then your 30 day free trial starts, with no card needed.',
    ],
    button: { label: 'Finish setting up', url: `${APP_URL}/sign-in` },
    small: ['If you meant to stop, ignore this. We will not send it again.'],
  }
}

/** Profile created: the trial has started. */
export function welcomeTradeEmail(p: { name: string; trialEnds: string }): EmailContent {
  return {
    subject: 'Welcome to WorkedWith: your 30 day free trial has started',
    preheader: `Everything is included until ${p.trialEnds}. No card needed.`,
    heading: `Welcome, ${first(p.name)}`,
    paragraphs: [
      `Your free trial runs until **${p.trialEnds}**. Everything is included and there is no card to add yet.`,
      'A good place to start:',
    ],
    list: [
      "**Build your profile.** Your business name, the areas you cover and a few lines about your work. It's what clients see when they look you up.",
      "**Look up a client before you quote.** Enter their email or mobile to see how they've treated other trades.",
      '**Send your first quote** from your phone. Your client accepts in their own account, so the price is on record.',
    ],
    closing: [
      "Before your first quote goes out, we'll ask which account your clients should pay into. It only appears on your own quotes and invoices.",
      'Every paid job builds your reputation on WorkedWith, and your clients get reviewed too.',
    ],
    button: { label: 'Send your first quote', url: `${APP_URL}/quotes/new` },
  }
}

/** Day 3 of the trial and no quote sent yet. */
export function firstQuoteNudgeEmail(p: { name: string }): EmailContent {
  return {
    subject: 'Send your first quote in two minutes',
    preheader: 'Pick a job you are pricing this week.',
    heading: `Ready for your first quote, ${first(p.name)}?`,
    paragraphs: [
      "You haven't sent a quote yet. The quickest way to see how WorkedWith works is to send a real one.",
      'Pick a job you are pricing this week. Add the client, add your items, and tap Send. Your client gets a text and an email, and accepts in their own account.',
      "Done a call out already? Tick **The work is already done** and your client confirms it and pays in one go.",
    ],
    button: { label: 'Start a quote', url: `${APP_URL}/quotes/new` },
    small: ['Stuck on anything? Reply to this email and we will help.'],
  }
}

/** Halfway through the trial: a personal note asking for feedback. */
export function trialHalfwayEmail(p: { name: string; trialEnds: string; quotesSent: number; paidJobs: number }): EmailContent {
  const progress = p.quotesSent > 0
    ? `So far you've sent ${p.quotesSent} quote${p.quotesSent === 1 ? '' : 's'}${p.paidJobs > 0 ? ` and been paid for ${p.paidJobs} job${p.paidJobs === 1 ? '' : 's'}` : ''}.`
    : "You haven't sent a quote yet, so if something is getting in the way I'd really like to know."
  return {
    subject: "How's WorkedWith going?",
    preheader: 'Halfway through your free trial. Just reply.',
    heading: `Halfway through your trial, ${first(p.name)}`,
    paragraphs: [
      "I'm Adam, and I built WorkedWith. You're halfway through your free trial, so I wanted to ask how it's going.",
      progress,
      "What's working, what's annoying, and what's missing? Just reply to this email. I read every one, and plenty of what's in WorkedWith came from trades telling me.",
      `Your trial runs until ${p.trialEnds}.`,
      'Thanks,',
      'Adam',
    ],
  }
}

/** The trial ended without a card. */
export function trialEndedEmail(p: { name: string; endedOn: string }): EmailContent {
  return {
    subject: 'Your WorkedWith trial has ended',
    preheader: 'Everything is kept. Add a card to pick up where you left off.',
    heading: 'Your free trial has ended',
    paragraphs: [
      `Your trial ended on ${p.endedOn}. You can't send new quotes and your profile isn't showing in the directory.`,
      'Everything is kept: your jobs, invoices, reviews and client records. Add a card and you pick up exactly where you left off.',
      "It's £19.99 a month with everything included. Clients can still pay invoices you've already sent.",
    ],
    button: { label: 'Add a card', url: `${APP_URL}/subscription` },
    small: ['Decided WorkedWith is not for you? Reply and tell us why. It helps.'],
  }
}

/** Launch day, to everyone on the early access list. */
export function launchDayEmail(p: { name: string }): EmailContent {
  return {
    subject: 'WorkedWith is open',
    preheader: 'You asked to be first in. Your 30 day free trial is waiting.',
    heading: `WorkedWith is open, ${first(p.name)}`,
    paragraphs: [
      'You joined the early access list, so you are hearing first: you can sign up today.',
      "Know your client before you quote, get every price and extra approved on record, and get paid by bank. Every paid job builds your reputation, and your clients get reviewed too.",
      "It's free for 30 days with no card needed, then £19.99 a month.",
    ],
    button: { label: 'Sign up now', url: `${APP_URL}/join/trade` },
    small: ["You're getting this because you joined the early access list at workedwith.co.uk. Reply and we'll take you off the list."],
  }
}
