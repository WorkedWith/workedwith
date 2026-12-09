'use client'

import { useEffect } from 'react'

/**
 * Counts one real visit to a seeded listing or its claim page: only fires in a real browser, once the
 * page has been visible for 2 seconds or the visitor interacts, whichever comes first. Server renders,
 * link previews and most bots never get this far.
 */
export function SeededVisitBeacon({ token, page }: { token: string; page: 'profile' | 'claim' }) {
  useEffect(() => {
    let sent = false
    const send = () => {
      if (sent || document.visibilityState !== 'visible') return
      sent = true
      const body = JSON.stringify({ token, page })
      const ok = navigator.sendBeacon ? navigator.sendBeacon('/api/seeded/visit', new Blob([body], { type: 'application/json' })) : false
      if (!ok) void fetch('/api/seeded/visit', { method: 'POST', body, headers: { 'Content-Type': 'application/json' }, keepalive: true })
      cleanup()
    }
    const timer = setTimeout(send, 2000)
    const events = ['pointerdown', 'scroll', 'keydown'] as const
    events.forEach(e => window.addEventListener(e, send, { once: true, passive: true }))
    function cleanup() {
      clearTimeout(timer)
      events.forEach(e => window.removeEventListener(e, send))
    }
    return cleanup
  }, [token, page])
  return null
}
