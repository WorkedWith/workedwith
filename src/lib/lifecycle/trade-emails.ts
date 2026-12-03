import type { createAdminClient } from '@/lib/supabase/admin'
import type { EmailContent } from '@/lib/email/layout'
import type { TradeProfile } from '@/types/database'
import { sendEmail } from '@/lib/email/send'
import { formatDateLong } from '@/lib/email/format'
import { firstQuoteNudgeEmail, signupNudgeEmail, trialEndedEmail, trialHalfwayEmail } from '@/lib/email/trade-lifecycle'

type AdminClient = ReturnType<typeof createAdminClient>
const DAY = 86_400_000

/**
 * Daily, after trial maintenance. Each email goes once, recorded by its sent at column:
 * - unfinished sign up: confirmed email, no trade profile, a day after signing up (and within 14 days)
 * - first quote: day 3 of the trial with no quote sent
 * - halfway: day 15 of the trial
 * - trial ended: the trial ended without a card (within a week of it ending)
 * The day 23, 28 and 30 reminders are sent by runTrialMaintenance.
 */
export async function runTradeLifecycleEmails(admin: AdminClient): Promise<Record<string, number>> {
  const out = { signupNudges: 0, firstQuote: 0, halfway: 0, ended: 0 }
  const now = Date.now()

  // ── Unfinished sign ups ──
  const { data: page } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 })
  const candidates = (page?.users ?? []).filter(u => {
    const meta = (u.user_metadata ?? {}) as { user_type?: string }
    const age = now - new Date(u.created_at).getTime()
    return meta.user_type === 'trade' && !!u.email_confirmed_at && !!u.email && age > DAY && age < 14 * DAY
  })
  if (candidates.length) {
    const ids = candidates.map(u => u.id)
    const [{ data: profiles }, { data: users }] = await Promise.all([
      admin.from('trade_profiles').select('user_id').in('user_id', ids),
      admin.from('users').select('id, full_name, signup_nudge_sent_at').in('id', ids),
    ])
    const hasProfile = new Set((profiles ?? []).map(p => p.user_id as string))
    const userById = new Map((users ?? []).map(u => [u.id as string, u]))
    for (const u of candidates) {
      const row = userById.get(u.id)
      if (hasProfile.has(u.id) || !row || row.signup_nudge_sent_at) continue
      const r = await sendEmail(u.email as string, signupNudgeEmail({ name: (row.full_name as string | null) ?? '' }))
      if (r.ok) {
        await admin.from('users').update({ signup_nudge_sent_at: new Date().toISOString() }).eq('id', u.id)
        out.signupNudges++
      }
    }
  }

  // ── Trial emails ──
  const { data: trades } = await admin
    .from('trade_profiles')
    .select('user_id, subscription_status, trial_started_at, trial_ends_at, first_quote_nudge_sent_at, trial_halfway_sent_at, trial_ended_sent_at')
    .not('trial_started_at', 'is', null)
    .limit(5000)

  for (const t of trades ?? []) {
    const userId = t.user_id as string
    const started = new Date(t.trial_started_at as string).getTime()
    const ends = t.trial_ends_at ? new Date(t.trial_ends_at as string) : null
    const day = Math.floor((now - started) / DAY) + 1
    const status = t.subscription_status as string
    const trialing = status === 'trialing'
    const at = new Date().toISOString()

    const wantsFirstQuote = trialing && day >= 3 && day < 15 && !t.first_quote_nudge_sent_at
    const wantsHalfway = trialing && day >= 15 && day < 23 && !t.trial_halfway_sent_at
    const wantsEnded = !trialing && status !== 'active' && !!ends && ends.getTime() < now && now - ends.getTime() < 7 * DAY && !t.trial_ended_sent_at
    if (!wantsFirstQuote && !wantsHalfway && !wantsEnded) continue

    const { data: u } = await admin.from('users').select('email, full_name').eq('id', userId).maybeSingle()
    if (!u?.email) continue
    const name = (u.full_name as string | null) ?? ''
    const { count: quotesSent } = await admin.from('quotes').select('id', { count: 'exact', head: true }).eq('trade_user_id', userId).neq('status', 'draft')

    let email: EmailContent
    let mark: Partial<Pick<TradeProfile, 'first_quote_nudge_sent_at' | 'trial_halfway_sent_at' | 'trial_ended_sent_at'>>
    let counter: keyof typeof out
    if (wantsFirstQuote) {
      mark = { first_quote_nudge_sent_at: at }
      if ((quotesSent ?? 0) > 0) {
        // Already quoting: this one is never needed
        await admin.from('trade_profiles').update(mark).eq('user_id', userId)
        continue
      }
      email = firstQuoteNudgeEmail({ name })
      counter = 'firstQuote'
    } else if (wantsHalfway) {
      const { count: paidJobs } = await admin.from('jobs').select('id', { count: 'exact', head: true }).eq('trade_user_id', userId).eq('status', 'paid')
      email = trialHalfwayEmail({ name, trialEnds: formatDateLong(ends) ?? 'the end of your trial', quotesSent: quotesSent ?? 0, paidJobs: paidJobs ?? 0 })
      mark = { trial_halfway_sent_at: at }
      counter = 'halfway'
    } else {
      email = trialEndedEmail({ name, endedOn: formatDateLong(ends) ?? '' })
      mark = { trial_ended_sent_at: at }
      counter = 'ended'
    }

    const r = await sendEmail(u.email as string, email)
    if (r.ok) {
      await admin.from('trade_profiles').update(mark).eq('user_id', userId)
      out[counter]++
    }
  }
  return out
}
