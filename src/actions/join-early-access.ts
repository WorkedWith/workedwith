'use server'

import { sendMetaServerEvent } from '@/lib/meta/capi'

import { createClient } from '@supabase/supabase-js'
import { sendEmail } from '@/lib/email/send'
import { earlyAccessConfirmation } from '@/lib/email/early-access'

export type EarlyAccessState = { ok: boolean; error?: string; email?: string; isNew?: boolean; eventId?: string }

const clean = (v: FormDataEntryValue | null, max = 120): string => String(v ?? '').trim().slice(0, max)

export async function joinEarlyAccess(_prev: EarlyAccessState, form: FormData): Promise<EarlyAccessState> {
  const businessName = clean(form.get('business_name'))
  const email = clean(form.get('email'), 200).toLowerCase()
  const mobile = clean(form.get('mobile'), 20)

  if (!businessName || !email) return { ok: false, error: 'Please add your trading name and email.' }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: 'Please check your email address.' }
  if (mobile && !/^[+\d][\d\s()-]{8,18}$/.test(mobile)) return { ok: false, error: 'Please check your mobile number, or leave it blank.' }

  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
  // Joining the list is asking to be told when we open, so that is the consent recorded.
  const { error } = await db.from('early_access').insert({
    business_name: businessName,
    email,
    mobile: mobile || null,
    consent_to_email: true,
    source: clean(form.get('source'), 60) || null,
  })
  // Already on the list: treat as a success rather than an error.
  if (error?.code === '23505') return { ok: true, email, isNew: false }
  if (error) {
    console.error('early access insert failed', error.message)
    return { ok: false, error: 'Something went wrong. Please try again, or email hello@workedwith.co.uk.' }
  }
  // A failed email never fails the sign up: they're already on the list.
  const sent = await sendEmail(email, earlyAccessConfirmation())
  if (!sent.ok) console.error('early access email failed', sent.error)
  const eventId = clean(form.get('meta_event_id'), 64) || undefined
  await sendMetaServerEvent({ event: 'CompleteRegistration', eventId, email, path: '/early-access', params: { content_name: 'early_access' } })
  return { ok: true, email, isNew: true, eventId }
}
