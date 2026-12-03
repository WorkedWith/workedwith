'use client'

import { useState, useTransition } from 'react'
import { declineQuoteRequest } from '@/actions/quote-requests'

export type RequestCardData = {
  id: string
  clientName: string
  description: string
  area: string
  receivedLabel: string
}

/** A new quote request in Jobs: quote it (details prefilled) or say you can't take it on. */
export function RequestCard({ r }: { r: RequestCardData }) {
  const [confirming, setConfirming] = useState(false)
  const [gone, setGone] = useState(false)
  const [error, setError] = useState('')
  const [pending, start] = useTransition()
  if (gone) return null

  return (
    <li className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
      <div className="flex items-baseline justify-between gap-2">
        <p className="truncate font-semibold text-brand-navy">{r.clientName}</p>
        <p className="shrink-0 text-xs text-gray-500">{r.receivedLabel}</p>
      </div>
      {r.area && <p className="text-sm text-gray-500">{r.area}</p>}
      <p className="mt-2 line-clamp-3 text-sm text-gray-800">{r.description}</p>
      {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
      {confirming ? (
        <div className="mt-3 rounded-xl bg-white p-3 ring-1 ring-gray-200">
          <p className="text-sm text-gray-800">We&apos;ll let {r.clientName} know you can&apos;t take this one on.</p>
          <div className="mt-3 flex gap-2">
            <button type="button" disabled={pending}
              onClick={() => start(async () => { const res = await declineQuoteRequest(r.id); if (res.ok) setGone(true); else setError(res.error ?? 'Something went wrong.') })}
              className="min-h-[44px] flex-1 rounded-xl bg-brand-navy px-3 text-sm font-semibold text-white disabled:opacity-60">
              {pending ? 'Sending' : 'Yes, tell them'}
            </button>
            <button type="button" onClick={() => setConfirming(false)} className="min-h-[44px] flex-1 rounded-xl px-3 text-sm font-semibold text-gray-700 ring-1 ring-gray-300">Keep it</button>
          </div>
        </div>
      ) : (
        <div className="mt-3 flex gap-2">
          <a href={`/quotes/new?request=${r.id}`} className="flex min-h-[44px] flex-1 items-center justify-center rounded-xl bg-brand-amber px-3 text-sm font-bold text-brand-navy">Quote this</a>
          <button type="button" onClick={() => setConfirming(true)} className="min-h-[44px] rounded-xl bg-white px-4 text-sm font-semibold text-gray-700 ring-1 ring-gray-300">Can&apos;t take it</button>
        </div>
      )}
    </li>
  )
}
