import { APP_URL } from '@/lib/app-url'
import { jobLabel, aJobLabel } from '@/lib/trade-types'
import type { EmailContent } from '@/lib/email/layout'

/**
 * Every email WorkedWith sends. Edit wording here only.
 * House rules: plain English, UK spelling, no dashes or hyphens in prose,
 * one button, first line is the point.
 */

export const REVIEW_RULE =
  'Neither review is shown until you have both submitted, or 7 days have passed, whichever comes first. Then they go live.'

const job = (id: string) => `${APP_URL}/jobs/${id}`

// ── Job logging and confirmation ───────────────────────────────

export function jobToConfirmExisting(p: {
  tradeName: string
  jobType: string
  postcode: string
  token: string
}): EmailContent {
  return {
    subject: `${p.tradeName} has logged a job with you`,
    preheader: `Confirm the ${jobLabel(p.jobType)}. It takes a few seconds.`,
    heading: `Confirm your ${jobLabel(p.jobType)}`,
    paragraphs: [
      `**${p.tradeName}** has logged an upcoming ${jobLabel(p.jobType)} at ${p.postcode} and asked you to confirm it. It takes a few seconds.`,
      `When the work is done you will each review the other. ${REVIEW_RULE}`,
    ],
    button: { label: 'Confirm the job', url: `${APP_URL}/jobs/confirm/${p.token}` },
    small: ['Not expecting this? Ignore it and nothing happens. The invite expires in 7 days.'],
  }
}

export function jobInviteNewClient(p: {
  tradeName: string
  jobType: string
  district: string
  token: string
}): EmailContent {
  return {
    subject: `${p.tradeName} has logged a job with you on WorkedWith`,
    preheader: 'Free for clients, always. Confirm the job to continue.',
    heading: `${p.tradeName} is working with you through WorkedWith`,
    paragraphs: [
      `**${p.tradeName}** has invited you to WorkedWith because they have an upcoming ${jobLabel(p.jobType)} in ${p.district} for you to confirm.`,
      `${p.tradeName} is on WorkedWith, where tradespeople build a record of reviews from confirmed jobs, so they take care to protect their reputation. It is free for clients, always.`,
      'Confirm the job and, when the work is done, you will each review the other. Neither review shows until both are in.',
    ],
    button: { label: 'See the job and confirm', url: `${APP_URL}/invite/job/${p.token}` },
    small: ['The invite expires in 7 days.'],
    stranger: { why: `${p.tradeName} entered your email address. We have not used it for anything else.` },
  }
}

export function pastJobExisting(p: {
  callerName: string
  jobType: string
  period: string
  token: string
}): EmailContent {
  return {
    subject: `${p.callerName} has added a past job with you`,
    preheader: 'Confirm it and you can each leave a review.',
    heading: 'Confirm a past job',
    paragraphs: [
      `**${p.callerName}** says you worked together on ${aJobLabel(p.jobType)} in ${p.period}. If that is right, confirm it and you can each leave a review.`,
      REVIEW_RULE,
    ],
    button: { label: 'Confirm the past job', url: `${APP_URL}/jobs/confirm/${p.token}` },
    small: ['Not you, or not right? Ignore this and nothing happens. The invite expires in 14 days.'],
  }
}

export function pastJobNew(p: {
  callerName: string
  jobType: string
  period: string
  token: string
}): EmailContent {
  return {
    subject: `${p.callerName} has added a past job with you on WorkedWith`,
    preheader: 'Free to join. Confirm the job to leave a review.',
    heading: `${p.callerName} says you worked together`,
    paragraphs: [
      `**${p.callerName}** logged ${aJobLabel(p.jobType)} from ${p.period} and gave us your email address so you can confirm it.`,
      'WorkedWith is where tradespeople and clients review each other, so both have a reputation to protect. It is free for clients, always.',
    ],
    button: { label: 'See the job and confirm', url: `${APP_URL}/invite/job/${p.token}` },
    small: ['The invite expires in 14 days.'],
    stranger: { why: `${p.callerName} entered your email address. We have not used it for anything else.` },
  }
}

export function jobConfirmed(p: {
  clientName: string
  jobType: string
  postcode: string
  jobId: string
}): EmailContent {
  return {
    subject: `${p.clientName} has confirmed your job`,
    heading: 'Job confirmed',
    paragraphs: [
      `**${p.clientName}** has confirmed your ${jobLabel(p.jobType)} at ${p.postcode}.`,
      'When the work is finished, mark it complete and you will both be asked for a review.',
    ],
    button: { label: 'View the job', url: job(p.jobId) },
  }
}

export function pastJobConfirmed(p: {
  otherName: string
  jobType: string
  period: string
  jobId: string
}): EmailContent {
  return {
    subject: `${p.otherName} has confirmed your past job`,
    heading: 'Leave your review',
    paragraphs: [
      `**${p.otherName}** confirmed your ${jobLabel(p.jobType)} from ${p.period}. You can both leave a review now.`,
      REVIEW_RULE,
    ],
    button: { label: 'Leave your review', url: `${job(p.jobId)}/review` },
  }
}

export function jobCancelled(p: { otherName: string; jobType: string; jobId: string }): EmailContent {
  return {
    subject: `Your ${jobLabel(p.jobType)} with ${p.otherName} was cancelled`,
    heading: 'Job cancelled',
    paragraphs: [
      `**${p.otherName}** has cancelled the ${jobLabel(p.jobType)} you had logged together.`,
      'No reviews are created for a cancelled job. If this is a mistake, log the job again.',
    ],
    button: { label: 'View the job', url: job(p.jobId) },
  }
}

// ── Reviews ────────────────────────────────────────────────────

export function reviewSaved(p: { otherName: string; goesLiveOn: string; jobId: string }): EmailContent {
  return {
    subject: `Your review of ${p.otherName} is saved`,
    heading: 'Review saved',
    paragraphs: [
      `Your review is saved, and nobody can see it yet. It goes live alongside ${p.otherName}'s as soon as they submit theirs.`,
      `If they have not by ${p.goesLiveOn}, yours goes live on its own.`,
    ],
    button: { label: 'View the job', url: job(p.jobId) },
  }
}

export function reviewWaitingOnYou(p: {
  reviewerName: string
  jobType: string
  goesLiveOn: string
  jobId: string
}): EmailContent {
  return {
    subject: `${p.reviewerName} has reviewed your job`,
    preheader: 'You cannot see it yet. Leave yours and both go live together.',
    heading: 'Have your say',
    paragraphs: [
      `**${p.reviewerName}** has left a review of your ${jobLabel(p.jobType)}. You cannot see it yet.`,
      `Leave yours and both reviews go live together straight away. If you do not, theirs goes live on ${p.goesLiveOn}.`,
    ],
    button: { label: 'Leave your review', url: `${APP_URL}/jobs/${p.jobId}/review` },
  }
}

export function reviewReminder(p: {
  otherName: string
  jobType: string
  daysLeft: number
  goesLiveOn: string
  jobId: string
}): EmailContent {
  return {
    subject: `${p.daysLeft} days left to review ${p.otherName}`,
    heading: 'Your review is still to do',
    paragraphs: [
      `You have not yet reviewed ${p.otherName} for the ${jobLabel(p.jobType)}. You have ${p.daysLeft} days left.`,
      `Reviews stay hidden until you have both submitted, or until ${p.goesLiveOn}. After that, anything already submitted goes live without yours.`,
    ],
    button: { label: 'Leave your review', url: `${APP_URL}/jobs/${p.jobId}/review` },
  }
}

export function bothReviewsLive(p: { otherName: string; jobType: string; jobId: string }): EmailContent {
  return {
    subject: `Both reviews are live: see what ${p.otherName} said`,
    heading: 'Your reviews are live',
    paragraphs: [
      `You and **${p.otherName}** have both reviewed the ${jobLabel(p.jobType)}, and the reviews are now public. See what they said about you.`,
    ],
    button: { label: 'View the reviews', url: job(p.jobId) },
  }
}

export function yourReviewLive(p: { otherName: string; jobId: string }): EmailContent {
  return {
    subject: `Your review of ${p.otherName} is live`,
    heading: 'Your review is live',
    paragraphs: [
      `${p.otherName} did not submit a review within 7 days, so yours has been published on their profile.`,
    ],
    button: { label: 'View the job', url: job(p.jobId) },
  }
}

export function theirReviewLive(p: {
  reviewerName: string
  jobType: string
  jobId: string
  canReviewUntil?: string | null
}): EmailContent {
  return {
    subject: `${p.reviewerName}'s review of you is live`,
    heading: 'A review of you has gone live',
    paragraphs: [
      `**${p.reviewerName}** reviewed your ${jobLabel(p.jobType)}. You did not submit one within 7 days, so their review is now on your profile.`,
      p.canReviewUntil
        ? `You can still add your own review until ${p.canReviewUntil}.`
        : 'You can no longer add a review for this job.',
      'If you think their review is wrong or unfair, you can dispute it from the job page within 14 days.',
    ],
    button: { label: 'View the review', url: job(p.jobId) },
  }
}

// ── Disputes ───────────────────────────────────────────────────

export function disputeRaised(p: { raiserName: string; deadline: string; reviewId: string }): EmailContent {
  return {
    subject: `${p.raiserName} has disputed your review`,
    heading: 'A dispute has been raised',
    paragraphs: [
      `**${p.raiserName}** has raised a dispute about the review you left for them.`,
      `You have until ${p.deadline} to send your side. We will then look at both and decide within 21 days. The review stays visible with an "Under dispute" label in the meantime.`,
      'If you do not respond, we will decide using what we have.',
    ],
    button: { label: 'Send your evidence', url: `${APP_URL}/reviews/${p.reviewId}/dispute/evidence` },
  }
}

export type DisputeOutcome = 'kept as published' | 'removed' | 'amended'

export function disputeDecidedRaiser(p: { name: string; outcome: DisputeOutcome; jobId?: string }): EmailContent {
  return {
    subject: 'Your dispute has been decided',
    heading: 'Your dispute has been decided',
    paragraphs: [
      `Hi ${p.name},`,
      `We have looked at both sides of your dispute. The review has been ${p.outcome}.`,
      'If you have questions about the decision, reply to this email.',
    ],
    button: p.jobId ? { label: 'View the job', url: job(p.jobId) } : undefined,
  }
}

export function disputeDecidedAuthor(p: {
  name: string
  raiserName: string
  outcome: DisputeOutcome
  jobId?: string
}): EmailContent {
  return {
    subject: 'A dispute about your review has been decided',
    heading: 'A dispute has been decided',
    paragraphs: [
      `Hi ${p.name},`,
      `${p.raiserName} disputed the review you left for them. We have looked at both sides. The review has been ${p.outcome}.`,
      'If you have questions about the decision, reply to this email.',
    ],
    button: p.jobId ? { label: 'View the job', url: job(p.jobId) } : undefined,
  }
}

// ── Identity checks ────────────────────────────────────────────

export function idSelfieLink(p: { name: string }): EmailContent {
  return {
    subject: 'Finish your ID check on your phone',
    heading: 'One more step',
    paragraphs: [
      `Hi ${p.name}, we have your ID document. The last step is a quick selfie, and it has to be taken on a phone.`,
      'Open this link on your phone, sign in, and take a quick selfie. It takes about a minute.',
    ],
    button: { label: 'Take my selfie', url: `${APP_URL}/verify/identity` },
  }
}

export function idReminder(p: { name: string }): EmailContent {
  return {
    subject: 'Clients choose trades they can check',
    heading: 'Get your ID verified',
    paragraphs: [
      `Hi ${p.name}, you have not verified your ID yet.`,
      'Clients are more likely to choose a trade with a verified ID. You get a green tag on your profile and in search results.',
      'It takes a few minutes. Send a photo of a driving licence or passport, then take a quick selfie on your phone, so we know the ID is yours. We check both, usually within 1 to 2 working days, and delete them straight after. Clients never see them.',
    ],
    button: { label: 'Verify my ID', url: `${APP_URL}/verify/identity` },
  }
}

export function idVerified(p: { name: string; isTrade: boolean }): EmailContent {
  return {
    subject: 'Your identity is verified',
    heading: 'You are verified',
    paragraphs: [
      `Hi ${p.name}, your ID has been checked and approved.`,
      p.isTrade
        ? 'Your profile now shows the Verified badge, which helps clients trust you before they get in touch.'
        : 'Your profile now shows the Verified badge, so tradespeople can see you are who you say you are.',
      'We have deleted the photo of your ID. We only keep a record that it was checked.',
    ],
    button: { label: 'Go to your dashboard', url: `${APP_URL}/dashboard` },
  }
}

export function idNotVerified(p: { name: string; reason: string }): EmailContent {
  return {
    subject: 'We could not verify your ID',
    heading: 'We could not verify your ID',
    paragraphs: [
      `Hi ${p.name}, we could not verify your identity this time.`,
      'You can upload a new photo and try again.',
    ],
    quote: { label: 'Reason', text: p.reason },
    button: { label: 'Try again', url: `${APP_URL}/verify/identity` },
    small: ['Need help? Reply to this email.'],
  }
}

// ── Invitations ────────────────────────────────────────────────

export function tradeInviteFromClient(p: {
  callerName: string
  jobType: string
  jobDate: string
  claimUrl: string
  days: number
}): EmailContent {
  return {
    subject: `${p.callerName} has logged a job with you on WorkedWith`,
    preheader: 'Claim it and you will each review the other.',
    heading: `${p.callerName} says you did a job for them`,
    paragraphs: [
      `**${p.callerName}** logged ${aJobLabel(p.jobType)} from ${p.jobDate} and gave us your contact details. WorkedWith is the directory for tradespeople who want to stand out from the noise.`,
      'If that is right, claim it and you will each review the other. The job then shows as confirmed by both sides on your own free profile, and you can **check a client\'s record before you take the next job on**. Nothing is published unless you claim it.',
    ],
    button: { label: 'See the job and claim it', url: p.claimUrl },
    small: [`The invite expires in ${p.days} days.`],
    stranger: { why: `${p.callerName} entered your details.` },
  }
}

export function inviteClaimed(p: {
  tradeName: string
  jobType: string
  jobDate: string
  jobId: string
}): EmailContent {
  return {
    subject: `${p.tradeName} has claimed your job`,
    heading: 'Your job has been claimed',
    paragraphs: [
      `**${p.tradeName}** has claimed the ${jobLabel(p.jobType)} you logged for ${p.jobDate}. You can now each leave a review.`,
      REVIEW_RULE,
    ],
    button: { label: 'Leave your review', url: `${job(p.jobId)}/review` },
  }
}

export function teamInvite(p: {
  inviterName: string | null
  orgName: string
  role: 'admin' | 'member'
  token: string
}): EmailContent {
  const who = p.inviterName ? p.inviterName : p.orgName
  return {
    subject: `${who} has invited you to ${p.orgName} on WorkedWith`,
    heading: `Join ${p.orgName} on WorkedWith`,
    paragraphs: [
      `**${who}** has invited you to join ${p.orgName}'s WorkedWith account as ${p.role === 'admin' ? 'an admin' : 'a member'}.`,
      'Accept to start working on the account. It is free.',
    ],
    button: { label: 'Accept the invitation', url: `${APP_URL}/invite/accept/${p.token}` },
    small: ['The invitation expires in 7 days.'],
    stranger: { why: `${who} entered your email address to invite you.` },
  }
}

// ── Account and billing ────────────────────────────────────────

export function welcomeTrade(): EmailContent {
  return {
    subject: 'Welcome to WorkedWith: your 30 day free trial has started',
    heading: 'Welcome to WorkedWith',
    paragraphs: [
      'Your 30 day free trial has started. Everything is included and there is no card to add yet.',
      'To get paid through WorkedWith:',
      '1. Finish your profile and add your business email.',
      '2. Add the bank details clients should pay, and connect your bank so invoices mark themselves paid.',
      '3. Connect Xero, QuickBooks, FreeAgent or Sage if you use them.',
      '4. Send your first quote, from your phone or your desktop.',
      'Every job you run through WorkedWith builds your reputation, and you can check a client\u2019s record before you quote.',
    ],
    button: { label: 'Set up getting paid', url: `${APP_URL}/profile/getting-paid` },
  }
}


export function welcomeClient(p: { username: string }): EmailContent {
  return {
    subject: 'Welcome to WorkedWith. Keep your username safe',
    heading: 'Welcome to WorkedWith',
    paragraphs: [
      'Your account is ready, and it is free for clients, always.',
      `Your username is **${p.username}**. Keep hold of it. Give it to a tradesperson before a job and they can look you up and see your record. You can find it any time on your dashboard.`,
      'Tradespeople on WorkedWith are the ones keen to impress and protect their reputation, so ask whoever you hire to log the job here. After each job you and the tradesperson review each other, and neither review shows until both are in.',
    ],
    button: { label: 'Go to your dashboard', url: `${APP_URL}/dashboard` },
  }
}

export function planStarted(p: { trialEnds?: string | null }): EmailContent {
  return {
    subject: 'Your WorkedWith plan is set up',
    heading: 'Thanks, your plan is set up',
    paragraphs: [
      p.trialEnds
        ? `Your card is saved. Your free trial runs until ${p.trialEnds} and the first £19.99 is taken after that.`
        : 'Your plan is active and your first payment of £19.99 has been taken.',
      'You can cancel at any time from your plan page.',
    ],
    button: { label: 'Manage your plan', url: `${APP_URL}/subscription` },
  }
}

export function planCancelled(p: { endsOn: string }): EmailContent {
  return {
    subject: 'Your WorkedWith plan has been cancelled',
    heading: 'Your plan is cancelled',
    paragraphs: [
      `Your plan stays active until ${p.endsOn}. After that you can't send new quotes, your listing is hidden and chasing stops.`,
      'Clients can still pay invoices you have already sent, and you keep every job, invoice and review. You can restart any time.',
    ],
    button: { label: 'Manage your plan', url: `${APP_URL}/subscription` },
  }
}

export function paymentFailed(): EmailContent {
  return {
    subject: 'We could not take your WorkedWith payment',
    heading: 'Your payment did not go through',
    paragraphs: [
      'We will try again automatically, so you may not need to do anything. Updating your card now is the quickest fix.',
      'Your plan stays active while we retry. If it keeps failing, your plan ends. You keep every job, invoice and review.',
    ],
    button: { label: 'Update your card', url: `${APP_URL}/subscription` },
  }
}

export function accountDeleted(): EmailContent {
  return {
    subject: 'Your WorkedWith account has been deleted',
    heading: 'Your account has been deleted',
    paragraphs: [
      'Your WorkedWith account is closed and your personal details are removed.',
      'Reviews you left stay on the other person\'s profile, with your name taken off. If you did not ask for this, reply to this email straight away.',
    ],
  }
}

// ── Alerts to us ───────────────────────────────────────────────

export function adminPhotoReported(p: { where: string; reason: string }): EmailContent {
  return {
    subject: 'Photo reported',
    heading: 'Photo reported',
    internal: true,
    paragraphs: [
      `A visitor reported a photo on a ${p.where}.`,
      p.reason ? `Reason given: ${p.reason}` : 'No reason given.',
    ],
    button: { label: 'Review in admin', url: `${APP_URL}/admin/flags` },
  }
}

export function adminIncorrectClaim(p: { reportedBy: string; inviteId: string; jobId: string }): EmailContent {
  return {
    subject: 'Incorrect claim reported',
    heading: 'Incorrect claim reported',
    internal: true,
    paragraphs: [
      `Reported by: ${p.reportedBy}.`,
      `Pending invite: ${p.inviteId}. Job: ${p.jobId}.`,
    ],
    button: { label: 'Review in admin', url: `${APP_URL}/admin/pending-invites` },
  }
}

export function adminIdSubmitted(p: { name: string; email: string }): EmailContent {
  return {
    subject: 'ID check waiting in the queue',
    heading: 'New ID check',
    internal: true,
    paragraphs: [`${p.name} (${p.email}) has submitted an ID document and a selfie for review.`],
    button: { label: 'Open the queue', url: `${APP_URL}/admin/verification` },
  }
}

// ── Seeded profile outreach ────────────────────────────────────

export type SeededDay = 'day0' | 'day3' | 'day7' | 'day14'

export function seededOutreach(p: {
  day: SeededDay
  name: string
  source: string
  hasBio?: boolean
  sentOn: string
  removesOn: string
  claimUrl: string
  removeUrl: string
}): EmailContent {
  const stranger = {
    why: `We set up this page using your business details from ${p.source}. It shows only your business name, your trade, the areas you cover${p.hasBio ? ', the description from your own public page' : ''} and your public email address.`,
    removeUrl: p.removeUrl,
  }
  const button = { label: 'Claim your page', url: p.claimUrl }

  switch (p.day) {
    case 'day0':
      return {
        subject: `A free WorkedWith page for ${p.name}`,
        preheader: 'Good work deserves a reputation that follows you.',
        heading: `${p.name} is on WorkedWith`,
        paragraphs: [
          'Hello,',
          '**Good work deserves a reputation that follows you.**',
          `We have set up an unclaimed page for **${p.name}** on WorkedWith, where clients and tradespeople review each other after every job.`,
          'Claim it and you can **check a client\'s record before you take the job on**, and build a reputation from jobs both sides have confirmed.',
          'It takes a couple of minutes, at no cost.',
        ],
        button,
        small: [`If nobody claims it, the page is removed on ${p.removesOn}.`],
        stranger,
      }
    case 'day3':
      return {
        subject: `Trust should work both ways, ${p.name}`,
        heading: 'Trust should work both ways',
        paragraphs: [
          `On ${p.sentOn} we set up a free page for **${p.name}** on WorkedWith. It is still unclaimed.`,
          'Clients can check up on tradespeople everywhere. On WorkedWith, you can check up on clients too. **Before your next job, see what other tradespeople say about working with that client**, so late payers and difficult customers are easier to spot before they cost you.',
          'If you do not want the page, there is nothing to do.',
        ],
        button,
        small: [`If nobody claims it, the page is removed on ${p.removesOn}.`],
        stranger,
      }
    case 'day7':
      return {
        subject: `Your WorkedWith page for ${p.name} is removed on ${p.removesOn}`,
        heading: `Your page is removed on ${p.removesOn}`,
        paragraphs: [
          `The free page for **${p.name}** has not been claimed, so it will be removed on ${p.removesOn}.`,
          'Claim it and clients searching for your trade and area can find you, on any plan. Add your past jobs and collect reviews from jobs both sides have confirmed, so your best work builds a reputation that stays with you.',
        ],
        button,
        stranger,
      }
    case 'day14':
    default:
      return {
        subject: `Last message about your WorkedWith page for ${p.name}`,
        heading: 'This is our last message',
        paragraphs: [
          `This is our last message about the page for **${p.name}**. If WorkedWith is not for you, do nothing and it is removed on ${p.removesOn}.`,
          'If you would like to build a reputation and check who you are working for, claim it before then.',
        ],
        button,
        stranger,
      }
  }
}

// ── Admin plan grants ──────────────────────────────────────────

export function grantStarted(p: { plan: string; endsOn: string }): EmailContent {
  return {
    subject: `You've got WorkedWith free until ${p.endsOn}`,
    preheader: 'Nothing to pay and no card needed.',
    heading: `WorkedWith is free for you until ${p.endsOn}`,
    paragraphs: [
      `Good news. We've given your account ${p.plan} free until ${p.endsOn}. There's nothing to pay and no card needed.`,
      'Every feature is included: quotes, invoices, automatic chasing, your directory listing and client records.',
      `If you'd like to keep it after ${p.endsOn}, add a card any time from your plan page. It's £19.99 a month.`,
    ],
    button: { label: 'See your plan', url: `${APP_URL}/subscription` },
  }
}

export function grantEnding(p: { plan: string; endsOn: string; daysLeft: 14 | 3; benefits: string[] }): EmailContent {
  return {
    subject: p.daysLeft === 3
      ? '3 days left of your free WorkedWith access'
      : `Your free WorkedWith access ends on ${p.endsOn}`,
    heading: p.daysLeft === 3 ? '3 days left of your free access' : `Your free access ends on ${p.endsOn}`,
    paragraphs: [
      `Your free access to ${p.plan} ends on ${p.endsOn}. Your reviews, jobs and invoices stay exactly as they are.`,
      `To keep ${p.benefits.join(', ')}, add a card before then. It's £19.99 a month.`,
    ],
    button: { label: 'Add a card', url: `${APP_URL}/subscription` },
  }
}

export function grantEnded(p: { plan: string }): EmailContent {
  return {
    subject: 'Your free WorkedWith access has ended',
    heading: 'Your free access has ended',
    paragraphs: [
      `Your free access to ${p.plan} has ended. Your reviews, jobs and invoices are all still there, and clients can still pay invoices you've already sent.`,
      "To send new quotes and stay listed in the directory, add a card. It's £19.99 a month.",
    ],
    button: { label: 'Add a card', url: `${APP_URL}/subscription` },
  }
}

// ── Boosted Districts ──────────────────────────────────────────

export function boostSlotFree(p: { district: string; tradeType: string }): EmailContent {
  return {
    subject: `A Boosted slot is free in ${p.district}`,
    heading: `A Boosted slot is free in ${p.district}`,
    paragraphs: [
      `You asked us to tell you when a Boosted slot for ${p.tradeType} came up in ${p.district}. One just has.`,
      'Slots go to whoever boosts first. It is £10 a month and you can stop at any time.',
    ],
    button: { label: 'Boost now', url: `${APP_URL}/profile/areas` },
  }
}

// ── Bank connection (PRD 9) ────────────────────────────────────

export function bankConnectionReconfirm(): EmailContent {
  return {
    subject: 'Reconfirm your bank connection',
    heading: 'Reconfirm your bank connection',
    paragraphs: [
      'Banks ask you to reconfirm read access every 90 days. Yours is due in the next week.',
      'It takes one tap. Until then, invoices keep marking themselves paid as normal.',
    ],
    button: { label: 'Reconfirm', url: `${APP_URL}/profile/getting-paid` },
  }
}

export function bankConnectionLapsed(): EmailContent {
  return {
    subject: 'Your bank connection has lapsed',
    heading: 'Automatic matching is paused',
    paragraphs: [
      'Your bank connection was not reconfirmed, so WorkedWith can no longer see incoming payments.',
      'Everything else still works and you can mark payments as received yourself. Reconnect any time to switch matching back on.',
    ],
    button: { label: 'Reconnect', url: `${APP_URL}/profile/getting-paid` },
  }
}

// ── Trial reminders (PRD 3: day 23, 28 and 30) ─────────────────

export function trialReminder(p: { day: 23 | 28 | 30; endsOn: string }): EmailContent {
  const ended = p.day === 30
  return {
    subject: ended ? 'Your WorkedWith trial ends today' : `Your WorkedWith trial ends on ${p.endsOn}`,
    heading: ended ? 'Your free trial ends today' : `Your free trial ends on ${p.endsOn}`,
    paragraphs: [
      ended
        ? 'Add a card today to keep sending quotes, chasing payments and appearing in the directory.'
        : `Your 30 day free trial ends on ${p.endsOn}. Add a card now and nothing changes.`,
      "It's £19.99 a month with everything included, and bank transfers from clients are always free.",
      "If you don't add a card, clients can still pay invoices you've already sent, and you can still mark payments and download your invoices.",
    ],
    button: { label: 'Add a card', url: `${APP_URL}/subscription` },
  }
}

// ── Declines and the evidence route ────────────────────────────

export function jobRequestDeclined(p: { name: string; jobType: string; notMe: boolean; requestId: string }): EmailContent {
  return {
    subject: `${p.name} has declined your job request`,
    heading: 'Your job request was declined',
    paragraphs: [
      `**${p.name}** has not confirmed the ${jobLabel(p.jobType)} you logged.${p.notMe ? ' They say they did not do this job, or it is not them.' : ''}`,
      'If the job did happen, you can send us proof, such as an invoice or a bank transfer, within 30 days and we will look at it.',
    ],
    button: { label: 'Send proof', url: `${APP_URL}/requests/${p.requestId}/evidence` },
  }
}

export function evidenceReceived(p: { requesterName: string; jobType: string; deadline: string; requestId: string }): EmailContent {
  return {
    subject: `${p.requesterName} has sent proof of a job with you`,
    heading: 'Proof of a job has been sent',
    paragraphs: [
      `**${p.requesterName}** says the ${jobLabel(p.jobType)} you declined did happen and has sent evidence.`,
      `You have until ${p.deadline} to give your side, or you can confirm the job now. WorkedWith will then decide within 21 days.`,
    ],
    button: { label: 'Give your side', url: `${APP_URL}/requests/${p.requestId}/evidence/respond` },
  }
}

export function evidenceDecision(p: { confirmed: boolean }): EmailContent {
  return {
    subject: 'We have decided on the job request',
    heading: 'We have decided',
    paragraphs: [
      'We have looked at both sides.',
      p.confirmed
        ? 'Decision: the job is confirmed and you can now each leave a review.'
        : 'Decision: the job request stays declined.',
      'If you have questions, reply to this email.',
    ],
    button: { label: 'Go to your dashboard', url: `${APP_URL}/dashboard` },
  }
}


// ── Jobs that end early ────────────────────────────────────────

export function jobEndedEarly(p: { name: string; jobType: string; jobId: string }): EmailContent {
  return {
    subject: `Your job with ${p.name} has been marked as ended early`,
    heading: 'Your job was marked as ended early',
    paragraphs: [
      `**${p.name}** has marked the ${jobLabel(p.jobType)} as ended early. You can both now leave a review.`,
      REVIEW_RULE,
      'If the job was actually finished, you can tell us within 7 days.',
    ],
    button: { label: 'Leave a review or say it was finished', url: `${job(p.jobId)}/status` },
  }
}

export function jobOutcomeDisputed(p: { name: string; jobType: string; jobId: string }): EmailContent {
  return {
    subject: `${p.name} says the job was finished`,
    heading: 'The other side says the job was finished',
    paragraphs: [
      `**${p.name}** says the ${jobLabel(p.jobType)} was finished, not ended early. It now shows as "Outcome disputed".`,
      'Your reviews stay open. Say what happened in your review.',
    ],
    button: { label: 'Leave your review', url: `${job(p.jobId)}/review` },
  }
}

export function jobStillGoing(p: { name: string; jobType: string; jobId: string }): EmailContent {
  return {
    subject: `Is your ${jobLabel(p.jobType)} still going?`,
    heading: 'Is this job still going?',
    paragraphs: [
      `Your job with **${p.name}** has been open for a while. Let us know where it's at so you can both leave a review when it's done.`,
      'You can say it is finished, that it ended early, or that it is still going.',
    ],
    button: { label: 'Update the job', url: `${job(p.jobId)}/status` },
  }
}

export function clientSaysFinished(p: { name: string; jobType: string; jobId: string }): EmailContent {
  return {
    subject: `${p.name} says the ${jobLabel(p.jobType)} is finished`,
    heading: 'Your client says the job is finished',
    paragraphs: [
      `**${p.name}** says the ${jobLabel(p.jobType)} is finished.`,
      'If you agree, mark it complete and you will both be asked for a review.',
    ],
    button: { label: 'View the job', url: job(p.jobId) },
  }
}


// ── Insurance tag ──────────────────────────────────────────────

export function insuranceApproved(): EmailContent {
  return {
    subject: 'Your Insured tag is live',
    heading: 'You are showing as insured',
    paragraphs: ['Your Insured tag is now live on your profile.'],
    button: { label: 'View your profile', url: `${APP_URL}/profile` },
  }
}

export function insuranceRejected(p: { reason: string }): EmailContent {
  return {
    subject: "We couldn't add your Insured tag",
    heading: "We couldn't add your Insured tag",
    paragraphs: ["We couldn't add your Insured tag. You can upload a new certificate any time."],
    quote: { label: 'Reason', text: p.reason },
    button: { label: 'Upload a new certificate', url: `${APP_URL}/profile/insurance` },
  }
}

export function insuranceExpiring(p: { date: string; daysLeft: number }): EmailContent {
  return {
    subject: `Your insurance on WorkedWith runs out in ${p.daysLeft} days`,
    heading: 'Keep your Insured tag',
    paragraphs: [
      `Your public liability insurance on WorkedWith runs out on ${p.date}. Upload your new certificate to keep your Insured tag.`,
    ],
    button: { label: 'Upload my new certificate', url: `${APP_URL}/profile/insurance` },
  }
}

export function adminInsuranceToCheck(p: { tradeName: string }): EmailContent {
  return {
    subject: `Insurance certificate to check: ${p.tradeName}`,
    heading: 'Insurance certificate to check',
    paragraphs: [`**${p.tradeName}** has uploaded a public liability certificate.`],
    button: { label: 'Open the insurance queue', url: `${APP_URL}/admin/insurance` },
  }
}


// ── Job links ──────────────────────────────────────────────────

export function jobLinkRequest(p: {
  clientName: string
  jobType: string
  when: string
  inProgress: boolean
  claimUrl: string
}): EmailContent {
  return {
    subject: `${p.clientName} says you did a job for them`,
    preheader: 'One tap to accept or decline.',
    heading: `${p.clientName} has logged a job with you`,
    paragraphs: [
      `**${p.clientName}** used your WorkedWith job link to log ${aJobLabel(p.jobType)}${p.inProgress ? ` that started in ${p.when}` : ` from ${p.when}`}.`,
      p.inProgress
        ? 'If that is right, accept it and the job shows as underway. When it is finished you will both be asked for a review.'
        : 'If that is right, accept it and you will each review the other.',
      'If you do not recognise the job, you can decline it.',
    ],
    button: { label: 'See the job', url: p.claimUrl },
  }
}

export function adminJobLinkBusy(p: { tradeName: string }): EmailContent {
  return {
    subject: `Job link busy: ${p.tradeName}`,
    heading: 'A job link hit its daily limit',
    paragraphs: [`**${p.tradeName}** has had 30 job link requests in 24 hours, so the link is showing "try again tomorrow". It could be a lot of real customers or someone abusing it.`],
    button: { label: 'Open admin', url: `${APP_URL}/admin` },
  }
}

export function adminWeeklyDigest(p: {
  districts: string[]
  searches: number
  prevSearches: number
  unique: number
  clicks: number
  gaps: { district: string; category: string; searches: number; trades: number }[]
}): EmailContent {
  const change = p.prevSearches === 0 ? (p.searches > 0 ? 'new this week' : 'no change') : `${p.searches >= p.prevSearches ? '+' : ''}${Math.round(((p.searches - p.prevSearches) / p.prevSearches) * 100)}% on the week before`
  const gapLines = p.gaps.length === 0
    ? ['No gaps this week.']
    : p.gaps.map(g => `${g.district} ${g.category}: ${g.searches} search${g.searches === 1 ? '' : 'es'}, ${g.trades} claimed trade${g.trades === 1 ? '' : 's'}`)
  return {
    subject: `Last week: ${p.searches} client searches in ${p.districts.join(' and ')}`,
    heading: 'Your weekly search report',
    paragraphs: [
      `**${p.districts.join(', ')}**, last 7 days: **${p.searches} searches** (${change}), **${p.unique} unique searchers**, **${p.clicks} contact clicks**.`,
      `Top gaps (searched for, fewer than 3 claimed trades):\n${gapLines.join('\n')}`,
    ],
    button: { label: 'Open search analytics', url: `${APP_URL}/admin/analytics` },
  }
}

export function reviewResponded(p: { responderName: string; response: string; jobId: string }): EmailContent {
  return {
    subject: `${p.responderName} has replied to your review`,
    heading: 'They have replied',
    paragraphs: [
      `**${p.responderName}** has replied to the review you left. Their reply is public, sits under your review, and cannot be changed.`,
      `"${p.response}"`,
    ],
    button: { label: 'View the job', url: job(p.jobId) },
  }
}
