'use server'

import { randomBytes } from 'crypto'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { ALL_TRADE_TERMS, parentTrade } from '@/lib/trade-types'
import { normaliseBusinessName, normalisePhone, normaliseEmail, sha256 } from '@/lib/seeded-hash'
import { outreachAllowed, outreachBlocker, sendOutreachStep, SEEDED_LIFETIME_DAYS_V42 } from '@/lib/seeded/v42'
import { cleanCompanyNumber, fetchCompany } from '@/lib/seeded/companies-house'
import type { SeededProfile } from '@/types/database'

export type CreateSeededProfileInput = {
  business_name: string
  trade_categories: string[]
  operating_areas: string[]
  contact_phone: string | null
  contact_email: string | null
  source_note: string | null
  bio?: string | null
  companies_house_number?: string | null
}

/** What happened to the day 0 email when the listing was saved. */
export type OutreachStatus = 'sent' | 'queued' | 'switched_off' | 'no_contact' | 'company_details_missing' | 'no_source'

export type CreateSeededProfileResult =
  | { success: true; profile: SeededProfile; outreach: OutreachStatus }
  | { success: false; error: string; code: 'unauthorized' | 'do_not_reseed' | 'validation' | 'server_error' }

function slugify(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 50)
}

export async function createSeededProfile(
  input: CreateSeededProfileInput,
): Promise<CreateSeededProfileResult> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { success: false, error: 'Not authenticated.', code: 'unauthorized' }

  const admin = createAdminClient()
  const { data: userData } = await admin.from('users').select('is_admin').eq('id', user.id).single()
  if (!userData?.is_admin) {
    return { success: false, error: 'Admin access required.', code: 'unauthorized' }
  }

  const businessName = input.business_name.trim()
  if (!businessName) {
    return { success: false, error: 'Business name is required.', code: 'validation' }
  }
  const picked = Array.from(new Set(input.trade_categories))
  if (picked.length === 0 || picked.length > 8 || !picked.every(t => ALL_TRADE_TERMS.includes(t))) {
    return { success: false, error: 'Please choose between 1 and 8 valid trades.', code: 'validation' }
  }
  // A specialism always brings its main trade with it, so the listing also
  // shows up when someone searches the main trade.
  const tradeCategories = [...picked]
  for (const t of picked) {
    const parent = parentTrade(t)
    if (parent && !tradeCategories.includes(parent)) tradeCategories.push(parent)
  }
  if (input.operating_areas.length === 0) {
    return { success: false, error: 'At least one operating area is required.', code: 'validation' }
  }

  const bio = (input.bio ?? '').trim()
  if (bio.length > 300) {
    return { success: false, error: 'Bio must be 300 characters or fewer.', code: 'validation' }
  }

  // ── do_not_reseed check (fail closed) ─────────────────────────
  const normName = normaliseBusinessName(businessName)
  const phoneHash = input.contact_phone ? sha256(normalisePhone(input.contact_phone)) : null
  const emailHash = input.contact_email ? sha256(normaliseEmail(input.contact_email)) : null

  const { data: nameMatch, error: nameErr } = await admin
    .from('do_not_reseed')
    .select('id')
    .eq('business_name_normalised', normName)
    .maybeSingle()
  if (nameErr) {
    console.error('do_not_reseed name query error:', nameErr)
    return { success: false, error: 'Could not verify the do-not-reseed list. Please try again.', code: 'server_error' }
  }
  if (nameMatch) {
    return { success: false, error: 'This business is on the do-not-reseed list.', code: 'do_not_reseed' }
  }

  if (phoneHash) {
    const { data: phoneMatch, error: phoneErr } = await admin
      .from('do_not_reseed')
      .select('id')
      .eq('phone_hash', phoneHash)
      .maybeSingle()
    if (phoneErr) {
      console.error('do_not_reseed phone query error:', phoneErr)
      return { success: false, error: 'Could not verify the do-not-reseed list. Please try again.', code: 'server_error' }
    }
    if (phoneMatch) {
      return { success: false, error: 'This phone number is on the do-not-reseed list.', code: 'do_not_reseed' }
    }
  }

  if (emailHash) {
    const { data: emailMatch, error: emailErr } = await admin
      .from('do_not_reseed')
      .select('id')
      .eq('email_hash', emailHash)
      .maybeSingle()
    if (emailErr) {
      console.error('do_not_reseed email query error:', emailErr)
      return { success: false, error: 'Could not verify the do-not-reseed list. Please try again.', code: 'server_error' }
    }
    if (emailMatch) {
      return { success: false, error: 'This email address is on the do-not-reseed list.', code: 'do_not_reseed' }
    }
  }

  // ── Unique slug ───────────────────────────────────────────────
  const baseSlug = slugify(businessName)
  let slug = baseSlug
  let attempt = 0

  while (true) {
    const candidate = attempt === 0 ? slug : `${baseSlug}-${attempt}`

    const [{ data: tp }, { data: sp }] = await Promise.all([
      admin.from('trade_profiles').select('id').eq('public_slug', candidate).maybeSingle(),
      admin.from('seeded_profiles').select('id').eq('slug', candidate).maybeSingle(),
    ])

    if (!tp && !sp) {
      slug = candidate
      break
    }

    attempt++
    if (attempt > 99) {
      return { success: false, error: 'Could not generate a unique slug.', code: 'server_error' }
    }
  }

  const claimToken = randomBytes(32).toString('hex')
  const now = new Date()
  const expiresAt = new Date(now.getTime() + SEEDED_LIFETIME_DAYS_V42 * 86_400_000).toISOString()
  // Companies House status decides whether outreach is allowed (PECR: limited companies only)
  const chNumber = input.companies_house_number ? cleanCompanyNumber(input.companies_house_number) : null
  const ch = chNumber ? await fetchCompany(chNumber) : null

  const { data: inserted, error: insertError } = await admin
    .from('seeded_profiles')
    .insert({
      slug,
      business_name: businessName,
      trade_category: tradeCategories[0],
      trade_categories: tradeCategories,
      operating_areas: input.operating_areas.map(a => a.trim().toUpperCase()),
      contact_phone: input.contact_phone || null,
      contact_email: input.contact_email || null,
      source_note: input.source_note || null,
      bio: bio || null,
      claim_token: claimToken,
      expires_at: expiresAt,
      companies_house_number: chNumber,
      companies_house_status: ch?.status ?? null,
      company_type: ch?.type ?? null,
      incorporated_on: ch?.createdOn ?? null,
      companies_house_checked_at: ch ? now.toISOString() : null,
    })
    .select()
    .single()

  if (insertError || !inserted) {
    console.error('create-seeded-profile insert error:', insertError)
    return { success: false, error: 'Failed to create the listing. Please try again.', code: 'server_error' }
  }

  // Day 0 goes out the moment the profile is saved. If sending fails, the nightly
  // run picks it up (initial_invite_sent_at stays null), so nothing is lost.
  const profile = inserted as unknown as SeededProfile
  let outreach: OutreachStatus = 'no_contact'

  if (profile.contact_email && outreachAllowed(profile)) {
    const block = outreachBlocker(profile)
    if (block === 'switched_off' || block === 'company_details_missing' || block === 'no_source') {
      outreach = block
    } else if (block) {
      outreach = 'no_contact'
    } else {
      const r = await sendOutreachStep(admin, profile, 'day0')
      outreach = r.ok ? 'sent' : 'queued'
    }
  }

  return { success: true, profile, outreach }
}
