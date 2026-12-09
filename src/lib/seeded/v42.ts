import type { createAdminClient } from '@/lib/supabase/admin'
import { APP_URL } from '@/lib/app-url'
import { sendOutreach } from '@/lib/email/outreach'
import { outreachEmail, type OutreachFields, type OutreachStep } from './outreach-emails'
import { isLimitedCompany } from './companies-house'
import { workName } from '@/lib/trade-types'
import { normaliseBusinessName, normaliseEmail, normalisePhone, sha256 } from '@/lib/seeded-hash'
import type { SeededProfile } from '@/types/database'

type AdminClient = ReturnType<typeof createAdminClient>

/** A listing lives 90 days from its first email (or from creation if it is never emailed), then it is removed. */
export const SEEDED_LIFETIME_DAYS_V42 = 90
/** No more than this many outreach emails in one nightly run, so inboxes trust the sender. */
const DAILY_CAP = Number(process.env.OUTREACH_DAILY_CAP ?? 40)
/** The founding offer: 3 months free for the first 50 trades claimed in these districts. */
const FOUNDING_DISTRICTS = ['WA14', 'WA15']
const FOUNDING_LIMIT = 50

/** Later steps, latest first. Each counts from the day the day 0 email went out. */
const LATER: { step: Exclude<OutreachStep, 'day0' | 'day2'>; day: number; column: 'day14_sent_at' | 'reminder_1_sent_at' | 'reminder_2_sent_at' | 'reminder_3_sent_at' }[] = [
  { step: 'day80', day: 80, column: 'reminder_3_sent_at' },
  { step: 'day60', day: 60, column: 'reminder_2_sent_at' },
  { step: 'day30', day: 30, column: 'reminder_1_sent_at' },
  { step: 'day14', day: 14, column: 'day14_sent_at' },
]

/** Towns for the districts we seed first. Anything else shows the district code. */
const TOWNS: Record<string, string> = {
  WA14: 'Altrincham', WA15: 'Hale', WA13: 'Lymm', WA16: 'Knutsford', M33: 'Sale', SK9: 'Wilmslow',
  M20: 'Didsbury', M21: 'Chorlton', M23: 'Wythenshawe', M41: 'Urmston', SK8: 'Cheadle', WA3: 'Culcheth',
}

/** Outreach only to active limited companies with an email (PECR). Sole traders and partnerships never. */
export function outreachAllowed(p: SeededProfile): boolean {
  return p.source === 'admin' && !!p.contact_email && !!p.companies_house_number && p.companies_house_status === 'active' && isLimitedCompany(p.company_type)
}

/** The company details every outreach email must carry. Nothing sends until all three are set. */
export function companyDetails(): OutreachFields['company'] | null {
  const name = process.env.COMPANY_LEGAL_NAME?.trim()
  const number = process.env.COMPANY_NUMBER?.trim()
  const office = process.env.COMPANY_REGISTERED_OFFICE?.trim()
  return name && number && office ? { name, number, office } : null
}

export type OutreachBlock = 'switched_off' | 'not_allowed' | 'company_details_missing' | 'no_source' | 'stopped' | 'claimed'

/** Why a listing can't be emailed right now, or null if it can. */
export function outreachBlocker(p: SeededProfile): OutreachBlock | null {
  if (process.env.SEEDED_OUTREACH_ENABLED !== 'true') return 'switched_off'
  if (p.status !== 'unclaimed') return 'claimed'
  if (!outreachAllowed(p)) return 'not_allowed'
  if (p.outreach_stopped) return 'stopped'
  if (!p.source_note?.trim()) return 'no_source'
  if (!companyDetails()) return 'company_details_missing'
  return null
}

export async function foundingClaimedCount(admin: AdminClient): Promise<number> {
  const { count } = await admin.from('seeded_profiles').select('id', { count: 'exact', head: true }).eq('founding_offer_claimed', true)
  return count ?? 0
}

/** Worked out at send (or claim) time, so once 50 have claimed, new emails say 30 days. */
export function isFoundingListing(p: Pick<SeededProfile, 'operating_areas'>, claimedSoFar: number): boolean {
  return claimedSoFar < FOUNDING_LIMIT && (p.operating_areas ?? []).some(a => FOUNDING_DISTRICTS.includes(a.toUpperCase()))
}

async function realVisits(admin: AdminClient, id: string, opts: { since: string; page?: 'profile' }): Promise<number> {
  let q = admin.from('seeded_profile_visits').select('id', { count: 'exact', head: true }).eq('seeded_profile_id', id).gte('created_at', opts.since)
  if (opts.page) q = q.eq('page', opts.page)
  const { count } = await q
  return count ?? 0
}

/** Profile visits in the last 30 days, from real browsers only (not server renders or bots). */
export function profileVisits30(admin: AdminClient, id: string): Promise<number> {
  return realVisits(admin, id, { since: new Date(Date.now() - 30 * 86_400_000).toISOString(), page: 'profile' })
}

const tzOffsetMinutes = (d: Date): number => {
  const part = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', timeZoneName: 'shortOffset' }).formatToParts(d).find(p => p.type === 'timeZoneName')?.value ?? 'GMT'
  const m = part.match(/GMT([+-]\d+)?(?::(\d+))?/)
  return m && m[1] ? Number(m[1]) * 60 + Math.sign(Number(m[1])) * Number(m[2] ?? 0) : 0
}

/** The next weekday 07:00 in London, at or after now. Saturdays and Sundays move to Monday. */
export function nextSendSlot(now = new Date()): Date {
  for (let add = 0; add < 8; add++) {
    const day = new Date(now.getTime() + add * 86_400_000)
    const ymd = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' }).format(day)
    const weekday = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', weekday: 'short' }).format(day)
    if (weekday === 'Sat' || weekday === 'Sun') continue
    const guess = new Date(`${ymd}T07:00:00Z`)
    const slot = new Date(guess.getTime() - tzOffsetMinutes(guess) * 60_000)
    if (slot.getTime() >= now.getTime()) return slot
  }
  return now
}

/** The fields the emails need, for one listing. */
export async function outreachFields(admin: AdminClient, p: SeededProfile, claimedSoFar: number, expiresAt?: string): Promise<OutreachFields | null> {
  const company = companyDetails()
  if (!company) return null
  const district = (p.operating_areas ?? [])[0]?.toUpperCase() ?? ''
  return {
    business: p.business_name,
    trade: workName(p.trade_categories?.[0] ?? p.trade_category),
    area: TOWNS[district] ?? (district || 'your area'),
    source: p.source_note?.trim() ?? '',
    profileLink: `${APP_URL}/t/${p.slug}`,
    claimLink: `${APP_URL}/claim/${p.claim_token}`,
    removeLink: `${APP_URL}/claim/${p.claim_token}/remove`,
    removesOn: new Date(expiresAt ?? p.expires_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'Europe/London' }),
    views: await profileVisits30(admin, p.id),
    founding: isFoundingListing(p, claimedSoFar),
    company,
  }
}

export type StepResult = { ok: true } | { ok: false; reason: OutreachBlock | 'send_failed' }

/**
 * Send one step to one listing. scheduledAt sends it at that time (nightly run); without it, it goes
 * now (day 0 from the admin create action). Day 0 restarts the 90 day clock from the send time.
 */
export async function sendOutreachStep(admin: AdminClient, p: SeededProfile, step: OutreachStep, opts: { scheduledAt?: Date; claimedSoFar?: number } = {}): Promise<StepResult> {
  const block = outreachBlocker(p)
  if (block) return { ok: false, reason: block }
  const sendAt = opts.scheduledAt ?? new Date()
  const expiresAt = step === 'day0' ? new Date(sendAt.getTime() + SEEDED_LIFETIME_DAYS_V42 * 86_400_000).toISOString() : p.expires_at
  const fields = await outreachFields(admin, p, opts.claimedSoFar ?? await foundingClaimedCount(admin), expiresAt)
  if (!fields || !p.contact_email) return { ok: false, reason: 'company_details_missing' }
  const r = await sendOutreach(p.contact_email, outreachEmail(step, fields), {
    seededProfileId: p.id,
    step,
    unsubscribeUrl: `${APP_URL}/api/seeded/unsubscribe/${p.claim_token}`,
    unsubscribeMailto: `mailto:hello@workedwith.co.uk?subject=${encodeURIComponent(`remove ${p.claim_token}`)}`,
    scheduledAt: opts.scheduledAt?.toISOString(),
  })
  if (!r.ok) {
    console.error(`Outreach ${step} to ${p.id} failed:`, r.error)
    return { ok: false, reason: 'send_failed' }
  }
  const at = sendAt.toISOString()
  const update: Partial<SeededProfile> =
    step === 'day0' ? { initial_invite_sent_at: at, expires_at: expiresAt }
    : step === 'day2' ? { day2_sent_at: at }
    : step === 'day14' ? { day14_sent_at: at }
    : step === 'day30' ? { reminder_1_sent_at: at, day14_sent_at: p.day14_sent_at ?? at }
    : step === 'day60' ? { reminder_2_sent_at: at, reminder_1_sent_at: p.reminder_1_sent_at ?? at, day14_sent_at: p.day14_sent_at ?? at }
    : { reminder_3_sent_at: at, reminder_2_sent_at: p.reminder_2_sent_at ?? at, reminder_1_sent_at: p.reminder_1_sent_at ?? at, day14_sent_at: p.day14_sent_at ?? at }
  // Earlier steps that were missed are marked done (skipped), so they never send after a later one
  await admin.from('seeded_profiles').update(update).eq('id', p.id)
  return { ok: true }
}

const daysSince = (iso: string) => (Date.now() - new Date(iso).getTime()) / 86_400_000

/** Which step is due for a listing today, or null. Only ever one. */
async function dueStep(admin: AdminClient, p: SeededProfile): Promise<OutreachStep | null> {
  if (!p.initial_invite_sent_at) return 'day0'
  if (new Date(p.initial_invite_sent_at) > new Date()) return null // day 0 is scheduled, not sent yet
  const d = daysSince(p.initial_invite_sent_at)
  for (const s of LATER) if (d >= s.day && !p[s.column]) return s.step
  // Day 2 only for listings someone has actually looked at since day 0, and only before day 7
  if (!p.day2_sent_at && d >= 2 && d < 7 && await realVisits(admin, p.id, { since: p.initial_invite_sent_at }) > 0) return 'day2'
  return null
}

async function removeListing(admin: AdminClient, p: SeededProfile) {
  await admin.from('do_not_reseed').insert({
    business_name_normalised: normaliseBusinessName(p.business_name),
    phone_hash: p.contact_phone ? sha256(normalisePhone(p.contact_phone)) : null,
    email_hash: p.contact_email ? sha256(normaliseEmail(p.contact_email)) : null,
  })
  await admin.from('seeded_profiles').delete().eq('id', p.id)
}

/**
 * Nightly: removals, then outreach. Emails are scheduled for 07:00 on the next weekday (London).
 * Follow ups go first, then day 0 for the oldest listings, never more than DAILY_CAP in one run.
 */
export async function runSeededMaintenance(admin: AdminClient): Promise<Record<string, number>> {
  const out: Record<string, number> = { removed: 0, held: 0, day0: 0, day2: 0, day14: 0, day30: 0, day60: 0, day80: 0, failed: 0, capped: 0 }
  const { data } = await admin.from('seeded_profiles').select('*').eq('status', 'unclaimed').order('created_at', { ascending: true })
  const listings = (data ?? []) as unknown as SeededProfile[]
  const now = new Date()

  const live: SeededProfile[] = []
  for (const p of listings) {
    // A listing that will be emailed but hasn't been yet stays up: its 90 days start with day 0
    const waiting = outreachAllowed(p) && !p.initial_invite_sent_at && !p.outreach_stopped
    if (waiting) {
      if (new Date(p.expires_at).getTime() < now.getTime() + 30 * 86_400_000) {
        await admin.from('seeded_profiles').update({ expires_at: new Date(now.getTime() + SEEDED_LIFETIME_DAYS_V42 * 86_400_000).toISOString() }).eq('id', p.id)
        out.held++
      }
      live.push(p)
      continue
    }
    if (new Date(p.expires_at) <= now) {
      await removeListing(admin, p)
      out.removed++
      continue
    }
    live.push(p)
  }

  if (process.env.SEEDED_OUTREACH_ENABLED !== 'true' || !companyDetails()) return out
  const slot = nextSendSlot(now)
  const claimedSoFar = await foundingClaimedCount(admin)

  const followUps: { p: SeededProfile; step: OutreachStep }[] = []
  const firsts: SeededProfile[] = []
  for (const p of live) {
    if (outreachBlocker(p)) continue
    const step = await dueStep(admin, p)
    if (step === 'day0') firsts.push(p)
    else if (step) followUps.push({ p, step })
  }

  let sent = 0
  for (const { p, step } of [...followUps, ...firsts.map(p => ({ p, step: 'day0' as OutreachStep }))]) {
    if (sent >= DAILY_CAP) { out.capped++; continue }
    const r = await sendOutreachStep(admin, p, step, { scheduledAt: slot, claimedSoFar })
    if (r.ok) { out[step]++; sent++ } else out.failed++
  }
  return out
}
