import { APP_URL } from '@/lib/app-url'
import type { EmailContent } from '@/lib/email/layout'

/** Sent once, straight after someone joins the early access list. */
export function earlyAccessConfirmation(name: string): EmailContent {
  const first = name.trim().split(/\s+/)[0] || 'there'
  return {
    subject: "You're on the WorkedWith early access list",
    preheader: "We'll email you the day we open, with 30 days free.",
    heading: `Thanks ${first}, you're on the list`,
    paragraphs: [
      "WorkedWith opens soon. We'll email you the day it does, so you get in before everyone else.",
      "Here's what you'll be able to do:",
    ],
    list: [
      "**Know your client before you quote.** See how they've paid and treated other trades, before you commit your time.",
      "**Build a reputation from real jobs.** Every review comes from a paid job, and your clients get reviewed too.",
      "**Quote from your phone.** Your client accepts in their own account, so the price is on record.",
      "**Get extras approved before you start them.** No arguments about the bill at the end.",
      "**Get paid by bank transfer.** Straight into your account, at no extra cost to you or your client.",
      "**Stop chasing.** Reminders and late payment notices go out for you.",
    ],
    closing: [
      "It's £19.99 a month after a 30 day free trial, with no card needed to start. Your clients never pay a penny.",
      "Know another trade who'd want this? Forward them this email.",
      "Any questions, just reply. It comes straight to me.",
      "Adam, WorkedWith",
    ],
    button: { label: 'See how it works', url: `${APP_URL}/for-trades` },
    small: [
      "You're getting this because you joined the early access list at workedwith.co.uk. Reply and we'll take you off the list at any time.",
    ],
  }
}
