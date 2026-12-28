'use client'

import { useEffect, useRef, useState } from 'react'
import Script from 'next/script'
import { usePathname, useSearchParams } from 'next/navigation'
import { CONSENT_EVENT, readConsent, type Consent } from '@/lib/consent'
import { META_PIXEL_ID } from '@/lib/meta/pixel'

/**
 * Loads the Meta Pixel only after the visitor accepts marketing cookies. Before that nothing loads and
 * no Meta cookies are set. PageView fires on load and on every client side route change.
 * If consent is withdrawn, tracking stops and the Meta cookies are removed.
 */
export function MetaPixel() {
  const [consent, setConsent] = useState<Consent | null>(null)
  const pathname = usePathname()
  const search = useSearchParams()
  const first = useRef(true)

  useEffect(() => {
    setConsent(readConsent())
    const on = (e: Event) => {
      const value = (e as CustomEvent<Consent>).detail
      setConsent(value)
      if (value !== 'marketing') {
        window.fbq?.('consent', 'revoke')
        for (const name of ['_fbp', '_fbc']) {
          document.cookie = `${name}=; Path=/; Max-Age=0`
          document.cookie = `${name}=; Path=/; Max-Age=0; Domain=.${location.hostname.replace(/^www\./, '')}`
        }
      } else {
        window.fbq?.('consent', 'grant')
      }
    }
    window.addEventListener(CONSENT_EVENT, on)
    return () => window.removeEventListener(CONSENT_EVENT, on)
  }, [])

  // PageView on every client side navigation (the first one is sent by the base code)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    if (consent === 'marketing' && typeof window.fbq === 'function') window.fbq('track', 'PageView')
  }, [pathname, search, consent])

  if (!META_PIXEL_ID || consent !== 'marketing') return null
  return (
    <Script id="meta-pixel" strategy="afterInteractive">{`
!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
document,'script','https://connect.facebook.net/en_US/fbevents.js');
fbq('consent','grant');
fbq('init','${META_PIXEL_ID}');
fbq('track','PageView');
`}</Script>
  )
}
