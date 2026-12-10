'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { openCase, sendCheckin, hashCheckinToken, ADMIN_EMAIL } from '@/lib/moderation/cases'
import { blockIdentities } from '@/lib/retention/close-account'
import { sendEmail } from '@/lib/email/send'
import { APP_URL } from '@/lib/app-url'

type R = { ok: true } | { ok: false; error: string }

async function currentUserId(): Promise<string | null> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  return user?.id ?? null
}

async function requireAdmin(): Promise<{ admin: ReturnType<typeof createAdminClient>; userId: string } | null> {
  const userId = await currentUserId()
  if (!userId) return null
  const admin = createAdminClient()
  const { data } = await admin.from('users').select('is_admin').eq('id', userId).maybeSingle()
  return data?.is_admin ? { admin, userId } : null
}

// ── People ────────────────────────────────────────────────────────────────

/** A reply to a check in email. Goes only to the WorkedWith team. */
export async function submitCheckin(token: string, reply: string): Promise<R> {
  const text = reply.trim()
  if (text.length < 2) return { ok: false, error: 'Write a few words first.' }
  const admin = createAdminClient()
  const { data: c } = await admin.from('moderation_checkins').select('id, case_id, replied_at').eq('token_hash', hashCheckinToken(token)).maybeSingle()
  if (!c) return { ok: false, error: 'This link isn’t valid any more. Reply to our email instead.' }
  await admin.from('moderation_checkins').update({ reply: text.slice(0, 3000), replied_at: new Date().toISOString() }).eq('id', c.id as string)
  const { data: kase } = await admin.from('moderation_cases').select('status').eq('id', c.case_id as string).maybeSingle()
  if (kase?.status === 'closed') await admin.from('moderation_cases').update({ status: 'open', closed_at: null }).eq('id', c.case_id as string)
  await sendEmail(ADMIN_EMAIL, {
    subject: 'A reply to a check in',
    heading: 'Someone replied to a check in',
    paragraphs: ['Their reply is on the case.'],
    quote: { label: 'They said', text: text.slice(0, 600) },
    button: { label: 'Open the case', url: `${APP_URL}/admin/moderation/${c.case_id}` },
  })
  return { ok: true }
}

/** "Report a problem" from a job page or a trade's profile. Always urgent: someone is asking for help. */
export async function reportProblem(input: { jobId?: string | null; aboutSlug?: string | null; text: string }): Promise<R> {
  const userId = await currentUserId()
  if (!userId) return { ok: false, error: 'Please sign in to report a problem.' }
  const text = input.text.trim()
  if (text.length < 10) return { ok: false, error: 'Tell us a little more about what happened.' }
  const admin = createAdminClient()
  let subject: string | null = null
  let jobId: string | null = null
  let where = 'a profile'
  if (input.jobId) {
    const { data: job } = await admin.from('jobs').select('id, title, trade_user_id, client_user_id').eq('id', input.jobId).maybeSingle()
    if (!job || (job.trade_user_id !== userId && job.client_user_id !== userId)) return { ok: false, error: 'Job not found.' }
    jobId = job.id as string
    subject = (job.trade_user_id === userId ? job.client_user_id : job.trade_user_id) as string | null
    where = `"${(job.title as string | null) ?? 'a job'}"`
  } else if (input.aboutSlug) {
    const { data: tp } = await admin.from('trade_profiles').select('user_id, company_name').eq('public_slug', input.aboutSlug).maybeSingle()
    if (!tp) return { ok: false, error: 'Profile not found.' }
    subject = tp.user_id as string
    where = `the profile of ${(tp.company_name as string | null) ?? 'a trade'}`
  }
  const { data: me } = await admin.from('users').select('full_name').eq('id', userId).maybeSingle()
  await openCase(admin, {
    kind: 'report', severity: 'urgent', summary: `${(me?.full_name as string | null) ?? 'Someone'} reported a problem on ${where}.`,
    jobId, subjectUserId: subject, reporterId: userId, otherUserId: userId, reportText: text,
  })
  return { ok: true }
}

// ── Admin ─────────────────────────────────────────────────────────────────

export async function addCaseNote(caseId: string, body: string): Promise<R> {
  const a = await requireAdmin()
  if (!a) return { ok: false, error: 'Admins only.' }
  if (!body.trim()) return { ok: false, error: 'Write a note first.' }
  await a.admin.from('moderation_notes').insert({ case_id: caseId, author_id: a.userId, body: body.trim().slice(0, 3000) })
  revalidatePath(`/admin/moderation/${caseId}`)
  return { ok: true }
}

export async function sendCaseCheckin(caseId: string, userId: string): Promise<R> {
  const a = await requireAdmin()
  if (!a) return { ok: false, error: 'Admins only.' }
  const { data: c } = await a.admin.from('moderation_cases').select('subject_user_id, other_user_id, kind').eq('id', caseId).maybeSingle()
  if (!c) return { ok: false, error: 'Case not found.' }
  const role = c.kind === 'poor_review' ? (userId === c.subject_user_id ? 'reviewed' : 'reviewer') : 'party'
  const sent = await sendCheckin(a.admin, caseId, userId, role)
  if (!sent) return { ok: false, error: 'They’ve already been sent a check in on this case, or have no email.' }
  await a.admin.from('moderation_notes').insert({ case_id: caseId, author_id: a.userId, body: 'Check in sent.' })
  revalidatePath(`/admin/moderation/${caseId}`)
  return { ok: true }
}

/** Warn, suspend, lift a suspension or ban. Always with a reason, emailed to them with how to appeal. */
export async function moderateUser(input: { caseId: string | null; userId: string; action: 'warning' | 'suspend' | 'unsuspend' | 'ban'; reason: string }): Promise<R> {
  const a = await requireAdmin()
  if (!a) return { ok: false, error: 'Admins only.' }
  const reason = input.reason.trim()
  if (reason.length < 5) return { ok: false, error: 'Give a reason. It’s sent to them.' }
  const { admin } = a
  const { data: u } = await admin.from('users').select('email, full_name, is_admin').eq('id', input.userId).maybeSingle()
  if (!u) return { ok: false, error: 'User not found.' }
  if (u.is_admin) return { ok: false, error: 'Admins can’t be moderated here.' }
  const now = new Date().toISOString()
  if (input.action === 'suspend') await admin.from('users').update({ suspended_at: now, suspended_reason: reason }).eq('id', input.userId)
  if (input.action === 'unsuspend') await admin.from('users').update({ suspended_at: null, suspended_reason: null }).eq('id', input.userId)
  if (input.action === 'ban') {
    await admin.from('users').update({ banned_at: now, suspended_at: now, suspended_reason: reason }).eq('id', input.userId)
    // Their phone and ID stay blocked so they can't simply sign up again
    await blockIdentities(admin, input.userId)
  }
  await admin.from('moderation_actions').insert({ user_id: input.userId, case_id: input.caseId, action: input.action, reason, taken_by: a.userId })
  if (input.caseId) await admin.from('moderation_notes').insert({ case_id: input.caseId, author_id: a.userId, body: `${input.action === 'warning' ? 'Warning sent' : input.action === 'suspend' ? 'Account suspended' : input.action === 'unsuspend' ? 'Suspension lifted' : 'Account banned'}: ${reason}` })

  const first = String(u.full_name ?? '').split(' ')[0] || 'there'
  const copy = {
    warning: { s: 'A message about your WorkedWith account', h: 'A warning about your account', p: 'We’ve looked into something on your account and need to let you know it isn’t acceptable on WorkedWith. If it happens again, your account may be suspended.' },
    suspend: { s: 'Your WorkedWith account is suspended', h: 'Your account is suspended', p: 'While we look into this, you can’t send quotes, accept jobs or leave reviews, and your profile is hidden.' },
    unsuspend: { s: 'Your WorkedWith account is back', h: 'Your suspension has been lifted', p: 'You can use WorkedWith as normal again. Thanks for your patience.' },
    ban: { s: 'Your WorkedWith account has been closed', h: 'Your account has been closed', p: 'After looking into this, we’ve closed your account. You won’t be able to open a new one.' },
  }[input.action]
  if (u.email) {
    await sendEmail(u.email as string, {
      subject: copy.s, heading: copy.h,
      paragraphs: [`Hi ${first},`, copy.p],
      ...(input.action !== 'unsuspend' ? { quote: { label: 'The reason', text: reason } } : {}),
      small: input.action === 'unsuspend' ? [] : ['If you think we’ve got this wrong, reply to this email and tell us why. A person will read it.'],
    })
  }
  revalidatePath('/admin/moderation')
  if (input.caseId) revalidatePath(`/admin/moderation/${input.caseId}`)
  return { ok: true }
}

export async function closeCase(caseId: string, outcome: 'no_action' | 'warning' | 'suspended' | 'banned'): Promise<R> {
  const a = await requireAdmin()
  if (!a) return { ok: false, error: 'Admins only.' }
  await a.admin.from('moderation_cases').update({ status: 'closed', closed_at: new Date().toISOString(), closed_by: a.userId, outcome }).eq('id', caseId)
  revalidatePath('/admin/moderation')
  revalidatePath(`/admin/moderation/${caseId}`)
  return { ok: true }
}

export async function reopenCase(caseId: string): Promise<R> {
  const a = await requireAdmin()
  if (!a) return { ok: false, error: 'Admins only.' }
  await a.admin.from('moderation_cases').update({ status: 'open', closed_at: null, closed_by: null, outcome: null }).eq('id', caseId)
  revalidatePath(`/admin/moderation/${caseId}`)
  return { ok: true }
}
