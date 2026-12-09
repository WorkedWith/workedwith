import { NextResponse } from 'next/server'
import { createHash } from 'crypto'
import { headers } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

const PER_IP_PER_HOUR = 30

/** Records a real browser visit to a seeded listing (profile) or its claim page. Admins aren't counted. */
export async function POST(req: Request) {
  let token = ''
  let page = ''
  try {
    const body = JSON.parse(await req.text()) as { token?: unknown; page?: unknown }
    token = typeof body.token === 'string' ? body.token.slice(0, 100) : ''
    page = body.page === 'profile' || body.page === 'claim' ? body.page : ''
  } catch { /* ignore */ }
  if (!token || !page) return NextResponse.json({ ok: false }, { status: 400 })

  const admin = createAdminClient()
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (user) {
    const { data: u } = await admin.from('users').select('is_admin').eq('id', user.id).maybeSingle()
    if (u?.is_admin) return NextResponse.json({ ok: true })
  }

  const ip = (headers().get('x-forwarded-for') ?? 'unknown').split(',')[0].trim()
  const key = `seeded_visit:${createHash('sha256').update(ip).digest('hex').slice(0, 32)}`
  const { count } = await admin.from('rate_limit_events').select('id', { count: 'exact', head: true }).eq('key', key).gte('created_at', new Date(Date.now() - 3_600_000).toISOString())
  if ((count ?? 0) >= PER_IP_PER_HOUR) return NextResponse.json({ ok: true })
  await admin.from('rate_limit_events').insert({ key })

  // The profile page passes its slug, the claim page its claim token
  const { data: sp } = await admin.from('seeded_profiles').select('id').eq(page === 'claim' ? 'claim_token' : 'slug', token).eq('status', 'unclaimed').maybeSingle()
  if (!sp) return NextResponse.json({ ok: true })
  await admin.from('seeded_profile_visits').insert({ seeded_profile_id: sp.id as string, page: page as 'profile' | 'claim' })
  return NextResponse.json({ ok: true })
}
