import { createHash, randomBytes } from 'crypto'
import type { createAdminClient } from '@/lib/supabase/admin'
import { sendEmail } from '@/lib/email/send'
import { APP_URL } from '@/lib/app-url'

type AdminClient = ReturnType<typeof createAdminClient>

export type CaseKind = 'poor_review' | 'red_flag' | 'dispute' | 'pattern_receiving' | 'pattern_giving' | 'chargeback' | 'overdue' | 'report'

export const KIND_LABEL: Record<CaseKind, string> = {
  poor_review: 'Poor review',
  red_flag: 'Red flag',
  dispute: 'Dispute',
  pattern_receiving: 'Several poor reviews',
  pattern_giving: 'Keeps giving poor reviews',
  chargeback: 'Lost chargeback',
  overdue: 'Payment 30+ days overdue',
  report: 'Reported problem',
}

/** A review at or below this overall rating opens a case (agreed 10 Dec 2026). */
export const POOR_REVIEW = 2.0
export const ADMIN_EMAIL = 'hello@workedwith.co.uk'

const sha256 = (v: string) => createHash('sha256').update(v).digest('hex')

/**
 * Open a moderation case (once per dedupe key). Urgent cases email hello@ straight away;
 * the rest go in the daily summary. Never throws: moderation must never break the action that triggered it.
 */
export async function openCase(admin: AdminClient, c: {
  kind: CaseKind
  severity?: 'urgent' | 'normal'
  summary: string
  jobId?: string | null
  reviewId?: string | null
  subjectUserId?: string | null
  otherUserId?: string | null
  reporterId?: string | null
  reportText?: string | null
  dedupeKey?: string | null
}): Promise<string | null> {
  try {
    const severity = c.severity ?? 'normal'
    const { data, error } = await admin.from('moderation_cases').insert({
      kind: c.kind, severity, summary: c.summary.slice(0, 500),
      job_id: c.jobId ?? null, review_id: c.reviewId ?? null,
      subject_user_id: c.subjectUserId ?? null, other_user_id: c.otherUserId ?? null,
      reporter_id: c.reporterId ?? null, report_text: c.reportText?.slice(0, 2000) ?? null,
      dedupe_key: c.dedupeKey ?? null,
    }).select('id').single()
    if (error || !data) return null // already open for this key, or failed
    const id = data.id as string
    if (severity === 'urgent') {
      await sendEmail(ADMIN_EMAIL, {
        subject: `Needs checking: ${KIND_LABEL[c.kind]}`,
        heading: `${KIND_LABEL[c.kind]}: please check`,
        paragraphs: [c.summary],
        ...(c.reportText ? { quote: { label: 'What they said', text: c.reportText.slice(0, 600) } } : {}),
        button: { label: 'Open the case', url: `${APP_URL}/admin/moderation/${id}` },
      })
      await admin.from('moderation_cases').update({ digest_sent_at: new Date().toISOString() }).eq('id', id)
    }
    return id
  } catch (err) {
    console.error('Opening a moderation case failed:', err)
    return null
  }
}

/** Email a calm check-in from WorkedWith with a link to a short reply form. */
export async function sendCheckin(admin: AdminClient, caseId: string, userId: string, role: 'reviewed' | 'reviewer' | 'party'): Promise<boolean> {
  const { data: u } = await admin.from('users').select('email, full_name').eq('id', userId).maybeSingle()
  if (!u?.email) return false
  const { data: already } = await admin.from('moderation_checkins').select('id').eq('case_id', caseId).eq('user_id', userId).maybeSingle()
  if (already) return false
  const token = randomBytes(24).toString('base64url')
  await admin.from('moderation_checkins').insert({ case_id: caseId, user_id: userId, role, token_hash: sha256(token) })
  const first = String(u.full_name ?? '').split(' ')[0] || 'there'
  const paragraphs = role === 'reviewed'
    ? [`Hi ${first},`, 'We noticed a difficult review on one of your recent jobs. That can be hard to read, and we\'d like to hear your side.', 'Tell us what happened in a few words. It goes only to the WorkedWith team, it isn\'t shown to anyone else, and it won\'t change the review.']
    : role === 'reviewer'
      ? [`Hi ${first},`, 'Sorry your recent job didn\'t go well. We read every review like yours, and we\'d like to understand what happened.', 'Tell us in a few words. It goes only to the WorkedWith team and isn\'t shown to anyone else. If something wasn\'t right, we can look into it.']
      : [`Hi ${first},`, 'We\'re looking into something on one of your WorkedWith jobs and would like to hear from you.', 'Tell us what happened in a few words. It goes only to the WorkedWith team.']
  await sendEmail(u.email as string, {
    subject: role === 'reviewed' ? 'About your recent review' : 'How did your job go?',
    heading: role === 'reviewer' ? 'We\'re sorry it didn\'t go well' : 'We\'d like to hear from you',
    paragraphs,
    button: { label: 'Tell us what happened', url: `${APP_URL}/checkin/${token}` },
    small: ['You don\'t have to reply. If you\'d rather talk, just reply to this email.'],
  })
  return true
}

/**
 * Reviews just went live on a job: poor ones open a case and check in with both sides automatically.
 * Also looks for patterns: someone receiving several poor reviews, or giving poor reviews to everyone.
 */
export async function checkPublishedReviews(admin: AdminClient, jobId: string): Promise<void> {
  try {
    const { data: rows } = await admin.from('reviews').select('id, reviewer_id, reviewee_id, reviewee_type, overall_rating').eq('job_id', jobId).eq('is_visible', true)
    const { data: job } = await admin.from('jobs').select('title').eq('id', jobId).maybeSingle()
    const title = (job?.title as string | null) ?? 'a job'
    for (const r of rows ?? []) {
      const overall = Number(r.overall_rating)
      if (!Number.isFinite(overall) || overall > POOR_REVIEW) continue
      const about = r.reviewee_type === 'trade' ? 'trade' : 'client'
      const caseId = await openCase(admin, {
        kind: 'poor_review', summary: `${overall.toFixed(1)} star review of the ${about} on "${title}".`,
        jobId, reviewId: r.id as string, subjectUserId: r.reviewee_id as string, otherUserId: r.reviewer_id as string,
        dedupeKey: `poor_review:${r.id}`,
      })
      if (caseId) {
        await sendCheckin(admin, caseId, r.reviewee_id as string, 'reviewed')
        await sendCheckin(admin, caseId, r.reviewer_id as string, 'reviewer')
      }
      await checkPatterns(admin, r.reviewee_id as string, r.reviewer_id as string)
    }
  } catch (err) {
    console.error('Checking published reviews failed:', err)
  }
}

async function checkPatterns(admin: AdminClient, revieweeId: string, reviewerId: string): Promise<void> {
  const since = new Date(Date.now() - 90 * 86400000).toISOString()
  const { data: got } = await admin.from('reviews').select('overall_rating').eq('reviewee_id', revieweeId).eq('is_visible', true).gte('published_at', since)
  const poorGot = (got ?? []).filter(x => Number(x.overall_rating) <= POOR_REVIEW).length
  if (poorGot >= 2) {
    await openCase(admin, { kind: 'pattern_receiving', summary: `${poorGot} poor reviews in the last 90 days.`, subjectUserId: revieweeId, dedupeKey: `pattern_receiving:${revieweeId}:${new Date().toISOString().slice(0, 7)}` })
  }
  const { data: gave } = await admin.from('reviews').select('overall_rating').eq('reviewer_id', reviewerId).eq('is_visible', true).gte('published_at', since)
  const poorGave = (gave ?? []).filter(x => Number(x.overall_rating) <= POOR_REVIEW).length
  if ((gave ?? []).length >= 3 && poorGave / (gave ?? []).length >= 0.66) {
    await openCase(admin, { kind: 'pattern_giving', summary: `Gave poor reviews on ${poorGave} of their last ${(gave ?? []).length} jobs (90 days).`, subjectUserId: reviewerId, dedupeKey: `pattern_giving:${reviewerId}:${new Date().toISOString().slice(0, 7)}` })
  }
}

/** Daily: open cases for payments over 30 days late, then email hello@ a summary of new cases. */
export async function runModerationDaily(admin: AdminClient): Promise<{ overdue: number; digest: number }> {
  const out = { overdue: 0, digest: 0 }
  const cutoff = new Date(Date.now() - 30 * 86400000).toISOString()
  const { data: late } = await admin.from('payment_stages').select('id, job_id, name, amount_pence, amount_paid_pence')
    .in('status', ['approved', 'requested_by_trade', 'part_paid', 'overdue']).lt('due_at', cutoff).limit(200)
  for (const st of late ?? []) {
    const { data: job } = await admin.from('jobs').select('title, client_user_id, trade_user_id').eq('id', st.job_id as string).maybeSingle()
    const left = ((st.amount_pence as number) - (st.amount_paid_pence as number)) / 100
    const id = await openCase(admin, {
      kind: 'overdue', summary: `£${left.toFixed(2)} on "${st.name}" (${(job?.title as string | null) ?? 'a job'}) is more than 30 days overdue.`,
      jobId: st.job_id as string, subjectUserId: (job?.client_user_id as string | null) ?? null, otherUserId: (job?.trade_user_id as string | null) ?? null,
      dedupeKey: `overdue:${st.id}`,
    })
    if (id) out.overdue++
  }
  const { data: fresh } = await admin.from('moderation_cases').select('id, kind, summary').eq('status', 'open').is('digest_sent_at', null).order('opened_at')
  if ((fresh ?? []).length > 0) {
    await sendEmail(ADMIN_EMAIL, {
      subject: `${fresh!.length} new moderation ${fresh!.length === 1 ? 'case' : 'cases'}`,
      heading: 'New cases to look at',
      paragraphs: ['These opened in the last day. Urgent ones were emailed when they happened.'],
      list: fresh!.slice(0, 20).map(c => `${KIND_LABEL[c.kind as CaseKind]}: ${c.summary}`),
      button: { label: 'Open moderation', url: `${APP_URL}/admin/moderation` },
    })
    await admin.from('moderation_cases').update({ digest_sent_at: new Date().toISOString() }).in('id', fresh!.map(c => c.id as string))
    out.digest = fresh!.length
  }
  return out
}

export const hashCheckinToken = sha256
