'use server'

import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { sendEmail } from '@/lib/email/send'
import { launchDayEmail } from '@/lib/email/trade-lifecycle'

export type LaunchSendResult = { ok: true; sent: number; failed: number } | { ok: false; error: string }

/**
 * Launch day: emails everyone on the early access list who agreed to be emailed and hasn't had it yet.
 * Safe to press twice: each person gets it once.
 */
export async function sendLaunchEmail(confirm: string): Promise<LaunchSendResult> {
  if (confirm.trim().toUpperCase() !== 'SEND') return { ok: false, error: 'Type SEND to confirm.' }
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: 'Not signed in.' }
  const admin = createAdminClient()
  const { data: caller } = await admin.from('users').select('is_admin').eq('id', user.id).single()
  if (!caller?.is_admin) return { ok: false, error: 'Admins only.' }

  const { data: rows } = await admin
    .from('early_access')
    .select('id, name, email')
    .eq('consent_to_email', true)
    .is('launch_email_sent_at', null)
    .limit(1000)

  let sent = 0, failed = 0
  for (const r of rows ?? []) {
    const res = await sendEmail(r.email as string, launchDayEmail({ name: r.name as string }))
    if (res.ok) {
      await admin.from('early_access').update({ launch_email_sent_at: new Date().toISOString() }).eq('id', r.id as string)
      sent++
    } else failed++
  }
  return { ok: true, sent, failed }
}
