'use server'

import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

/** Account settings toggle for tips and check ins from Adam. */
export async function setTipsEmails(on: boolean): Promise<{ ok: boolean }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { ok: false }
  await createAdminClient().from('users').update({ tips_emails: on }).eq('id', user.id)
  return { ok: true }
}
