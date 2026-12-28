'use client'

import { useEffect, useState } from 'react'
import { OPEN_SETTINGS_EVENT, readConsent, writeConsent } from '@/lib/consent'

/**
 * Cookie choice. Shown until the visitor picks; "Cookie settings" in the footer reopens it.
 * Essential cookies (sign in) always run. Marketing (Meta Pixel) only with a yes.
 */
export function CookieBanner() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (readConsent() === null) setOpen(true)
    const reopen = () => setOpen(true)
    window.addEventListener(OPEN_SETTINGS_EVENT, reopen)
    return () => window.removeEventListener(OPEN_SETTINGS_EVENT, reopen)
  }, [])
  if (!open) return null
  const choose = (v: 'marketing' | 'essential') => { writeConsent(v); setOpen(false) }
  return (
    <div role="dialog" aria-label="Cookie choice" className="fixed inset-x-3 bottom-3 z-[60] mx-auto max-w-xl rounded-2xl bg-white p-4 shadow-2xl ring-1 ring-gray-200 sm:p-5" style={{ marginBottom: 'env(safe-area-inset-bottom)' }}>
      <p className="text-sm font-semibold text-brand-navy">Cookies</p>
      <p className="mt-1 text-sm text-gray-600">
        We use essential cookies to keep you signed in. With your OK, we also use Meta&apos;s pixel to see how our adverts perform. <a href="/privacy#cookies" className="underline">More</a>
      </p>
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={() => choose('essential')} className="min-h-[44px] flex-1 rounded-xl border border-gray-300 px-3 text-sm font-semibold text-brand-navy">Essential only</button>
        <button type="button" onClick={() => choose('marketing')} className="min-h-[44px] flex-1 rounded-xl bg-brand-amber px-3 text-sm font-bold text-brand-navy">Accept all</button>
      </div>
    </div>
  )
}

export function CookieSettingsLink({ className = '' }: { className?: string }) {
  return <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_SETTINGS_EVENT))} className={className}>Cookie settings</button>
}
