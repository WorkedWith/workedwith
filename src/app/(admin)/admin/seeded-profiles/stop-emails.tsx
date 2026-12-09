'use client'

import { useState, useTransition } from 'react'
import { setOutreachStopped } from '@/actions/admin/seeded-outreach'

/** Stop (or restart) outreach to one listing. "Replied" when they've been in touch, "Manual" otherwise. */
export function StopEmails({ id, stopped, reason }: { id: string; stopped: boolean; reason: string | null }) {
  const [pending, start] = useTransition()
  const [error, setError] = useState('')
  const run = (on: boolean, why: 'replied' | 'manual') => start(async () => {
    const r = await setOutreachStopped(id, on, why)
    if (!r.ok) setError(r.error ?? 'Failed')
  })
  if (stopped) {
    return (
      <div className="text-xs">
        <span className="font-semibold text-red-700">Stopped{reason ? ` (${reason})` : ''}</span>
        {reason === 'replied' || reason === 'manual' ? (
          <button type="button" disabled={pending} onClick={() => run(false, 'manual')} className="ml-2 text-gray-500 underline">Restart</button>
        ) : null}
      </div>
    )
  }
  return (
    <div className="flex gap-2 text-xs">
      <button type="button" disabled={pending} onClick={() => run(true, 'replied')} className="rounded border border-gray-300 px-2 py-1 text-gray-700 hover:bg-gray-50">Stop: replied</button>
      <button type="button" disabled={pending} onClick={() => run(true, 'manual')} className="rounded border border-gray-300 px-2 py-1 text-gray-700 hover:bg-gray-50">Stop</button>
      {error && <span className="text-red-700">{error}</span>}
    </div>
  )
}
