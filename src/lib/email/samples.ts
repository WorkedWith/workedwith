import { APP_URL } from '@/lib/app-url'
import type { EmailContent } from '@/lib/email/layout'
import * as t from '@/lib/email/templates'
import { seededSms, tradeInviteSms } from '@/lib/sms-copy'

export type EmailSample = { id: string; group: string; label: string; to: string; content: EmailContent }
export type SmsSample = { id: string; label: string; to: string; text: string }

const seed = {
  name: 'RG Tiling Services',
  source: 'a public business listing',
  sentOn: '7th October 2026',
  removesOn: '6th December 2026',
  claimUrl: `${APP_URL}/claim/sample`,
  removeUrl: `${APP_URL}/claim/sample/remove`,
}

export const EMAIL_SAMPLES_V3: EmailSample[] = [
  { id: 'E1', group: 'Jobs', label: 'Job to confirm (existing client)', to: 'Client with an account', content: t.jobToConfirmExisting({ tradeName: 'RG Tiling Services', jobType: 'Tiling', postcode: 'M20 3HD', token: 'sample' }) },
  { id: 'E2', group: 'Jobs', label: 'Job logged (client not on WorkedWith)', to: 'Stranger', content: t.jobInviteNewClient({ tradeName: 'RG Tiling Services', jobType: 'Tiling', district: 'M20', token: 'sample' }) },
  { id: 'E3', group: 'Jobs', label: 'Past job to confirm (existing user)', to: 'User with an account', content: t.pastJobExisting({ callerName: 'Raul Garcia', jobType: 'Tiling', period: 'March 2026', token: 'sample' }) },
  { id: 'E4', group: 'Jobs', label: 'Past job (not on WorkedWith)', to: 'Stranger', content: t.pastJobNew({ callerName: 'Raul Garcia', jobType: 'Tiling', period: 'March 2026', token: 'sample' }) },
  { id: 'E5', group: 'Jobs', label: 'Job confirmed', to: 'Tradesperson', content: t.jobConfirmed({ clientName: 'Sam Patel', jobType: 'Tiling', postcode: 'M20 3HD', jobId: 'sample' }) },
  { id: 'E6', group: 'Jobs', label: 'Past job confirmed', to: 'Either party', content: t.pastJobConfirmed({ otherName: 'Sam Patel', jobType: 'Tiling', period: 'March 2026', jobId: 'sample' }) },
  { id: 'E8', group: 'Reviews', label: 'Review saved', to: 'First reviewer', content: t.reviewSaved({ otherName: 'Sam Patel', goesLiveOn: '14th October 2026', jobId: 'sample' }) },
  { id: 'E9', group: 'Reviews', label: 'They have reviewed you', to: 'Second reviewer', content: t.reviewWaitingOnYou({ reviewerName: 'Sam Patel', jobType: 'Tiling', goesLiveOn: '14th October 2026', jobId: 'sample' }) },
  { id: 'N2', group: 'Reviews', label: 'NEW: Reminder on day 4', to: 'Non submitter', content: t.reviewReminder({ otherName: 'Sam Patel', jobType: 'Tiling', daysLeft: 3, goesLiveOn: '14th October 2026', jobId: 'sample' }) },
  { id: 'E10', group: 'Reviews', label: 'Both reviews live', to: 'Both parties', content: t.bothReviewsLive({ otherName: 'Sam Patel', jobType: 'Tiling', jobId: 'sample' }) },
  { id: 'E12', group: 'Reviews', label: 'Your review is live (they did not submit)', to: 'Reviewer', content: t.yourReviewLive({ otherName: 'Sam Patel', jobId: 'sample' }) },
  { id: 'E13', group: 'Reviews', label: 'Their review is live (you did not submit)', to: 'Non submitter', content: t.theirReviewLive({ reviewerName: 'Sam Patel', jobType: 'Tiling', jobId: 'sample' }) },
  { id: 'E18', group: 'Disputes', label: 'Dispute raised on your review', to: 'Reviewer', content: t.disputeRaised({ raiserName: 'Sam Patel', deadline: '14th October 2026', reviewId: 'sample' }) },
  { id: 'E19', group: 'Disputes', label: 'Decision (person who raised it)', to: 'Raiser', content: t.disputeDecidedRaiser({ name: 'Sam', outcome: 'kept as published', jobId: 'sample' }) },
  { id: 'E20', group: 'Disputes', label: 'Decision (person who wrote the review)', to: 'Author', content: t.disputeDecidedAuthor({ name: 'Raul', raiserName: 'Sam Patel', outcome: 'kept as published', jobId: 'sample' }) },
  { id: 'E21', group: 'ID', label: 'ID verified (tradesperson)', to: 'User', content: t.idVerified({ name: 'Raul', isTrade: true }) },
  { id: 'E22c', group: 'ID', label: 'NEW: Finish ID check on your phone (selfie step)', to: 'Trade', content: t.idSelfieLink({ name: 'Raul' }) },
  { id: 'E22b', group: 'ID', label: 'NEW: Reminder to verify ID (3 days after signup)', to: 'Trade', content: t.idReminder({ name: 'Raul' }) },
  { id: 'E22', group: 'ID', label: 'ID not verified', to: 'User', content: t.idNotVerified({ name: 'Raul', reason: 'The photo was blurred so we could not read the licence number.' }) },
  { id: 'E23', group: 'Invites', label: 'Client invites a tradesperson', to: 'Stranger', content: t.tradeInviteFromClient({ callerName: 'Sam Patel', jobType: 'Tiling', jobDate: 'March 2026', claimUrl: `${APP_URL}/invite/claim/sample`, days: 60 }) },
  { id: 'E24', group: 'Invites', label: 'Your invite was claimed', to: 'Client', content: t.inviteClaimed({ tradeName: 'RG Tiling Services', jobType: 'Tiling', jobDate: 'March 2026', jobId: 'sample' }) },
  { id: 'E25', group: 'Invites', label: 'Team invite', to: 'Stranger', content: t.teamInvite({ inviterName: 'Jo Hart', orgName: 'Hart Property Management', role: 'member', token: 'sample' }) },
  { id: 'N3', group: 'Account', label: 'NEW: Welcome (tradesperson)', to: 'New trade', content: t.welcomeTrade() },
  { id: 'N4', group: 'Account', label: 'NEW: Welcome (client, with username)', to: 'New client', content: t.welcomeClient({ username: 'sam.patel' }) },
  { id: 'N5', group: 'Account', label: 'NEW: Plan started (trial)', to: 'Trade', content: t.planStarted({ trialEnds: '21st October 2026' }) },
  { id: 'N6', group: 'Account', label: 'NEW: Plan cancelled', to: 'Trade', content: t.planCancelled({ endsOn: '7th November 2026' }) },
  { id: 'E28', group: 'Account', label: 'Payment failed', to: 'Trade', content: t.paymentFailed() },
  { id: 'N8', group: 'Account', label: 'NEW: Account deleted', to: 'Former user', content: t.accountDeleted() },
  { id: 'E34', group: 'Plans', label: 'Free plan granted', to: 'Trade', content: t.grantStarted({ plan: 'the WorkedWith plan', endsOn: '27th April 2027' }) },
  { id: 'E35', group: 'Plans', label: 'Trial ends in 7 days', to: 'Trade', content: t.trialReminder({ day: 23, endsOn: '27th April 2027' }) },
  { id: 'E36', group: 'Plans', label: 'Free plan ends in 14 days', to: 'Trade', content: t.grantEnding({ plan: 'the WorkedWith plan', endsOn: '27th April 2027', daysLeft: 14, benefits: ['quotes, invoices and automatic chasing', 'your directory listing'] }) },
  { id: 'E37', group: 'Plans', label: 'Free plan ends in 3 days', to: 'Trade', content: t.grantEnding({ plan: 'the WorkedWith plan', endsOn: '27th April 2027', daysLeft: 3, benefits: ['quotes, invoices and automatic chasing', 'your directory listing'] }) },
  { id: 'E38', group: 'Plans', label: 'Free plan has ended', to: 'Trade', content: t.grantEnded({ plan: 'the WorkedWith plan' }) },
  { id: 'E39', group: 'Declines and proof', label: 'Job request declined', to: 'Person who logged it', content: t.jobRequestDeclined({ name: 'Sam Patel', jobType: 'Tiling', notMe: false, requestId: 'sample' }) },
  { id: 'E40', group: 'Declines and proof', label: 'Job request declined (says not them)', to: 'Person who logged it', content: t.jobRequestDeclined({ name: 'Sam Patel', jobType: 'Tiling', notMe: true, requestId: 'sample' }) },
  { id: 'E41', group: 'Declines and proof', label: 'Proof of a job received', to: 'Person who declined', content: t.evidenceReceived({ requesterName: 'Raul Garcia', jobType: 'Tiling', deadline: '4th November 2026', requestId: 'sample' }) },
  { id: 'E42', group: 'Declines and proof', label: 'Decision: job confirmed', to: 'Both people', content: t.evidenceDecision({ confirmed: true }) },
  { id: 'E43', group: 'Declines and proof', label: 'Decision: stays declined', to: 'Both people', content: t.evidenceDecision({ confirmed: false }) },
  { id: 'E44', group: 'Jobs ending early', label: 'Job marked as ended early', to: 'Other person', content: t.jobEndedEarly({ name: 'Sam Patel', jobType: 'Tiling', jobId: 'sample' }) },
  { id: 'E45', group: 'Jobs ending early', label: 'Other side says it was finished', to: 'Person who ended it', content: t.jobOutcomeDisputed({ name: 'Sam Patel', jobType: 'Tiling', jobId: 'sample' }) },
  { id: 'E46', group: 'Jobs ending early', label: 'Is your job still going?', to: 'Both people', content: t.jobStillGoing({ name: 'Sam Patel', jobType: 'Tiling', jobId: 'sample' }) },
  { id: 'E47', group: 'Jobs ending early', label: 'Client says job is finished', to: 'Tradesperson', content: t.clientSaysFinished({ name: 'Sam Patel', jobType: 'Tiling', jobId: 'sample' }) },
  { id: 'E48', group: 'Insurance', label: 'Insured tag approved', to: 'Trade', content: t.insuranceApproved() },
  { id: 'E49', group: 'Insurance', label: 'Insured tag rejected', to: 'Trade', content: t.insuranceRejected({ reason: 'The business name on the certificate does not match your profile.' }) },
  { id: 'E50', group: 'Insurance', label: 'Insurance runs out in 30 days', to: 'Trade', content: t.insuranceExpiring({ date: '27th March 2027', daysLeft: 30 }) },
  { id: 'E51', group: 'Insurance', label: 'Insurance runs out in 7 days', to: 'Trade', content: t.insuranceExpiring({ date: '27th March 2027', daysLeft: 7 }) },
  { id: 'E52', group: 'Alerts to us', label: 'Insurance certificate to check', to: 'Admin', content: t.adminInsuranceToCheck({ tradeName: 'RG Tiling Services' }) },
  { id: 'E53', group: 'Job links', label: 'Job logged on your link (finished)', to: 'Trade', content: t.jobLinkRequest({ clientName: 'Jasmine Hart', jobType: 'Tiling', when: 'March 2026', inProgress: false, claimUrl: 'https://workedwith.co.uk/invite/claim/sample' }) },
  { id: 'E54', group: 'Job links', label: 'Job logged on your link (in progress)', to: 'Trade', content: t.jobLinkRequest({ clientName: 'Jasmine Hart', jobType: 'Tiling', when: 'October 2026', inProgress: true, claimUrl: 'https://workedwith.co.uk/invite/claim/sample' }) },
  { id: 'E57', group: 'Reviews', label: 'Reply to your review', to: 'Reviewer', content: t.reviewResponded({ responderName: 'Dave Clarke', response: 'Thanks for the feedback. The delay was a late tile delivery, which I told you about on the Monday.', jobId: 'sample' }) },
  { id: 'E56', group: 'Alerts to us', label: 'Weekly search report', to: 'Admin', content: t.adminWeeklyDigest({ districts: ['WA14', 'WA15'], searches: 42, prevSearches: 30, unique: 31, clicks: 6, gaps: [{ district: 'WA15', category: 'Plumber', searches: 9, trades: 1 }, { district: 'WA14', category: 'Electrician', searches: 5, trades: 2 }] }) },
  { id: 'E55', group: 'Alerts to us', label: 'Job link hit its daily limit', to: 'Admin', content: t.adminJobLinkBusy({ tradeName: 'RG Tiling Services' }) },
  { id: 'E26', group: 'Alerts to us', label: 'Incorrect claim reported', to: 'Admin', content: t.adminIncorrectClaim({ reportedBy: 'the inviting client', inviteId: 'abc123', jobId: 'def456' }) },
  { id: 'E33', group: 'Alerts to us', label: 'Photo reported', to: 'Admin', content: t.adminPhotoReported({ where: 'profile gallery', reason: 'This is not their work' }) },
  { id: 'E27', group: 'Alerts to us', label: 'ID check waiting', to: 'Admin', content: t.adminIdSubmitted({ name: 'Raul Garcia', email: 'raul@example.com' }) },
  { id: 'E29', group: 'Seeded outreach', label: 'Day 0', to: 'Stranger', content: t.seededOutreach({ day: 'day0', ...seed }) },
  { id: 'E30', group: 'Seeded outreach', label: 'Day 3', to: 'Stranger', content: t.seededOutreach({ day: 'day3', ...seed }) },
  { id: 'E31', group: 'Seeded outreach', label: 'Day 7', to: 'Stranger', content: t.seededOutreach({ day: 'day7', ...seed }) },
  { id: 'E32', group: 'Seeded outreach', label: 'Day 14', to: 'Stranger', content: t.seededOutreach({ day: 'day14', ...seed }) },
]

export const SMS_SAMPLES_V3: SmsSample[] = [
  { id: 'S1', label: 'Client invites a tradesperson', to: 'Stranger', text: tradeInviteSms({ callerName: 'Sam Patel', jobType: 'Tiling', token: 'sample', days: 60 }) },
  { id: 'S2', label: 'Seeded, day 0', to: 'Stranger', text: seededSms({ day: 'day0', name: seed.name, removesOn: seed.removesOn, claimUrl: seed.claimUrl, removeUrl: seed.removeUrl }) },
  { id: 'S3', label: 'Seeded, day 3', to: 'Stranger', text: seededSms({ day: 'day3', name: seed.name, removesOn: seed.removesOn, claimUrl: seed.claimUrl, removeUrl: seed.removeUrl }) },
  { id: 'S4', label: 'Seeded, day 7', to: 'Stranger', text: seededSms({ day: 'day7', name: seed.name, removesOn: seed.removesOn, claimUrl: seed.claimUrl, removeUrl: seed.removeUrl }) },
  { id: 'S5', label: 'Seeded, day 14', to: 'Stranger', text: seededSms({ day: 'day14', name: seed.name, removesOn: seed.removesOn, claimUrl: seed.claimUrl, removeUrl: seed.removeUrl }) },
]

import { EMAIL_SAMPLES_V42, SMS_SAMPLES_V42 } from './samples-v42'
import * as lc from './trade-lifecycle'
import { earlyAccessConfirmation } from './early-access'
import * as qr from './templates-v42'

const REQ = { clientName: 'Priya Shah', clientMobile: '07700 900123', clientEmail: 'priya@example.com', jobAddress: '14 Ashley Road, Hale', jobPostcode: 'WA15 9NE', description: 'New consumer unit for a 3 bed semi. Would like it done in the next month if possible.' }

/** The trade journey, in the order a trade receives them. */
export const EMAIL_SAMPLES_JOURNEY: EmailSample[] = [
  { id: 'T1', group: 'Trade journey', label: 'Joined early access (straight away)', to: 'Early access sign up', content: earlyAccessConfirmation('Sam Hughes') },
  { id: 'T2', group: 'Trade journey', label: 'WorkedWith is open (launch day, sent from admin)', to: 'Early access list', content: lc.launchDayEmail({ name: 'Sam Hughes' }) },
  { id: 'T3', group: 'Trade journey', label: 'Unfinished sign up (a day later)', to: 'Trade with no profile', content: lc.signupNudgeEmail({ name: 'Sam Hughes' }) },
  { id: 'T4', group: 'Trade journey', label: 'Welcome, trial started (on finishing the profile)', to: 'New trade', content: lc.welcomeTradeEmail({ name: 'Sam Hughes', trialEnds: '4 February 2027' }) },
  { id: 'T5', group: 'Trade journey', label: 'No quote yet (trial day 3)', to: 'Trade in trial', content: lc.firstQuoteNudgeEmail({ name: 'Sam Hughes' }) },
  { id: 'T6', group: 'Trade journey', label: 'Halfway, feedback from Adam (trial day 15)', to: 'Trade in trial', content: lc.trialHalfwayEmail({ name: 'Sam Hughes', trialEnds: '4 February 2027', quotesSent: 3, paidJobs: 1 }) },
  { id: 'T7', group: 'Trade journey', label: 'Trial ends soon (day 23)', to: 'Trade in trial, no card', content: t.trialReminder({ day: 23, endsOn: '4 February 2027' }) },
  { id: 'T8', group: 'Trade journey', label: 'Trial ends in 2 days (day 28)', to: 'Trade in trial, no card', content: t.trialReminder({ day: 28, endsOn: '4 February 2027' }) },
  { id: 'T9', group: 'Trade journey', label: 'Trial ends today (day 30)', to: 'Trade in trial, no card', content: t.trialReminder({ day: 30, endsOn: '4 February 2027' }) },
  { id: 'T10', group: 'Trade journey', label: 'Trial ended (day 31)', to: 'Trade, trial lapsed', content: lc.trialEndedEmail({ name: 'Sam Hughes', endedOn: '4 February 2027' }) },
  { id: 'T11', group: 'Trade journey', label: 'Card added, plan started', to: 'Trade who added a card', content: t.planStarted({ trialEnds: '4 February 2027' }) },
  { id: 'R1', group: 'Quote requests', label: 'New request (to the trade)', to: 'WorkedWith trade', content: qr.quoteRequestTradeEmail({ ...REQ, requestId: '00000000-0000-0000-0000-000000000000' }) },
  { id: 'R2', group: 'Quote requests', label: 'New request (unclaimed listing)', to: 'Seeded business email', content: qr.quoteRequestSeededEmail({ ...REQ, businessName: 'Hale Electrical Ltd', claimUrl: `${APP_URL}/claim/example` }) },
  { id: 'R3', group: 'Quote requests', label: 'Request sent (to the client)', to: 'Client who asked', content: qr.quoteRequestClientEmail({ clientName: 'Priya Shah', businessName: 'Hale Electrical Ltd', description: REQ.description }) },
  { id: 'R4', group: 'Quote requests', label: "Trade can't take it on", to: 'Client who asked', content: qr.quoteRequestDeclinedEmail({ businessName: 'Hale Electrical Ltd' }) },
]

export const EMAIL_SAMPLES: EmailSample[] = [...EMAIL_SAMPLES_JOURNEY, ...EMAIL_SAMPLES_V42, ...EMAIL_SAMPLES_V3]
export const SMS_SAMPLES: SmsSample[] = [...SMS_SAMPLES_V42, ...SMS_SAMPLES_V3]
