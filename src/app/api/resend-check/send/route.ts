import { NextResponse } from 'next/server'
import { Resend } from 'resend'

export const dynamic = 'force-dynamic'

/** Preview only, temporary: one plain test email to Adam, returning Resend's raw answer and the email's status. */
export async function GET() {
  if (process.env.VERCEL_ENV !== 'preview') return NextResponse.json({ error: 'Preview only' }, { status: 404 })
  const r = await new Resend(process.env.RESEND_API_KEY).emails.send({
    from: 'WorkedWith <hello@workedwith.co.uk>', to: 'adam@workedwith.co.uk',
    subject: `[Test] Delivery check ${new Date().toISOString().slice(11, 19)}`, text: 'If you can read this, WorkedWith email is reaching your Gmail.',
  })
  await new Promise(res => setTimeout(res, 4000))
  const id = r.data?.id
  const status = id ? await fetch(`https://api.resend.com/emails/${id}`, { headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}` } }).then(x => x.json()) : null
  return NextResponse.json({ send: r, status, keyEnds: process.env.RESEND_API_KEY?.slice(-4) })
}
