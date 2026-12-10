import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { standingOf, STANDING_ERROR } from '@/lib/moderation/standing'

/** A red line across the top for a suspended or closed account, so they know why things are blocked. */
export async function AccountStandingBanner() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const standing = await standingOf(createAdminClient(), user.id)
  if (standing === 'ok') return null
  return <div role="alert" className="bg-red-700 px-4 py-3 text-center text-sm font-medium text-white">{STANDING_ERROR[standing]}</div>
}
