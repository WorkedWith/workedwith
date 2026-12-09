import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { readTipsToken } from '@/lib/tips'
import { APP_URL } from '@/lib/app-url'

/** One click switch off from the mail app (List-Unsubscribe-Post). A browser visit gets the confirm page. */
export async function POST(_req: Request, { params }: { params: { token: string } }) {
  const userId = readTipsToken(params.token)
  if (!userId) return NextResponse.json({ ok: false }, { status: 400 })
  await createAdminClient().from('users').update({ tips_emails: false }).eq('id', userId)
  return NextResponse.json({ ok: true })
}

export async function GET(_req: Request, { params }: { params: { token: string } }) {
  return NextResponse.redirect(`${APP_URL}/tips-off/${encodeURIComponent(params.token)}`, 303)
}
