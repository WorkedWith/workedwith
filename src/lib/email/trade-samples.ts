import type { OutreachEmail } from '@/lib/email/outreach'
import type { EmailSample } from '@/lib/email/samples'
import { APP_URL } from '@/lib/app-url'
import * as v2 from '@/lib/email/trade-emails-v2'

export type NoteSample = { id: string; label: string; when: string; email: OutreachEmail }

const U = `${APP_URL}/tips-off/sample`
const NAME = 'Sam Hughes'

/** Notes from Adam, in the order a trade gets them, with every version. */
export function tradeNoteSamples(): NoteSample[] {
  const s = (id: string, label: string, when: string, email: OutreachEmail): NoteSample => ({ id, label, when, email })
  return [
    s('L1', 'Launch day, Altrincham or Hale', 'Sent from admin to the early access list', v2.launchDayNote({ name: NAME, founding: true })),
    s('L2', 'Launch day, everyone else', 'Sent from admin to the early access list', v2.launchDayNote({ name: NAME, founding: false })),
    s('L3', 'Finish setting up', 'A day after sign up with no profile, within 14 days', v2.finishSettingUpNote({ unsubscribeUrl: U, name: NAME })),
    s('L4', 'Welcome, founding offer', 'On creating the profile (always sent)', v2.welcomeNote({ unsubscribeUrl: U, name: NAME, freeUntil: '9th March', founding: true })),
    s('L5', 'Welcome, everyone else', 'On creating the profile (always sent)', v2.welcomeNote({ unsubscribeUrl: U, name: NAME, freeUntil: '8th January', founding: false })),
    s('L6', 'First quote nudge', 'Trial day 3, no quote sent', v2.firstQuoteNote({ unsubscribeUrl: U, name: NAME })),
    s('L7', 'How\'s it going, quoted and paid', 'Trial midpoint', v2.howsItGoingNote({ unsubscribeUrl: U, name: NAME, freeUntil: '8th January', quotes: 3, paid: 1 })),
    s('L8', 'How\'s it going, quoted, nothing paid yet', 'Trial midpoint', v2.howsItGoingNote({ unsubscribeUrl: U, name: NAME, freeUntil: '8th January', quotes: 1, paid: 0 })),
    s('L9', 'How\'s it going, no quotes', 'Trial midpoint', v2.howsItGoingNote({ unsubscribeUrl: U, name: NAME, freeUntil: '8th January', quotes: 0, paid: 0 })),
    s('L10', '7 days left, quoted and paid', '7 days before the trial ends, no card', v2.sevenDaysLeftNote({ unsubscribeUrl: U, name: NAME, freeUntil: '8th January', quotes: 4, paid: 2 })),
    s('L11', '7 days left, no quotes', '7 days before the trial ends, no card', v2.sevenDaysLeftNote({ unsubscribeUrl: U, name: NAME, freeUntil: '8th January', quotes: 0, paid: 0 })),
    s('L12', 'Free trial ended', '3 days after the trial ends, no card', v2.trialEndedNote({ unsubscribeUrl: U, name: NAME, freeUntil: '8th January' })),
  ]
}

/** Branded account emails for trades, in order. */
export const TRADE_ACCOUNT_SAMPLES: EmailSample[] = [
  { id: 'A1', group: 'Trade account emails', label: 'Now get paid (first ever accepted quote)', to: 'Trade', content: v2.nowGetPaidEmail({ client: 'Priya Shah', job: 'New consumer unit' }) },
  { id: 'A2', group: 'Trade account emails', label: 'First one paid (first ever job paid in full)', to: 'Trade', content: v2.firstOnePaidEmail({ client: 'Priya Shah', job: 'New consumer unit', jobId: 'sample' }) },
  { id: 'A3', group: 'Trade account emails', label: 'Last day of the free trial (07:00 on the end day)', to: 'Trade in trial, no card', content: v2.lastDayEmail() },
  { id: 'A4', group: 'Trade account emails', label: 'Card added, still in the trial', to: 'Trade', content: v2.cardAddedEmail({ freeUntil: '8th January' }) },
  { id: 'A5', group: 'Trade account emails', label: 'Card added, after the trial', to: 'Trade', content: v2.cardAddedEmail({ freeUntil: null }) },
  { id: 'A6', group: 'Trade account emails', label: 'Payment failed', to: 'Trade', content: v2.paymentFailedEmail() },
  { id: 'A7', group: 'Trade account emails', label: 'Plan cancelled', to: 'Trade', content: v2.planCancelledEmail({ endsOn: '8th January' }) },
  { id: 'A8', group: 'Free access (admin grants)', label: 'Free access started', to: 'Trade', content: v2.freeAccessStartedEmail({ endsOn: '27th April' }) },
  { id: 'A9', group: 'Free access (admin grants)', label: 'Free access ends in 14 days', to: 'Trade', content: v2.freeAccessEndingEmail({ endsOn: '27th April', daysLeft: 14 }) },
  { id: 'A10', group: 'Free access (admin grants)', label: 'Free access ends in 3 days', to: 'Trade', content: v2.freeAccessEndingEmail({ endsOn: '27th April', daysLeft: 3 }) },
  { id: 'A11', group: 'Free access (admin grants)', label: 'Free access ended', to: 'Trade', content: v2.freeAccessEndedEmail({ endsOn: '27th April' }) },
]
