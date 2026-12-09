import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { sendNote } from '@/lib/email/outreach'
import { sendEmail } from '@/lib/email/send'
import { tradeNoteSamples, TRADE_ACCOUNT_SAMPLES } from '@/lib/email/trade-samples'
import { APP_URL } from '@/lib/app-url'

export const dynamic = 'force-dynamic'

const TO = 'adam@workedwith.co.uk'

/**
 * Preview deployments only: sends every trade note and trade account email sample to Adam, from the
 * real senders. Never runs on the live site, only sends to one fixed address, at most every 10 minutes.
 */
export async function GET() {
  if (process.env.VERCEL_ENV !== 'preview') return NextResponse.json({ error: 'Preview only' }, { status: 404 })
  const admin = createAdminClient()
  const key = 'trade_emails_test_send'
  const { count } = await admin.from('rate_limit_events').select('id', { count: 'exact', head: true }).eq('key', key).gte('created_at', new Date(Date.now() - 600_000).toISOString())
  if ((count ?? 0) > 0) return NextResponse.json({ error: 'Sent in the last 10 minutes' }, { status: 429 })
  await admin.from('rate_limit_events').insert({ key })
  const results: Record<string, string> = {}
  // The time makes every test unique: Resend quietly drops an exact repeat sent to the same address
  const stamp = new Date().toLocaleTimeString('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit' })
  for (const s of tradeNoteSamples()) {
    const r = await sendNote(TO, { ...s.email, subject: `[Test ${s.id} ${stamp}] ${s.email.subject}` }, { kind: 'test', unsubscribeUrl: `${APP_URL}/api/tips/off/sample`, force: true })
    results[s.id] = r.ok ? 'sent' : r.error
    await new Promise(res => setTimeout(res, 600))
  }
  for (const s of TRADE_ACCOUNT_SAMPLES) {
    const r = await sendEmail(TO, { ...s.content, subject: `[Test ${s.id} ${stamp}] ${s.content.subject}` }, { force: true })
    results[s.id] = r.ok ? 'sent' : r.error
    await new Promise(res => setTimeout(res, 600))
  }
  return NextResponse.json({ to: TO, results })
}
