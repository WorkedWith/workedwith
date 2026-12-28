import { createHash } from 'crypto'
import { cookies, headers } from 'next/headers'
import { APP_URL } from '@/lib/app-url'

const GRAPH_VERSION = 'v21.0'

/**
 * Meta Conversions API: the server copy of a browser event, with the same event ID so Meta counts it once.
 * Only for visitors who accepted marketing cookies, and only if META_CAPI_ACCESS_TOKEN is set (a secret,
 * kept in Vercel). Sends a SHA-256 hash of the email, never the email itself. Never throws.
 */
export async function sendMetaServerEvent(p: { event: 'CompleteRegistration' | 'Lead'; eventId: string | null | undefined; email: string | null | undefined; path: string; params?: Record<string, string> }): Promise<void> {
  try {
    const pixel = process.env.NEXT_PUBLIC_META_PIXEL_ID
    const token = process.env.META_CAPI_ACCESS_TOKEN
    if (!pixel || !token || !p.eventId || !/^[A-Za-z0-9-]{8,64}$/.test(p.eventId)) return
    const jar = cookies()
    if (jar.get('ww_consent')?.value !== 'marketing') return
    const h = headers()
    const userData: Record<string, unknown> = {}
    if (p.email) userData.em = [createHash('sha256').update(p.email.trim().toLowerCase()).digest('hex')]
    const ip = h.get('x-forwarded-for')?.split(',')[0]?.trim()
    if (ip) userData.client_ip_address = ip
    const ua = h.get('user-agent')
    if (ua) userData.client_user_agent = ua
    const fbp = jar.get('_fbp')?.value
    const fbc = jar.get('_fbc')?.value
    if (fbp) userData.fbp = fbp
    if (fbc) userData.fbc = fbc
    const body = {
      data: [{
        event_name: p.event,
        event_time: Math.floor(Date.now() / 1000),
        event_id: p.eventId,
        action_source: 'website',
        event_source_url: `${APP_URL}${p.path}`,
        user_data: userData,
        ...(p.params ? { custom_data: p.params } : {}),
      }],
      ...(process.env.META_TEST_EVENT_CODE ? { test_event_code: process.env.META_TEST_EVENT_CODE } : {}),
    }
    const ctrl = new AbortController()
    const t = setTimeout(() => ctrl.abort(), 3000)
    const res = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${pixel}/events?access_token=${encodeURIComponent(token)}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ctrl.signal,
    }).finally(() => clearTimeout(t))
    if (!res.ok) console.error('Meta Conversions API refused an event:', res.status, (await res.text()).slice(0, 300))
  } catch (err) {
    console.error('Meta Conversions API send failed:', err instanceof Error ? err.message : err)
  }
}
