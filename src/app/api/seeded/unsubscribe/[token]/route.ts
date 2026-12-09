import { NextResponse } from 'next/server'
import { removeSeededProfile } from '@/actions/remove-seeded-profile'
import { APP_URL } from '@/lib/app-url'

/**
 * The List-Unsubscribe address on outreach emails. Mail apps POST here for one click unsubscribe
 * (RFC 8058): the listing is removed exactly as the remove page's confirm button does. A person
 * opening the link in a browser gets the confirm page.
 */
export async function POST(_req: Request, { params }: { params: { token: string } }) {
  const r = await removeSeededProfile(params.token)
  // Already removed or unknown still counts as unsubscribed: nothing more will be sent
  return NextResponse.json({ ok: r.success || r.code !== 'server_error' }, { status: r.success || r.code !== 'server_error' ? 200 : 500 })
}

export async function GET(_req: Request, { params }: { params: { token: string } }) {
  return NextResponse.redirect(`${APP_URL}/claim/${encodeURIComponent(params.token)}/remove`, 303)
}
