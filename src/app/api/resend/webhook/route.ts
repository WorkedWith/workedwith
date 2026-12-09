import { NextResponse } from 'next/server'
import { Resend } from 'resend'
import { createAdminClient } from '@/lib/supabase/admin'
import { normaliseBusinessName, normaliseEmail, normalisePhone, sha256 } from '@/lib/seeded-hash'
import type { SeededProfile } from '@/types/database'

/**
 * Resend webhook: a bounce or spam complaint on an outreach email stops outreach to that listing for
 * good and puts the business on the do not reseed list. Signature checked with RESEND_WEBHOOK_SECRET.
 */
export async function POST(req: Request) {
  const secret = process.env.RESEND_WEBHOOK_SECRET
  if (!secret) return NextResponse.json({ error: 'Not configured' }, { status: 503 })
  const payload = await req.text()
  let event: ReturnType<Resend['webhooks']['verify']>
  try {
    event = new Resend(process.env.RESEND_API_KEY).webhooks.verify({
      payload,
      headers: {
        id: req.headers.get('svix-id') ?? '',
        timestamp: req.headers.get('svix-timestamp') ?? '',
        signature: req.headers.get('svix-signature') ?? '',
      },
      webhookSecret: secret,
    })
  } catch {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
  }

  if (event.type !== 'email.bounced' && event.type !== 'email.complained') return NextResponse.json({ ok: true })
  const tags = event.data.tags ?? {}
  if (tags.kind !== 'seeded_outreach' || !tags.seeded_id) return NextResponse.json({ ok: true })

  const admin = createAdminClient()
  const { data: raw } = await admin.from('seeded_profiles').select('*').eq('id', tags.seeded_id).maybeSingle()
  const p = raw as unknown as SeededProfile | null
  if (!p) return NextResponse.json({ ok: true })
  const reason = event.type === 'email.bounced' ? 'bounced' : 'complained'
  await admin.from('seeded_profiles').update({ outreach_stopped: true, outreach_stopped_reason: reason }).eq('id', p.id)
  await admin.from('do_not_reseed').insert({
    business_name_normalised: normaliseBusinessName(p.business_name),
    phone_hash: p.contact_phone ? sha256(normalisePhone(p.contact_phone)) : null,
    email_hash: p.contact_email ? sha256(normaliseEmail(p.contact_email)) : null,
  })
  return NextResponse.json({ ok: true })
}
