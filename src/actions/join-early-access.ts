'use server'

import { sendMetaServerEvent } from '@/lib/meta/capi'

import { createClient } from '@supabase/supabase-js'
import { TRADE_TYPES } from '@/lib/trade-types'
import { sendEmail } from '@/lib/email/send'
import { earlyAccessConfirmation } from '@/lib/email/early-access'

export type EarlyAccessState = { ok: boolean; error?: string; name?: string; email?: string; isNew?: boolean; eventId?: string }

const clean = (v: FormDataEntryValue | null, max = 120): string => String(v ?? '').trim().slice(0, max)

export async function joinEarlyAccess(_prev: EarlyAccessState, form: FormData): Promise<EarlyAccessState> {
  const name = clean(form.get('name'))
  const businessName = clean(form.get('business_name'))
  const trade = clean(form.get('trade'))
  const postcode = clean(form.get('postcode'), 10).toUpperCase()
  const email = clean(form.get('email'), 200).toLowerCase()
  const mobile = clean(form.get('mobile'), 20)
  const limited = clean(form.get('is_limited_company'), 10)
  const consent = form.get('consent') === 'on'

  if (!name || !businessName || !trade || !postcode || !email) return { ok: false, error: 'Please fill in every field marked as needed.' }
  if (!(TRADE_TYPES as readonly string[]).includes(trade)) return { ok: false, error: 'Please choose your trade from the list.' }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: 'Please check your email address.' }
  if (!/^[A-Z]{1,2}[0-9][0-9A-Z]?\s?[0-9][A-Z]{2}$|^[A-Z]{1,2}[0-9][0-9A-Z]?$/.test(postcode)) return { ok: false, error: 'Please check your postcode.' }
  if (!['yes', 'no'].includes(limited)) return { ok: false, error: 'Please say whether your business is a limited company.' }
  if (!consent) return { ok: false, error: 'Please tick the box so we can email you when we open.' }

  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
  const { error } = await db.from('early_access').insert({
    name,
    business_name: businessName,
    trade,
    postcode,
    email,
    mobile: mobile || null,
    is_limited_company: limited,
    consent_to_email: consent,
    source: clean(form.get('source'), 60) || null,
  })
  // Already on the list: treat as a success rather than an error.
  if (error?.code === '23505') return { ok: true, name, email, isNew: false }
  if (error) {
    console.error('early access insert failed', error.message)
    return { ok: false, error: 'Something went wrong. Please try again, or email hello@workedwith.co.uk.' }
  }
  // A failed email never fails the sign up: they're already on the list.
  const sent = await sendEmail(email, earlyAccessConfirmation(name))
  if (!sent.ok) console.error('early access email failed', sent.error)
  const eventId = clean(form.get('meta_event_id'), 64) || undefined
  await sendMetaServerEvent({ event: 'CompleteRegistration', eventId, email, path: '/early-access', params: { content_name: 'early_access' } })
  return { ok: true, name, email, isNew: true, eventId }
}
