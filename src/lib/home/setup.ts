import type { createAdminClient } from '@/lib/supabase/admin'
import type { Checklist } from './trade-home'

type AdminClient = ReturnType<typeof createAdminClient>

export type SetupStep = { key: keyof Checklist; label: string; note: string; href: string }

/** The four set up steps, in the order a new trade should do them. Shared by the welcome screen and home. */
export const SETUP_STEPS: SetupStep[] = [
  { key: 'profile', label: 'Build your profile', note: 'Business name, business email and the areas you cover.', href: '/profile/business' },
  { key: 'bio', label: 'Write your business bio', note: 'A few lines clients read on your profile.', href: '/profile/edit#bio' },
  { key: 'bank', label: 'Choose where clients pay you', note: 'Only shown to clients on your own quotes and invoices.', href: '/profile/getting-paid' },
  { key: 'firstQuote', label: 'Send your first quote', note: 'From your phone, in a couple of minutes.', href: '/quotes/new' },
]

/** Just the checklist, for pages that don't need the rest of the home figures. */
export async function getSetupChecklist(admin: AdminClient, userId: string): Promise<Checklist> {
  const [{ data: tp }, { count: bank }, { count: quotes }] = await Promise.all([
    admin.from('trade_profiles').select('company_name, business_email, operating_areas, bio').eq('user_id', userId).maybeSingle(),
    admin.from('trade_bank_accounts').select('id', { count: 'exact', head: true }).eq('trade_id', userId),
    admin.from('quotes').select('id', { count: 'exact', head: true }).eq('trade_user_id', userId).neq('status', 'draft'),
  ])
  return {
    profile: !!tp?.company_name && !!tp?.business_email && ((tp?.operating_areas as string[] | null) ?? []).length > 0,
    bank: (bank ?? 0) > 0,
    bio: !!((tp?.bio as string | null) ?? '').trim(),
    firstQuote: (quotes ?? 0) > 0,
  }
}
