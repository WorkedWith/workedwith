'use client'

import { useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { NavLink } from '@/components/app-nav'

function active(pathname: string, href: string): boolean {
  if (href === '/dashboard') return pathname === '/dashboard'
  return pathname === href || pathname.startsWith(`${href}/`)
}

const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }

/** One simple line icon per tab. Unknown links fall back to a dot. */
function TabIcon({ href }: { href: string }): ReactNode {
  const box = 'h-6 w-6'
  switch (href) {
    case '/dashboard': // home
      return <svg viewBox="0 0 24 24" className={box} aria-hidden="true"><path {...stroke} d="M3.5 10.5 12 3.5l8.5 7M5.5 9v11h13V9M10 20v-6h4v6" /></svg>
    case '/jobs': // briefcase
    case '/my/jobs':
      return <svg viewBox="0 0 24 24" className={box} aria-hidden="true"><rect {...stroke} x="3" y="7" width="18" height="13" rx="2" /><path {...stroke} d="M8.5 7V5.5A1.5 1.5 0 0 1 10 4h4a1.5 1.5 0 0 1 1.5 1.5V7M3 12.5h18" /></svg>
    case '/search': // magnifying glass
    case '/find':
      return <svg viewBox="0 0 24 24" className={box} aria-hidden="true"><circle {...stroke} cx="10.5" cy="10.5" r="6.5" /><path {...stroke} d="m15.5 15.5 5 5" /></svg>
    case '/profile': // person
    case '/my/record':
      return <svg viewBox="0 0 24 24" className={box} aria-hidden="true"><circle {...stroke} cx="12" cy="8.5" r="4" /><path {...stroke} d="M4.5 20.5c1.3-3.6 4.2-5.5 7.5-5.5s6.2 1.9 7.5 5.5" /></svg>
    case '/settings': // cog
      return <svg viewBox="0 0 24 24" className={box} aria-hidden="true"><path {...stroke} d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" /><circle {...stroke} cx="12" cy="12" r="3" /></svg>
    default:
      return <span className="h-2 w-2 rounded-full bg-current" aria-hidden="true" />
  }
}

const HIDDEN = (pathname: string) =>
  ['/onboarding', '/verify', '/welcome'].some(p => pathname.startsWith(p)) || // setting up: tabs lead nowhere useful yet
  pathname.startsWith('/quotes/new') || /^\/quotes\/[^/]+\/edit/.test(pathname) // the quote builder has its own bar

/** On phones the main navigation is a bottom tab bar of icons (PRD 18). */
export function BottomTabBar({ links }: { links: NavLink[] }) {
  const pathname = usePathname() ?? ''
  const hidden = HIDDEN(pathname)
  // The tab just tapped: lit up straight away, with a loading line, until its page arrives
  const [pending, setPending] = useState<string | null>(null)
  useEffect(() => { setPending(null) }, [pathname])
  useEffect(() => {
    const clear = () => setPending(null)
    window.addEventListener('pageshow', clear)
    return () => window.removeEventListener('pageshow', clear)
  }, [])

  // Leave room at the bottom of every page so the bar never covers a Save or Continue button
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)')
    const apply = () => { document.body.style.paddingBottom = !hidden && mq.matches ? 'calc(56px + env(safe-area-inset-bottom))' : '' }
    apply()
    mq.addEventListener('change', apply)
    return () => { mq.removeEventListener('change', apply); document.body.style.paddingBottom = '' }
  }, [hidden])

  if (hidden) return null
  return (
    <nav aria-label="Main" aria-busy={pending ? true : undefined} className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden">
      {pending && <span className="tab-loading absolute inset-x-0 -top-px h-0.5 overflow-hidden" aria-hidden="true"><span className="block h-full w-1/3 bg-brand-amber" /></span>}
      <ul className="grid" style={{ gridTemplateColumns: `repeat(${links.length}, minmax(0, 1fr))` }}>
        {links.map(l => {
          const here = active(pathname, l.href)
          const on = pending ? pending === l.href : here
          return (
            <li key={l.href}>
              <Link href={l.href} aria-label={l.label} aria-current={here ? 'page' : undefined}
                onClick={() => { if (!here) setPending(l.href) }}
                className={`flex h-14 flex-col items-center justify-center gap-0.5 transition-transform active:scale-90 ${on ? 'text-brand-navy' : 'text-gray-400'}`}>
                <span className={`flex h-8 w-12 items-center justify-center rounded-full transition-colors ${pending === l.href ? 'bg-amber-100' : ''}`}><TabIcon href={l.href} /></span>
                <span className={`h-1 w-1 rounded-full ${on ? 'bg-brand-amber' : 'bg-transparent'}`} aria-hidden="true" />
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
