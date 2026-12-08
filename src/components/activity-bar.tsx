'use client'

import { useEffect } from 'react'

type Win = Window & { __wwBusy?: { setup: boolean } }

let inFlight = 0
let tapTimer: ReturnType<typeof setTimeout> | null = null
let tapActive = false
let leaving = false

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
  if (headerOf(init, input, 'Next-Action')) return true
  if (headerOf(init, input, 'RSC') && !headerOf(init, input, 'Next-Router-Prefetch')) return true
  if (url.includes('/storage/v1/object') && (method === 'POST' || method === 'PUT')) return true
  return false
}

/** Taps that start something: links to another page, buttons and submits. Not tabs, toggles or menus. */
function startsWork(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false
  const el = target.closest('a[href], button, input[type="submit"], [role="button"]')
  if (!el || el.closest('[data-no-busy]')) return false
  if (el.matches('[role="tab"], [aria-expanded], [aria-haspopup], [disabled], [aria-disabled="true"]')) return false
  if (el instanceof HTMLAnchorElement) {
    const href = el.getAttribute('href') ?? ''
    if (!href || href.startsWith('#') || /^(mailto|tel|sms):/.test(href) || el.target === '_blank' || el.hasAttribute('download')) return false
    try {
      const u = new URL(href, window.location.href)
      if (u.origin === window.location.origin && u.pathname === window.location.pathname && u.search === window.location.search) return false
    } catch { return false }
  }
  // Plain buttons that only open something on the page hide again quickly if nothing starts loading
  return true
}

/** Sits on the top edge of the bottom menu when it is showing, otherwise on the bottom of the screen. */
function render() {
  const bar = document.getElementById('ww-busy')
  if (!bar) return
  const busy = leaving || inFlight > 0 || tapActive
  if (busy) {
    const menu = document.querySelector<HTMLElement>('nav[aria-label="Main"]')
    const r = menu && menu.getClientRects().length > 0 ? menu.getBoundingClientRect() : null
    bar.style.top = r ? `${Math.max(0, r.top - 2)}px` : ''
    bar.style.bottom = r ? '' : '0px'
  }
  bar.hidden = !busy
}

/**
 * One amber line, always in the same place, that starts the moment something is tapped and runs
 * until the save, send, upload or page change has finished.
 */
export function ActivityBar() {
  useEffect(() => {
    const w = window as Win
    if (!w.__wwBusy?.setup) {
      w.__wwBusy = { setup: true }
      const original = window.fetch.bind(window)
      window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
        const track = (() => { try { return isUserWork(input, init) } catch { return false } })()
        if (!track) return original(input, init)
        inFlight++
        render()
        try { return await original(input, init) } finally { inFlight = Math.max(0, inFlight - 1); render() }
      }
    }

    const onTap = (e: Event) => {
      if (!startsWork(e.target)) return
      tapActive = true
      render()
      // If nothing starts loading straight after the tap, it only opened something on the page: hide again
      if (tapTimer) clearTimeout(tapTimer)
      tapTimer = setTimeout(() => { tapActive = false; render() }, 450)
    }
    const onLeave = () => { leaving = true; render() }
    const onShow = () => { leaving = false; tapActive = false; inFlight = 0; render() }
    document.addEventListener('click', onTap, true)
    window.addEventListener('beforeunload', onLeave)
    window.addEventListener('pageshow', onShow)
    return () => {
      document.removeEventListener('click', onTap, true)
      window.removeEventListener('beforeunload', onLeave)
      window.removeEventListener('pageshow', onShow)
    }
  }, [])

  return (
    <div id="ww-busy" hidden className="tab-loading pointer-events-none fixed inset-x-0 z-[60] h-[3px] overflow-hidden" role="progressbar" aria-label="Loading">
      <span className="block h-full w-1/3 bg-brand-amber" />
    </div>
  )
}
