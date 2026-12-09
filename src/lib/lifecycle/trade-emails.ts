import type { createAdminClient } from '@/lib/supabase/admin'
import type { OutreachEmail } from '@/lib/email/outreach'
import { sendNote } from '@/lib/email/outreach'
import { sendEmail } from '@/lib/email/send'
import { tipsOffPostUrl, tipsOffUrl } from '@/lib/tips'
import { nextSendSlot, londonDate, sevenAmOn } from '@/lib/seeded/v42'
import {
  dayMonth, finishSettingUpNote, firstQuoteNote, howsItGoingNote, lastDayEmail, sevenDaysLeftNote, trialEndedNote, welcomeNote,
} from '@/lib/email/trade-emails-v2'

type AdminClient = ReturnType<typeof createAdminClient>
const DAY = 86_400_000

/** Send a note from Adam to a trade, with the tips switch off link. Respects tips_emails unless always is set. */
export async function sendTradeNote(
  to: string, userId: string, kind: string, build: (unsubscribeUrl: string) => OutreachEmail,
  opts: { scheduledAt?: Date; force?: boolean } = {},
): Promise<boolean> {
  const r = await sendNote(to, build(tipsOffUrl(userId)), { kind, unsubscribeUrl: tipsOffPostUrl(userId), ...opts })
  if (!r.ok) console.error(`trade note ${kind} failed for ${userId}: ${r.error}`)
  return r.ok
}

/** Welcome note, on creating the trade profile. Always sent, even with tips off. */
export async function sendWelcomeNote(p: { to: string; userId: string; name: string | null; trialEndsAt: Date; founding: boolean }): Promise<boolean> {
  return sendTradeNote(p.to, p.userId, 'welcome', u => welcomeNote({ unsubscribeUrl: u, name: p.name, freeUntil: dayMonth(p.trialEndsAt), founding: p.founding }))
}

/**
 * Daily (08:00 UTC). Notes are scheduled for the next weekday 07:00 London, so each is judged at the
 * moment it will land. Each email goes once, recorded by its sent at column. Once a card is added
 * (the plan is active or a subscription exists) every trial email stops.
 * - finish setting up: confirmed email, no trade profile, a day after signing up, within 14 days
 * - first quote: trial day 3, no quote sent
 * - how's it going: the trial midpoint
 * - 7 days left: a week before the trial ends
 * - last day (account email): 07:00 on the day the trial ends, not moved for weekends
 * - trial ended: 3 days after the trial ended, within a week
 * Notes skip anyone who switched tips off. The last day email always sends.
 */
export async function runTradeLifecycleEmails(admin: AdminClient): Promise<Record<string, number>> {
  const out = { finishSetup: 0, firstQuote: 0, halfway: 0, sevenDays: 0, lastDay: 0, ended: 0 }
  const now = new Date()
  const slot = nextSendSlot(now)
  const at = slot.getTime()

  // ── Unfinished sign ups ──
  const { data: page } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 })
  const candidates = (page?.users ?? []).filter(u => {
    const meta = (u.user_metadata ?? {}) as { user_type?: string }
    const age = at - new Date(u.created_at).getTime()
    return meta.user_type === 'trade' && !!u.email_confirmed_at && !!u.email && age > DAY && age < 14 * DAY
  })
  if (candidates.length) {
    const ids = candidates.map(u => u.id)
    const [{ data: profiles }, { data: users }] = await Promise.all([
      admin.from('trade_profiles').select('user_id').in('user_id', ids),
      admin.from('users').select('id, full_name, signup_nudge_sent_at, tips_emails').in('id', ids),
    ])
    const hasProfile = new Set((profiles ?? []).map(p => p.user_id as string))
    const userById = new Map((users ?? []).map(u => [u.id as string, u]))
    for (const u of candidates) {
      const row = userById.get(u.id)
      if (hasProfile.has(u.id) || !row || row.signup_nudge_sent_at || row.tips_emails === false) continue
      const ok = await sendTradeNote(u.email as string, u.id, 'finish_setup', unsub => finishSettingUpNote({ unsubscribeUrl: unsub, name: (row.full_name as string | null) ?? null }), { scheduledAt: slot })
      if (ok) {
        await admin.from('users').update({ signup_nudge_sent_at: slot.toISOString() }).eq('id', u.id)
        out.finishSetup++
      }
    }
  }

  // ── Trial emails: trades still trialling with no card, or just lapsed ──
  const { data: trades } = await admin
    .from('trade_profiles')
    .select('user_id, subscription_status, stripe_subscription_id, trial_started_at, trial_ends_at, first_quote_nudge_sent_at, trial_halfway_sent_at, trial_7_days_sent_at, trial_last_day_sent_at, trial_ended_sent_at')
    .not('trial_started_at', 'is', null)
    .not('trial_ends_at', 'is', null)
    .is('stripe_subscription_id', null)
    .neq('subscription_status', 'active')
    .limit(5000)

  for (const t of trades ?? []) {
    const userId = t.user_id as string
    const start = new Date(t.trial_started_at as string).getTime()
    const end = new Date(t.trial_ends_at as string)
    const endMs = end.getTime()
    const trialing = t.subscription_status === 'trialing'
    // Midpoint and day 3 are judged at the time the note lands
    const day = Math.floor((at - start) / DAY) + 1

    type Due = 'firstQuote' | 'halfway' | 'sevenDays' | 'lastDay' | 'ended'
    let due: Due | null = null
    const lastDayAt = sevenAmOn(end)
    if (trialing && !t.trial_last_day_sent_at && londonDate(now) <= londonDate(end) && londonDate(slot) >= londonDate(end)) due = 'lastDay'
    else if (trialing && !t.trial_7_days_sent_at && at >= endMs - 7 * DAY && at < endMs - DAY) due = 'sevenDays'
    else if (trialing && !t.trial_halfway_sent_at && at >= start + (endMs - start) / 2 && at < endMs - 7 * DAY) due = 'halfway'
    else if (trialing && !t.first_quote_nudge_sent_at && day >= 3 && at < start + (endMs - start) / 2) due = 'firstQuote'
    else if (!trialing && !t.trial_ended_sent_at && at >= endMs + 3 * DAY && at < endMs + 7 * DAY) due = 'ended'
    if (!due) continue

    const { data: u } = await admin.from('users').select('email, full_name, tips_emails').eq('id', userId).maybeSingle()
    if (!u?.email) continue
    const email = u.email as string
    const name = (u.full_name as string | null) ?? null
    const freeUntil = dayMonth(end)
    const tipsOff = u.tips_emails === false

    if (due === 'lastDay') {
      // Account email: always sends. 07:00 on the end day, or straight away if that's passed
      const when = lastDayAt.getTime() > now.getTime() ? lastDayAt : undefined
      const r = await sendEmail(email, lastDayEmail(), { scheduledAt: when, tags: [{ name: 'kind', value: 'trial_last_day' }] })
      if (r.ok) {
        await admin.from('trade_profiles').update({ trial_last_day_sent_at: (when ?? now).toISOString() }).eq('user_id', userId)
        out.lastDay++
      }
      continue
    }
    if (tipsOff) continue

    const { count: quotes } = await admin.from('quotes').select('id', { count: 'exact', head: true }).eq('trade_user_id', userId).neq('status', 'draft')
    const mark = slot.toISOString()
    if (due === 'firstQuote') {
      if ((quotes ?? 0) > 0) {
        // Already quoting: this one is never needed
        await admin.from('trade_profiles').update({ first_quote_nudge_sent_at: mark }).eq('user_id', userId)
        continue
      }
      if (await sendTradeNote(email, userId, 'first_quote', unsub => firstQuoteNote({ unsubscribeUrl: unsub, name }), { scheduledAt: slot })) {
        await admin.from('trade_profiles').update({ first_quote_nudge_sent_at: mark }).eq('user_id', userId)
        out.firstQuote++
      }
      continue
    }
    if (due === 'ended') {
      if (await sendTradeNote(email, userId, 'trial_ended', unsub => trialEndedNote({ unsubscribeUrl: unsub, name, freeUntil }), { scheduledAt: slot })) {
        await admin.from('trade_profiles').update({ trial_ended_sent_at: mark }).eq('user_id', userId)
        out.ended++
      }
      continue
    }
    const { count: paid } = await admin.from('jobs').select('id', { count: 'exact', head: true }).eq('trade_user_id', userId).eq('status', 'paid')
    const fields = { name, freeUntil, quotes: quotes ?? 0, paid: paid ?? 0 }
    if (due === 'halfway') {
      if (await sendTradeNote(email, userId, 'halfway', unsub => howsItGoingNote({ unsubscribeUrl: unsub, ...fields }), { scheduledAt: slot })) {
        await admin.from('trade_profiles').update({ trial_halfway_sent_at: mark }).eq('user_id', userId)
        out.halfway++
      }
    } else if (await sendTradeNote(email, userId, 'seven_days', unsub => sevenDaysLeftNote({ unsubscribeUrl: unsub, ...fields }), { scheduledAt: slot })) {
      await admin.from('trade_profiles').update({ trial_7_days_sent_at: mark }).eq('user_id', userId)
      out.sevenDays++
    }
  }
  return out
}
