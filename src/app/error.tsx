'use client'

import { useEffect } from 'react'

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  // Send what broke to the server logs, so phone only errors can be found and fixed
  useEffect(() => {
    try {
      const body = JSON.stringify({ message: error.message, digest: error.digest, stack: error.stack?.slice(0, 2000), url: window.location.href })
      const sent = navigator.sendBeacon ? navigator.sendBeacon('/api/client-error', body) : false
      if (!sent) void fetch('/api/client-error', { method: 'POST', body, keepalive: true })
    } catch { /* never let reporting break the error page */ }
  }, [error])

  return (
    <main className="min-h-screen bg-brand-navy flex flex-col items-center px-4 pb-10 pt-8 sm:justify-center sm:py-12 text-center">
      <a href="/" className="text-2xl font-bold tracking-tight text-white">
        Worked<span className="text-brand-amber">With</span>
      </a>
      <h1 className="mt-10 text-2xl font-bold text-white">Something went wrong</h1>
      <p className="mt-3 text-sm text-white/60">
        An unexpected error occurred. Please try again or contact{' '}
        <a href="mailto:hello@workedwith.co.uk" className="text-brand-amber hover:underline">
          hello@workedwith.co.uk
        </a>{' '}
        if the problem continues.
      </p>
      {(error.digest || error.message) && (
        <p className="mt-4 max-w-sm break-words text-xs text-white/40">Reference: {(error.digest ?? error.message).slice(0, 120)}</p>
      )}
      <div className="mt-8 flex gap-4">
        <button
          onClick={reset}
          className="inline-flex min-h-[44px] items-center rounded-xl bg-brand-amber px-6 text-sm font-semibold text-brand-navy hover:bg-amber-400 transition-colors"
        >
          Try again
        </button>
        <a
          href="/"
          className="inline-flex min-h-[44px] items-center rounded-xl border border-white/20 px-6 text-sm font-medium text-white/70 hover:text-white transition-colors"
        >
          Back to home
        </a>
      </div>
    </main>
  )
}
