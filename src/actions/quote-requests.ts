'use server'

import { headers } from 'next/headers'
import { createHash } from 'crypto'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { sendEmail } from '@/lib/email/send'
import { notify } from '@/lib/notify'
import { APP_URL } from '@/lib/app-url'
import { outreachAllowed } from '@/lib/seeded/v42'
import { quoteRequestClientEmail, quoteRequestDeclinedEmail, quoteRequestSeededEmail, quoteRequestTradeEmail } from '@/lib/email/templates-v42'
import type { SeededProfile } from '@/types/database'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const PER_VISITOR_PER_DAY = 5

export type RequestInput = {
  tradeProfileId?: string
  seededProfileId?: string
  name: string
  mobile: string
  email: string
  jobAddress: string
  jobPostcode: string
  description: string
  /** Hidden field; real people leave it empty */
  website?: string
}
export type RequestResult = { ok: true; businessName: string } | { ok: false; error: string; field?: keyof RequestInput }

const clean = (v: string | undefined, max: number) => (v ?? '').trim().slice(0, max)

/** A client asks a trade for a quote from their profile (PRD v4.3, replaces Email now). */
export async function submitQuoteRequest(input: RequestInput): Promise<RequestResult> {
  if (input.website) return { ok: true, businessName: '' } // bots: pretend it worked
  const name = clean(input.name, 120)
  const mobile = clean(input.mobile, 20)
  const email = clean(input.email, 200).toLowerCase()
  const jobAddress = clean(input.jobAddress, 300)
  const jobPostcode = clean(input.jobPostcode, 10).toUpperCase()
  const description = clean(input.description, 2000)
  if (description.length < 10) return { ok: false, error: 'Tell them a bit more about the job.', field: 'description' }
  if (!name) return { ok: false, error: 'Add your name.', field: 'name' }
  if (mobile.replace(/\D/g, '').length < 10) return { ok: false, error: 'Add your mobile number.', field: 'mobile' }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: 'Check your email address.', field: 'email' }
  if (!jobAddress) return { ok: false, error: 'Add the job address.', field: 'jobAddress' }

  const admin = createAdminClient()
  const ip = (headers().get('x-forwarded-for') ?? 'unknown').split(',')[0].trim()
  const key = `quote_request:${createHash('sha256').update(ip).digest('hex').slice(0, 32)}`
  const since = new Date(Date.now() - 86_400_000).toISOString()
  const { count } = await admin.from('rate_limit_events').select('id', { count: 'exact', head: true }).eq('key', key).gte('created_at', since)
  if ((count ?? 0) >= PER_VISITOR_PER_DAY) return { ok: false, error: 'You have sent a lot of requests today. Please try again tomorrow.' }
  await admin.from('rate_limit_events').insert({ key })

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const details = { clientName: name, clientMobile: mobile, clientEmail: email, jobAddress, jobPostcode: jobPostcode || null, description }
  const row = { client_name: name, client_mobile: mobile, client_email: email, job_address: jobAddress, job_postcode: jobPostcode || null, description, requested_by_user_id: user?.id ?? null }

  if (input.tradeProfileId && UUID_RE.test(input.tradeProfileId)) {
    const { data: tp } = await admin.from('trade_profiles').select('id, user_id, company_name, business_email').eq('id', input.tradeProfileId).maybeSingle()
    if (!tp) return { ok: false, error: 'We could not find that trade.' }
    if (tp.user_id === user?.id) return { ok: false, error: "That's your own profile." }
    const { data: req, error } = await admin.from('quote_requests').insert({ ...row, trade_profile_id: tp.id as string }).select('id').single()
    if (error || !req) return { ok: false, error: 'Something went wrong. Please try again.' }
    await admin.from('profile_contact_clicks').insert({ trade_profile_id: tp.id as string, kind: 'request', viewer_role: user ? 'member' : 'logged_out' })
    const businessName = (tp.company_name as string | null) ?? 'the trade'
    const { data: owner } = await admin.from('users').select('email').eq('id', tp.user_id as string).maybeSingle()
    const to = (tp.business_email as string | null) ?? (owner?.email as string | null)
    if (to) await sendEmail(to, quoteRequestTradeEmail({ ...details, requestId: req.id as string }), { replyTo: email })
    await notify(admin, tp.user_id as string, { type: 'quote_request', title: `Quote request from ${name}`, body: description.slice(0, 140), link: `/quotes/new?request=${req.id}` })
    await sendEmail(email, quoteRequestClientEmail({ clientName: name, businessName, description }))
    return { ok: true, businessName }
  }

  if (input.seededProfileId && UUID_RE.test(input.seededProfileId)) {
    const { data: sp } = await admin.from('seeded_profiles').select('*').eq('id', input.seededProfileId).maybeSingle()
    const seeded = sp as unknown as SeededProfile | null
    if (!seeded || seeded.status !== 'unclaimed' || !seeded.contact_email) return { ok: false, error: 'This business can’t take requests through WorkedWith yet.' }
    const { error } = await admin.from('quote_requests').insert({ ...row, seeded_profile_id: seeded.id })
    if (error) return { ok: false, error: 'Something went wrong. Please try again.' }
    await admin.from('profile_contact_clicks').insert({ seeded_profile_id: seeded.id, kind: 'request', viewer_role: user ? 'member' : 'logged_out' })
    // The claim link is outreach, so only for businesses we're allowed to contact (active limited companies)
    const claimUrl = outreachAllowed(seeded) ? `${APP_URL}/claim/${seeded.claim_token}` : null
    await sendEmail(seeded.contact_email, quoteRequestSeededEmail({ ...details, businessName: seeded.business_name, claimUrl }), { replyTo: email })
    await sendEmail(email, quoteRequestClientEmail({ clientName: name, businessName: seeded.business_name, description }))
    return { ok: true, businessName: seeded.business_name }
  }

  return { ok: false, error: 'We could not find that trade.' }
}

async function tradeOwnsRequest(requestId: string) {
  if (!UUID_RE.test(requestId)) return null
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const admin = createAdminClient()
  const { data: tp } = await admin.from('trade_profiles').select('id, company_name').eq('user_id', user.id).maybeSingle()
  if (!tp) return null
  const { data: req } = await admin.from('quote_requests').select('*').eq('id', requestId).eq('trade_profile_id', tp.id as string).maybeSingle()
  return req ? { admin, req, businessName: (tp.company_name as string | null) ?? 'The trade' } : null
}

/** The trade can't take a request on: the client is told politely. */
export async function declineQuoteRequest(requestId: string): Promise<{ ok: boolean; error?: string }> {
  const r = await tradeOwnsRequest(requestId)
  if (!r) return { ok: false, error: 'Request not found.' }
  if (r.req.status !== 'new') return { ok: true }
  await r.admin.from('quote_requests').update({ status: 'declined', responded_at: new Date().toISOString() }).eq('id', requestId)
  await sendEmail(r.req.client_email as string, quoteRequestDeclinedEmail({ businessName: r.businessName }))
  revalidatePath('/jobs')
  return { ok: true }
}
