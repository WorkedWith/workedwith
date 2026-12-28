import { readConsent } from '@/lib/consent'

/** Meta Pixel (dataset "WorkedWith website"). Public ID, set in Vercel as NEXT_PUBLIC_META_PIXEL_ID. */
export const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID ?? ''

type Fbq = ((...args: unknown[]) => void) & { callMethod?: unknown; queue?: unknown[] }
declare global {
  interface Window { fbq?: Fbq; _fbq?: Fbq }
}

/** A fresh event ID, shared by the browser event and the server (Conversions API) copy so Meta counts it once. */
export function newEventId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

/**
 * Send a standard event, only if the visitor accepted marketing cookies and the pixel is loaded.
 * Never pass personal data (names, emails, phone numbers) in params.
 */
export function trackMeta(event: 'CompleteRegistration' | 'Lead', params: Record<string, string | number>, eventId: string): void {
  if (!META_PIXEL_ID || readConsent() !== 'marketing' || typeof window.fbq !== 'function') return
  window.fbq('track', event, params, { eventID: eventId })
}
