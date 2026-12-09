import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { sendOutreach } from '@/lib/email/outreach'
import { outreachSamples } from '@/lib/seeded/outreach-samples'
import { APP_URL } from '@/lib/app-url'

export const dynamic = 'force-dynamic'

const TO = 'adam@workedwith.co.uk'

/**
 * Preview deployments only: sends every outreach sample to Adam, from the real outreach sender, so the
 * emails can be checked in a real inbox before outreach is switched on. Never runs on the live site,
 * only ever sends to one fixed address, and at most once every 10 minutes.
 */
export async function GET() {
  if (process.env.VERCEL_ENV !== 'preview') return NextResponse.json({ error: 'Preview only' }, { status: 404 })
  const admin = createAdminClient()
  const key = 'outreach_test_send'
  const { count } = await admin.from('rate_limit_events').select('id', { count: 'exact', head: true }).eq('key', key).gte('created_at', new Date(Date.now() - 600_000).toISOString())
  if ((count ?? 0) > 0) return NextResponse.json({ error: 'Sent in the last 10 minutes' }, { status: 429 })
  await admin.from('rate_limit_events').insert({ key })
  const results: Record<string, string> = {}
  // The time makes every test unique: Resend quietly drops an exact repeat sent to the same address
  const stamp = new Date().toLocaleTimeString('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit' })
  for (const s of outreachSamples()) {
    const r = await sendOutreach(TO, { ...s.email, subject: `[Test ${s.id} ${stamp}] ${s.email.subject}` }, {
      seededProfileId: 'test', step: s.step,
      unsubscribeUrl: `${APP_URL}/api/seeded/unsubscribe/sample`, unsubscribeMailto: 'mailto:hello@workedwith.co.uk?subject=remove%20sample',
      force: true,
    })
    results[s.id] = r.ok ? 'sent' : r.error
  }
  return NextResponse.json({ to: TO, results })
}
