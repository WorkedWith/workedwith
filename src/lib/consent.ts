/**
 * Cookie consent (PECR / UK GDPR). Stored in a first party cookie so the server can read it too
 * (the Conversions API only sends for people who said yes). Values: 'marketing' (accepted) or 'essential'.
 */
export const CONSENT_COOKIE = 'ww_consent'
export const CONSENT_EVENT = 'ww-consent-change'
export const OPEN_SETTINGS_EVENT = 'ww-open-cookie-settings'

export type Consent = 'marketing' | 'essential'

export function readConsent(): Consent | null {
  if (typeof document === 'undefined') return null
  const m = document.cookie.match(/(?:^|;\s*)ww_consent=(marketing|essential)/)
  return (m?.[1] as Consent | undefined) ?? null
}

export function writeConsent(value: Consent): void {
  const secure = location.protocol === 'https:' ? '; Secure' : ''
  document.cookie = `${CONSENT_COOKIE}=${value}; Path=/; Max-Age=${60 * 60 * 24 * 365}; SameSite=Lax${secure}`
  window.dispatchEvent(new CustomEvent<Consent>(CONSENT_EVENT, { detail: value }))
}

export function openCookieSettings(): void {
  window.dispatchEvent(new Event(OPEN_SETTINGS_EVENT))
}
