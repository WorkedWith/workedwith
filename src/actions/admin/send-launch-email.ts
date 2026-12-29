'use server'

import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { sendNote } from '@/lib/email/outreach'
import { launchDayNote } from '@/lib/email/trade-emails-v2'
import { inFoundingArea, outwardCode } from '@/lib/founding'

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
    .select('id, name, email, postcode')
    .eq('consent_to_email', true)
    .is('launch_email_sent_at', null)
    .limit(1000)

  let sent = 0, failed = 0
  for (const r of rows ?? []) {
    // Altrincham and Hale get the founding line, and it's honoured at sign up even after the first 50
    const founding = inFoundingArea([outwardCode((r.postcode as string | null) ?? '')])
    const res = await sendNote(r.email as string, launchDayNote({ name: (r.name as string | null) ?? null, founding }), {
      kind: 'launch', unsubscribeUrl: `mailto:hello@workedwith.co.uk?subject=remove`,
    })
    if (res.ok) {
      await admin.from('early_access').update({ launch_email_sent_at: new Date().toISOString(), launch_founding: founding }).eq('id', r.id as string)
      sent++
    } else failed++
  }
  return { ok: true, sent, failed }
}
