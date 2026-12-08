'use client'

import { useEffect, useState } from 'react'

type Win = Window & { __wwFetchPatched?: boolean }
const listeners = new Set<(n: number) => void>()
let inFlight = 0
const bump = (d: number) => { inFlight = Math.max(0, inFlight + d); listeners.forEach(l => l(inFlight)) }

function headerOf(init: RequestInit | undefined, input: RequestInfo | URL, name: string): string | null {
  const h = init?.headers ?? (input instanceof Request ? input.headers : undefined)
  if (!h) return null
  if (h instanceof Headers) return h.get(name)
  if (Array.isArray(h)) return h.find(([k]) => k.toLowerCase() === name.toLowerCase())?.[1] ?? null
  const rec = h as Record<string, string>
  return rec[name] ?? rec[name.toLowerCase()] ?? null
}

/** Work the person started and is waiting on: saving, sending, uploading or opening a page. */
function isUserWork(input: RequestInfo | URL, init?: RequestInit): boolean {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  const method = (init?.method ?? (input instanceof Request ? input.method : 'GET')).toUpperCase()
  if (headerOf(init, input, 'Next-Action')) return true // server actions: save, send, upload
  if (headerOf(init, input, 'RSC') && !headerOf(init, input, 'Next-Router-Prefetch')) return true // opening a page
  if (url.includes('/storage/v1/object') && (method === 'POST' || method === 'PUT')) return true // photo uploads
  return false
}

/**
 * A thin amber line across the top of the screen while anything the person tapped is working,
 * so a tap never looks like it did nothing.
 */
export function ActivityBar() {
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const w = window as Win
    if (!w.__wwFetchPatched) {
      w.__wwFetchPatched = true
      const original = window.fetch.bind(window)
      window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
        const track = (() => { try { return isUserWork(input, init) } catch { return false } })()
        if (!track) return original(input, init)
        bump(1)
        try { return await original(input, init) } finally { bump(-1) }
      }
    }
    // Only show for waits long enough to notice, so quick actions don't flash
    let timer: ReturnType<typeof setTimeout> | null = null
    const onChange = (n: number) => {
      if (n > 0) { if (!timer) timer = setTimeout(() => setBusy(true), 120) }
      else { if (timer) clearTimeout(timer); timer = null; setBusy(false) }
    }
    listeners.add(onChange)
    // Full page loads (links, form posts, card payments) leave the page: show the bar until they do
    const onLeave = () => setBusy(true)
    const onShow = () => setBusy(false)
    window.addEventListener('beforeunload', onLeave)
    window.addEventListener('pageshow', onShow)
    return () => { listeners.delete(onChange); window.removeEventListener('beforeunload', onLeave); window.removeEventListener('pageshow', onShow) }
  }, [])

  if (!busy) return null
  return (
    <div className="tab-loading pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px] overflow-hidden" role="progressbar" aria-label="Loading">
      <span className="block h-full w-1/3 bg-brand-amber" />
    </div>
  )
}
