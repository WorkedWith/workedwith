'use server'

import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { sendNote } from '@/lib/email/outreach'
import { tradeNoteSamples } from '@/lib/email/trade-samples'
import { APP_URL } from '@/lib/app-url'

/** Admin: send one trade note sample to the admin's own inbox, from the real notes sender. */
export async function sendTestNote(id: string): Promise<{ success: true; to: string } | { success: false; error: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user?.email) return { success: false, error: 'Not signed in.' }
  const admin = createAdminClient()
  const { data: u } = await admin.from('users').select('is_admin').eq('id', user.id).maybeSingle()
  if (!u?.is_admin) return { success: false, error: 'Admin access required.' }
  const sample = tradeNoteSamples().find(s => s.id === id)
  if (!sample) return { success: false, error: 'Unknown sample.' }
  const r = await sendNote(user.email, { ...sample.email, subject: `[Test] ${sample.email.subject}` }, { kind: 'test', unsubscribeUrl: `${APP_URL}/api/tips/off/sample`, force: true })
  return r.ok ? { success: true, to: user.email } : { success: false, error: r.error }
}
