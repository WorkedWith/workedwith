'use server'

import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { sendOutreach } from '@/lib/email/outreach'
import { outreachSamples } from '@/lib/seeded/outreach-samples'
import { APP_URL } from '@/lib/app-url'

/** Admin: send one outreach sample to the admin's own inbox, from the real outreach sender. */
export async function sendTestOutreach(id: string): Promise<{ success: true; to: string } | { success: false; error: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user?.email) return { success: false, error: 'Not signed in.' }
  const admin = createAdminClient()
  const { data: u } = await admin.from('users').select('is_admin').eq('id', user.id).maybeSingle()
  if (!u?.is_admin) return { success: false, error: 'Admin access required.' }
  const sample = outreachSamples().find(s => s.id === id)
  if (!sample) return { success: false, error: 'Unknown sample.' }
  const r = await sendOutreach(user.email, { ...sample.email, subject: `[Test] ${sample.email.subject}` }, {
    seededProfileId: 'test', step: sample.step,
    unsubscribeUrl: `${APP_URL}/api/seeded/unsubscribe/sample`, unsubscribeMailto: 'mailto:hello@workedwith.co.uk?subject=remove%20sample',
    force: true,
  })
  return r.ok ? { success: true, to: user.email } : { success: false, error: r.error }
}
