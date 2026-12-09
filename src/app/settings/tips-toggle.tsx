'use client'

import { useState, useTransition } from 'react'
import { setTipsEmails } from '@/actions/tips'

/** Tips and check ins from Adam, on or off. Account emails always send. */
export function TipsToggle({ initial }: { initial: boolean }) {
  const [on, setOn] = useState(initial)
  const [pending, start] = useTransition()
  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-brand-navy">Tips and check ins</h2>
          <p className="mt-1 text-sm text-gray-600">Occasional emails from Adam with tips and a check in during your trial. Emails about your account, quotes and payments always send.</p>
        </div>
        <button type="button" role="switch" aria-checked={on} aria-label="Tips and check ins" disabled={pending}
          onClick={() => { const next = !on; setOn(next); start(async () => { const r = await setTipsEmails(next); if (!r.ok) setOn(!next) }) }}
          className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${on ? 'bg-brand-navy' : 'bg-gray-300'}`}>
          <span className={`inline-block h-5 w-5 rounded-full bg-white transition-transform ${on ? 'translate-x-6' : 'translate-x-1'}`} />
        </button>
      </div>
    </section>
  )
}
