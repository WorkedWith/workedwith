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
    heading: 'Your review has been disputed',
    paragraphs: [
      `${p.raiserName} has disputed the review you left for them.`,
      `Send us your side by ${p.deadline}. We'll look at both and decide within 21 days. Until then, the review stays up with an "Under dispute" label.`,
      'If we don\'t hear from you, we\'ll decide on what we have.',
    ],
    button: { label: 'Send your side', url: `${APP_URL}/reviews/${p.reviewId}/dispute/evidence` },
  }
}

export type DisputeOutcome = 'kept as published' | 'removed' | 'amended'

export function disputeDecidedRaiser(p: { name: string; outcome: DisputeOutcome; jobId?: string }): EmailContent {
  return {
    subject: `Your dispute is decided: review ${p.outcome}`,
    heading: 'We\'ve decided your dispute',
    paragraphs: [
      `Hi ${p.name}, we've looked at both sides, and the review has been ${p.outcome}.`,
      'Any questions about the decision, just reply to this email.',
    ],
    button: p.jobId ? { label: 'See the job', url: job(p.jobId) } : undefined,
  }
}

export function disputeDecidedAuthor(p: {
  name: string
  raiserName: string
  outcome: DisputeOutcome
  jobId?: string
}): EmailContent {
  return {
    subject: `The dispute on your review is decided: ${p.outcome}`,
    heading: 'We\'ve decided the dispute',
    paragraphs: [
      `Hi ${p.name}, ${p.raiserName} disputed the review you left for them. We've looked at both sides, and the review has been ${p.outcome}.`,
      'Any questions about the decision, just reply to this email.',
    ],
    button: p.jobId ? { label: 'See the job', url: job(p.jobId) } : undefined,
  }
}

// ── Identity checks ────────────────────────────────────────────

export function idSelfieLink(p: { name: string }): EmailContent {
  return {
    subject: 'One selfie and your ID check is done',
    heading: 'Just the selfie to go',
    paragraphs: [
      `Hi ${p.name}, we've got your ID. The last step is a quick selfie, and it has to be taken on a phone.`,
      'Open this on your phone, sign in and take it. It takes about a minute.',
    ],
    button: { label: 'Take your selfie', url: `${APP_URL}/verify/identity` },
  }
}

export function idReminder(p: { name: string }): EmailContent {
  return {
    subject: 'Get the Verified badge on your profile',
    heading: 'Your ID isn\'t verified yet',
    paragraphs: [
      `Hi ${p.name}, clients are more likely to pick a trade they can check. Verify your ID and you get a green Verified badge on your profile and in search results.`,
      'It takes a few minutes: a photo of your driving licence or passport, then a quick selfie on your phone. We usually check them within 1 to 2 working days and delete them straight after. Clients never see them.',
    ],
    button: { label: 'Verify your ID', url: `${APP_URL}/verify/identity` },
  }
}

export function idVerified(p: { name: string; isTrade: boolean }): EmailContent {
  return {
    subject: 'You\'re verified',
    heading: 'You\'re verified',
    paragraphs: [
      p.isTrade
        ? `Hi ${p.name}, your ID is checked and your profile now shows the Verified badge. Clients can see you are who you say you are before they get in touch.`
        : `Hi ${p.name}, your ID is checked and your account now shows the Verified badge, so trades can see you are who you say you are.`,
      'We\'ve deleted the photos of your ID. All we keep is a record that it was checked.',
    ],
    button: { label: p.isTrade ? 'See your profile' : 'Go to your account', url: `${APP_URL}/${p.isTrade ? 'profile' : 'dashboard'}` },
  }
}

export function idNotVerified(p: { name: string; reason: string }): EmailContent {
  return {
    subject: 'We couldn\'t verify your ID this time',
    heading: 'We couldn\'t verify your ID',
    paragraphs: [`Hi ${p.name}, we couldn't verify your ID this time. Here's why, and you can try again whenever you're ready.`],
    quote: { label: 'Reason', text: p.reason },
    button: { label: 'Try again', url: `${APP_URL}/verify/identity` },
    small: ['Stuck? Just reply to this email.'],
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

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function welcomeClient(_p: { username: string }): EmailContent {
  return {
    subject: 'Welcome to WorkedWith',
    heading: 'Your account is ready',
    paragraphs: [
      'Your WorkedWith account is set up, and it\'s free for clients, always.',
      'When a trade quotes you through WorkedWith, the quote comes here. You can accept it, ask for changes or say no. You approve any extras before the work is done, and you pay by bank transfer straight to the trade, at no extra cost.',
      'Once the job\'s paid, you review each other. Neither review shows until you\'ve both written yours, so it\'s fair both ways.',
    ],
    button: { label: 'Go to your account', url: `${APP_URL}/dashboard` },
  }
}

export function accountDeleted(): EmailContent {
  return {
    subject: 'Your WorkedWith account is closed',
    heading: 'Your account is closed',
    paragraphs: [
      'Your WorkedWith account is closed and your personal details have been removed.',
      'Reviews you left stay up, with your name taken off.',
      'Didn\'t ask for this? Reply to this email straight away.',
    ],
  }
}

// ── Alerts to us ───────────────────────────────────────────────

export function adminPhotoReported(p: { where: string; reason: string }): EmailContent {
  return {
    subject: 'Photo reported',
    heading: 'Photo reported',
    internal: true,
    paragraphs: [`Someone reported a photo on a ${p.where}.`, p.reason ? `Reason: ${p.reason}` : 'No reason given.'],
    button: { label: 'Open flags', url: `${APP_URL}/admin/flags` },
  }
}

export function adminIncorrectClaim(p: { reportedBy: string; inviteId: string; jobId: string }): EmailContent {
  return {
    subject: 'Incorrect claim reported',
    heading: 'Incorrect claim reported',
    internal: true,
    paragraphs: [`Reported by ${p.reportedBy}.`, `Invite ${p.inviteId}, job ${p.jobId}.`],
    button: { label: 'Open pending invites', url: `${APP_URL}/admin/pending-invites` },
  }
}

export function adminIdSubmitted(p: { name: string; email: string }): EmailContent {
  return {
    subject: 'ID check waiting',
    heading: 'ID check waiting',
    internal: true,
    paragraphs: [`${p.name} (${p.email}) has sent an ID and a selfie.`],
    button: { label: 'Open the queue', url: `${APP_URL}/admin/verification` },
  }
}

// ── Seeded profile outreach ────────────────────────────────────


// ── Admin plan grants ──────────────────────────────────────────

// ── Boosted Districts ──────────────────────────────────────────

export function boostSlotFree(p: { district: string; tradeType: string }): EmailContent {
  return {
    subject: `A boost slot is free in ${p.district}`,
    heading: `A boost slot is free in ${p.district}`,
    paragraphs: [
      `You asked us to tell you when a boost slot for ${p.tradeType} came up in ${p.district}. One just has.`,
      'It goes to whoever boosts first. It\'s £10 a month and you can stop any time.',
    ],
    button: { label: 'Boost now', url: `${APP_URL}/profile/areas` },
  }
}

// ── Bank connection (PRD 9) ────────────────────────────────────

export function bankConnectionReconfirm(): EmailContent {
  return {
    subject: 'Your bank link needs reconfirming this week',
    heading: 'Reconfirm your bank link',
    paragraphs: [
      'Banks ask you to reconfirm every 90 days, and yours is due in the next week. It takes one tap.',
      'Until then, payments into your account keep matching to your invoices as normal.',
    ],
    button: { label: 'Reconfirm', url: `${APP_URL}/profile/getting-paid` },
  }
}

export function bankConnectionLapsed(): EmailContent {
  return {
    subject: 'Your bank link has lapsed',
    heading: 'Payment matching is paused',
    paragraphs: [
      'Your bank link wasn\'t reconfirmed, so we can\'t see payments coming in any more.',
      'Everything else works as normal, and you can mark payments as received yourself. Reconnect any time to switch matching back on.',
    ],
    button: { label: 'Reconnect', url: `${APP_URL}/profile/getting-paid` },
  }
}

// ── Trial reminders (PRD 3: day 23, 28 and 30) ─────────────────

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
    heading: 'You\'re showing as insured',
    paragraphs: ['We\'ve checked your certificate, and the Insured tag is now on your profile.'],
    button: { label: 'See your profile', url: `${APP_URL}/profile` },
  }
}

export function insuranceRejected(p: { reason: string }): EmailContent {
  return {
    subject: 'We couldn\'t add your Insured tag',
    heading: 'We couldn\'t add your Insured tag',
    paragraphs: ['We couldn\'t accept that certificate. Here\'s why. Upload a new one whenever you\'re ready.'],
    quote: { label: 'Reason', text: p.reason },
    button: { label: 'Upload a new certificate', url: `${APP_URL}/profile/insurance` },
  }
}

export function insuranceExpiring(p: { date: string; daysLeft: number }): EmailContent {
  return {
    subject: `Your insurance runs out in ${p.daysLeft} days`,
    heading: 'Keep your Insured tag',
    paragraphs: [`The public liability certificate on your profile runs out on ${p.date}. Upload your new one and the Insured tag stays on.`],
    button: { label: 'Upload your new certificate', url: `${APP_URL}/profile/insurance` },
  }
}

export function adminInsuranceToCheck(p: { tradeName: string }): EmailContent {
  return {
    subject: 'Insurance certificate to check',
    heading: 'Insurance certificate to check',
    internal: true,
    paragraphs: [`${p.tradeName} has uploaded a public liability certificate.`],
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
    subject: 'A job link hit its daily limit',
    heading: 'A job link hit its daily limit',
    internal: true,
    paragraphs: [`${p.tradeName} has had 30 job link requests in 24 hours, so the link now says "try again tomorrow". Could be lots of real customers, could be abuse.`],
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
  const pct = p.prevSearches === 0 ? 0 : Math.round(((p.searches - p.prevSearches) / p.prevSearches) * 100)
  const change = p.prevSearches === 0 ? (p.searches > 0 ? 'new this week' : 'no change') : pct === 0 ? 'same as the week before' : `${Math.abs(pct)}% ${pct > 0 ? 'up' : 'down'} on the week before`
  const gapLines = p.gaps.length === 0
    ? ['No gaps this week.']
    : p.gaps.map(g => `${g.district} ${g.category}: ${g.searches} search${g.searches === 1 ? '' : 'es'}, ${g.trades} claimed trade${g.trades === 1 ? '' : 's'}`)
  return {
    subject: `Weekly search report: ${p.searches} searches`,
    heading: 'Weekly search report',
    internal: true,
    paragraphs: [
      `**${p.districts.join(', ')}**, last 7 days: **${p.searches} searches** (${change}), **${p.unique} unique searchers**, **${p.clicks} contact clicks**.`,
      `Top gaps, where people searched but there are fewer than 3 claimed trades:\n${gapLines.join('\n')}`,
    ],
    button: { label: 'Open search analytics', url: `${APP_URL}/admin/analytics` },
  }
}

export function reviewResponded(p: { responderName: string; response: string; jobId: string }): EmailContent {
  return {
    subject: `${p.responderName} has replied to your review`,
    heading: `${p.responderName} has replied`,
    paragraphs: [
      `${p.responderName} has replied to the review you left. The reply shows under your review, and it can't be changed.`,
      `"${p.response}"`,
    ],
    button: { label: 'See the job', url: job(p.jobId) },
  }
}
