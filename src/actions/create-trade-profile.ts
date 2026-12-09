'use server'

import { recordSignal } from '@/lib/integrity/evaluate'
import { sendEmail } from '@/lib/email/send'
import { welcomeTradeEmail } from '@/lib/email/trade-lifecycle'
import { formatDateLong } from '@/lib/email/format'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { TRADE_TYPES, ALL_TRADE_TERMS } from '@/lib/trade-types'
import { foundingClaimedCount, isFoundingListing } from '@/lib/seeded/v42'
import type { SeededProfile } from '@/types/database'

export type CreateTradeProfileInput = {
  trade_types: string[]
  /** What they do, when Other is ticked */
  other_trade?: string
  company_name: string
  bio: string
  username: string
  operating_areas: string[]
  seeded_token?: string
}

export type CreateTradeProfileResult =
  | { success: true }
  | { success: false; error: string; field?: keyof CreateTradeProfileInput }

const UK_DISTRICT_RE = /^[A-Z]{1,2}\d[A-Z0-9]?$/i
const USERNAME_RE = /^[a-z0-9-]{3,30}$/

function normaliseUKPhone(phone: string): string {
  const s = phone.replace(/[\s\-\(\)\.]/g, '')
  if (s.startsWith('+44')) return s
  if (s.startsWith('0044')) return '+44' + s.slice(4)
  if (s.startsWith('00')) return '+' + s.slice(2)
  if (s.startsWith('0')) return '+44' + s.slice(1)
  return s
}

export async function createTradeProfile(
  input: CreateTradeProfileInput,
): Promise<CreateTradeProfileResult> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { success: false, error: 'You must be signed in.' }
  }

  const admin = createAdminClient()
  const { data: userData } = await admin.from('users').select('*').eq('id', user.id).single()

  if (!userData || userData.verification_tier === 'unverified') {
    return { success: false, error: 'Phone verification is required before creating a profile.' }
  }

  const trade_types = Array.from(new Set((input.trade_types ?? []).map(t => t.trim()).filter(Boolean))).slice(0, 8)
  const other_trade = trade_types.includes('Other') ? (input.other_trade ?? '').trim().slice(0, 40) : ''
  const company_name = input.company_name.trim()
  const bio = input.bio.trim()
  const username = input.username.trim().toLowerCase()
  const operating_areas = input.operating_areas.map(d => d.trim().toUpperCase())

  if (!company_name) {
    return { success: false, error: 'Add your business or trading name. It is the heading on your profile.', field: 'company_name' }
  }
  if (company_name.length > 80) {
    return { success: false, error: 'Business name must be 80 characters or fewer.', field: 'company_name' }
  }

  if (trade_types.length === 0) {
    return { success: false, error: 'Pick at least one trade.', field: 'trade_types' }
  }
  if (!trade_types.every(t => (TRADE_TYPES as readonly string[]).includes(t))) {
    return { success: false, error: 'Please pick your trades from the list.', field: 'trade_types' }
  }
  if (trade_types.includes('Other') && !other_trade) {
    return { success: false, error: 'Tell us what your trade is.', field: 'other_trade' }
  }

  if (operating_areas.length === 0 || !operating_areas.every(d => UK_DISTRICT_RE.test(d))) {
    return { success: false, error: 'Please add at least one postcode district where you work.', field: 'operating_areas' }
  }

  if (bio.length > 300) {
    return { success: false, error: 'Bio must be 300 characters or fewer.', field: 'bio' }
  }

  if (!USERNAME_RE.test(username)) {
    return {
      success: false,
      error: 'Username must be 3 to 30 characters, letters, numbers, and hyphens only.',
      field: 'username',
    }
  }

  // Second uniqueness guard (real-time check is first, this is defence-in-depth)
  const { data: existingUsername } = await admin
    .from('trade_profiles')
    .select('*')
    .eq('public_slug', username)
    .maybeSingle()

  if (existingUsername) {
    return { success: false, error: 'This username is already taken.', field: 'username' }
  }

  // ── Seeded profile claim check ────────────────────────────────
  let seededProfile: SeededProfile | null = null
  if (input.seeded_token) {
    const { data: raw } = await admin
      .from('seeded_profiles')
      .select('*')
      .eq('claim_token', input.seeded_token)
      .maybeSingle()

    if (!raw) {
      return { success: false, error: 'The seeded profile claim link is invalid or has expired.' }
    }

    const sp = raw as unknown as SeededProfile

    if (sp.status !== 'unclaimed') {
      return { success: false, error: 'This listing has already been claimed or removed.' }
    }

    if (new Date(sp.expires_at) < new Date()) {
      return { success: false, error: 'This claim link has expired.' }
    }

    // Identity check: phone takes priority; fall back to email
    const userPhone = userData.phone as string | null
    const userPhoneVerified = userData.phone_verified as boolean
    const userEmail = (userData.email as string).trim().toLowerCase()

    if (sp.contact_phone) {
      const spPhoneE164 = normaliseUKPhone(sp.contact_phone)
      if (!userPhoneVerified || userPhone !== spPhoneE164) {
        return {
          success: false,
          error: 'Your verified phone number does not match this listing. Make sure you have verified the number on file for this business.',
        }
      }
    } else if (sp.contact_email) {
      // For the email path, require the address to be confirmed
      const { data: { user: authUser } } = await admin.auth.admin.getUserById(user.id)
      if (!authUser?.email_confirmed_at) {
        return {
          success: false,
          error: 'Please confirm your email address before claiming this listing.',
        }
      }
      if (userEmail !== sp.contact_email.trim().toLowerCase()) {
        return {
          success: false,
          error: 'Your account email does not match this listing. Sign in with the email address on file for this business.',
        }
      }
    } else {
      return {
        success: false,
        error: 'This listing has no contact details and cannot be claimed.',
      }
    }

    seededProfile = sp
  }

  // Founding offer: one of the first 50 claims in WA14 or WA15 gets 3 months free, not 30 days
  const founding = seededProfile ? isFoundingListing(seededProfile, await foundingClaimedCount(admin)) : false
  const trialEndsAt = new Date()
  if (founding) trialEndsAt.setMonth(trialEndsAt.getMonth() + 3)
  else trialEndsAt.setTime(trialEndsAt.getTime() + 30 * 86_400_000)

  // A claimed listing keeps every trade it was listed under, not only the first
  const allTradeTypes = [...trade_types]
  if (seededProfile) {
    const listed = seededProfile.trade_categories?.length ? seededProfile.trade_categories : [seededProfile.trade_category]
    for (const t of listed) {
      if ((ALL_TRADE_TERMS as readonly string[]).includes(t) && !allTradeTypes.includes(t)) allTradeTypes.push(t)
    }
  }

  const { error: insertError } = await admin.from('trade_profiles').insert({
    user_id: user.id,
    trade_types: allTradeTypes,
    other_trade: other_trade || null,
    company_name: company_name || null,
    public_slug: username,
    bio: bio || null,
    operating_areas,
    // Joining or claiming starts the 30 day free trial (PRD 3, 16); a founding offer listing gets 3 months
    trial_started_at: new Date().toISOString(),
    trial_ends_at: trialEndsAt.toISOString(),
    subscription_status: 'trialing',
    is_searchable: true,
    business_email: seededProfile?.contact_email ?? user.email ?? null,
  })

  if (insertError) {
    if (insertError.code === '23505') {
      return { success: false, error: 'This username is already taken.', field: 'username' }
    }
    return { success: false, error: 'Failed to create your profile. Please try again.' }
  }

  const { error: updateError } = await admin
    .from('users')
    .update({ user_type: 'trade' })
    .eq('id', user.id)

  if (updateError) {
    return {
      success: false,
      error: 'Profile created but account update failed. Please contact support.',
    }
  }

  // Mark seeded profile as claimed (non-fatal if it fails)
  if (seededProfile) {
    admin
      .from('seeded_profiles')
      .update({ status: 'claimed', claimed_by_user_id: user.id, founding_offer_claimed: founding })
      .eq('id', seededProfile.id)
      .then(({ error }) => {
        if (error) console.error('Failed to mark seeded profile claimed (non-fatal):', error)
      })
  }

  if (user.email) {
    const [{ data: tpRow }, { data: uRow }] = await Promise.all([
      admin.from('trade_profiles').select('trial_ends_at').eq('user_id', user.id).maybeSingle(),
      admin.from('users').select('full_name').eq('id', user.id).maybeSingle(),
    ])
    const trialEnds = formatDateLong((tpRow?.trial_ends_at as string | null) ?? new Date(Date.now() + 30 * 86_400_000)) ?? 'the end of your trial'
    const r = await sendEmail(user.email, welcomeTradeEmail({ name: (uRow?.full_name as string | null) ?? '', trialEnds }))
    if (!r.ok) console.error('Welcome email failed (non-fatal):', r.error)
  }

  await recordSignal(admin, user.id, 'signup')

  return { success: true }
}
