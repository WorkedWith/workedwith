import type { createAdminClient } from '@/lib/supabase/admin'

type AdminClient = ReturnType<typeof createAdminClient>

/** The founding offer: a 3 month free trial for the first 50 trades in these districts, by any route. */
export const FOUNDING_DISTRICTS = ['WA14', 'WA15']
export const FOUNDING_LIMIT = 50

/** "WA14 2AB" → "WA14" */
export const outwardCode = (postcode: string | null | undefined): string => {
  const p = (postcode ?? '').trim().toUpperCase()
  if (/\s/.test(p)) return p.split(/\s+/)[0]
  // "WA142AB" → "WA14"; a bare district like "WA14" stays as it is
  return /^[A-Z]{1,2}\d[A-Z\d]?\d[A-Z]{2}$/.test(p) ? p.slice(0, -3) : p
}

export const inFoundingArea = (areas: (string | null | undefined)[]) => areas.some(a => FOUNDING_DISTRICTS.includes(outwardCode(a)))

/** Founding trades so far: claimed listings, direct sign ups and early access sign ups together. */
export async function foundingTradeCount(admin: AdminClient): Promise<number> {
  const { count } = await admin.from('trade_profiles').select('user_id', { count: 'exact', head: true }).eq('founding_offer', true)
  return count ?? 0
}

/**
 * Whether a trade being created now is a founding trade. Early access members who were sent the
 * launch email with the founding line are honoured even once the 50 have gone.
 */
export async function isFoundingTrade(admin: AdminClient, p: { areas: string[]; email: string | null }): Promise<boolean> {
  if (p.email) {
    const { data: ea } = await admin.from('early_access').select('id').ilike('email', p.email.trim()).eq('launch_founding', true).limit(1)
    if (ea?.length) return true
  }
  return inFoundingArea(p.areas) && (await foundingTradeCount(admin)) < FOUNDING_LIMIT
}

/** Trial end for a trial starting now: 3 calendar months for founding trades, otherwise 30 days. */
export function trialEndFrom(start: Date, founding: boolean): Date {
  const end = new Date(start)
  if (founding) end.setMonth(end.getMonth() + 3)
  else end.setTime(end.getTime() + 30 * 86_400_000)
  return end
}
