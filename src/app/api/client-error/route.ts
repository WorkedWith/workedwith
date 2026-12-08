import { NextResponse } from 'next/server'

/** Errors that happened in someone's browser, written to the server logs (Vercel) so they can be fixed. */
export async function POST(req: Request) {
  try {
    const text = (await req.text()).slice(0, 4000)
    const data = JSON.parse(text) as { message?: string; digest?: string; stack?: string; url?: string }
    console.error('Client error:', JSON.stringify({ ...data, ua: req.headers.get('user-agent')?.slice(0, 200) }))
  } catch {
    console.error('Client error: unreadable report')
  }
  return NextResponse.json({ ok: true })
}
