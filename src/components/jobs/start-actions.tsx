'use client'

import { useState, useTransition } from 'react'
import { markJobStarted } from '@/actions/job-events'
import { Button, ErrorText, Input } from '@/components/ui'
import { ProposeStartForm } from './start-date-forms'

/**
 * The trade's start choices: one main button (started today), and two small options underneath that
 * open when tapped: started on an earlier day, or change / suggest the start date.
 */
export function StartActions({ jobId, canStart, earliest, hasDate }: { jobId: string; canStart: boolean; earliest: string | null; hasDate: boolean }) {
  const today = new Date().toISOString().slice(0, 10)
  const [panel, setPanel] = useState<null | 'earlier' | 'date'>(null)
  const [day, setDay] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, start] = useTransition()
  const markStarted = (when: string) => {
    if (!window.confirm(when === today ? 'Mark the job as started today?' : 'Mark the job as started on that day?')) return
    setError(null)
    start(async () => {
      const r = await markJobStarted(jobId, when)
      if (r.ok) window.location.reload()
      else setError(r.error ?? 'Something went wrong.')
    })
  }
  const chip = (key: 'earlier' | 'date', label: string) => (
    <button type="button" onClick={() => setPanel(panel === key ? null : key)} aria-expanded={panel === key}
      className={`min-h-[40px] flex-1 rounded-full border px-3 text-sm font-medium ${panel === key ? 'border-brand-navy bg-brand-navy text-white' : 'border-gray-300 text-gray-700'}`}>
      {label}
    </button>
  )
  return (
    <div className="space-y-3">
      {canStart && panel !== 'earlier' && (
        <Button type="button" full disabled={pending} onClick={() => markStarted(today)}>{pending ? 'Working…' : 'Mark job started today'}</Button>
      )}
      <div className="flex gap-2">
        {canStart && chip('earlier', 'Started earlier')}
        {chip('date', hasDate ? 'Change start date' : 'Suggest a start date')}
      </div>
      {panel === 'earlier' && (
        <div className="space-y-2 rounded-xl bg-gray-50 p-3">
          <label htmlFor={`started-${jobId}`} className="block text-sm font-medium text-gray-800">The day you started</label>
          <Input id={`started-${jobId}`} type="date" value={day} max={today} min={earliest ?? undefined} onChange={e => setDay(e.target.value)} />
          <Button type="button" full disabled={pending || !day} onClick={() => markStarted(day)}>{pending ? 'Working…' : 'Mark job started on this day'}</Button>
        </div>
      )}
      {panel === 'date' && (
        <div className="space-y-2 rounded-xl bg-gray-50 p-3">
          <p className="text-sm text-gray-700">Pick the new date. The client is asked to agree it.</p>
          <ProposeStartForm jobId={jobId} label="Send to the client" askConsentBefore={null} />
        </div>
      )}
      <ErrorText>{error}</ErrorText>
    </div>
  )
}
