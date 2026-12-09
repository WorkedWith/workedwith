'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

/** Admin "Stop emails" switch on a seeded listing: no more outreach, for good (or until switched back on). */
export async function setOutreachStopped(id: string, stopped: boolean, reason: 'replied' | 'manual'): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: 'Not signed in.' }
  const admin = createAdminClient()
  const { data: u } = await admin.from('users').select('is_admin').eq('id', user.id).maybeSingle()
  if (!u?.is_admin) return { ok: false, error: 'Admin access required.' }
  await admin.from('seeded_profiles').update({ outreach_stopped: stopped, outreach_stopped_reason: stopped ? reason : null }).eq('id', id)
  revalidatePath('/admin/seeded-profiles')
  return { ok: true }
}
