import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

/** Preview only, temporary: the latest emails Resend has sent and where each one got to. No bodies. */
export async function GET() {
  if (process.env.VERCEL_ENV !== 'preview') return NextResponse.json({ error: 'Preview only' }, { status: 404 })
  const res = await fetch('https://api.resend.com/emails?limit=60', { headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}` }, cache: 'no-store' })
  const body = (await res.json()) as { data?: { to?: string[]; subject?: string; last_event?: string; created_at?: string; from?: string }[] }
  return NextResponse.json({
    status: res.status,
    emails: (body.data ?? []).map(e => ({ at: e.created_at, to: e.to, from: e.from, subject: e.subject, last: e.last_event })),
    raw: body.data ? undefined : body,
  })
}
