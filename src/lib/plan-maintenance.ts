import type { createAdminClient } from '@/lib/supabase/admin'
import { refreshPlanState } from '@/lib/plan'

type AdminClient = ReturnType<typeof createAdminClient>

/**
 * Daily: lapse trials that have ended without a card (PRD 3). A trade who added a card is already
 * 'active' and is skipped. The trial emails are sent by runTradeLifecycleEmails.
 */
export async function runTrialMaintenance(admin: AdminClient): Promise<{ lapsed: number }> {
  const out = { lapsed: 0 }
  const { data } = await admin
    .from('trade_profiles')
    .select('user_id, trial_ends_at')
    .eq('subscription_status', 'trialing')
    .lte('trial_ends_at', new Date().toISOString())
    .limit(2000)

  for (const t of data ?? []) {
    const listed = await refreshPlanState(admin, t.user_id as string)
    if (!listed) out.lapsed++
  }
  return out
}
