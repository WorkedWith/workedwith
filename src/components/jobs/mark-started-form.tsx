'use client'

import { useState, useTransition } from 'react'
import { markJobStarted } from '@/actions/job-events'
import { Button, ErrorText, Input } from '@/components/ui'

/** Mark the job started today, or on an earlier day if the trade forgot to update WorkedWith. */
export function MarkStartedForm({ jobId, earliest }: { jobId: string; earliest: string | null }) {
  const today = new Date().toISOString().slice(0, 10)
  const [earlier, setEarlier] = useState(false)
  const [day, setDay] = useState(today)
  const [error, setError] = useState<string | null>(null)
  const [pending, start] = useTransition()
  const go = () => {
    const when = earlier && day !== today ? day : today
    if (!window.confirm(when === today ? 'Mark the job as started today?' : 'Mark the job as started on that day?')) return
    setError(null)
    start(async () => {
      const r = await markJobStarted(jobId, when)
      if (r.ok) window.location.reload()
      else setError(r.error ?? 'Something went wrong.')
    })
  }
  return (
    <div className="w-full space-y-2">
      {earlier && (
        <div>
          <label htmlFor={`started-${jobId}`} className="mb-1 block text-sm font-medium text-gray-800">The day you started</label>
          <Input id={`started-${jobId}`} type="date" value={day} max={today} min={earliest ?? undefined} onChange={e => setDay(e.target.value)} className="sm:max-w-[200px]" />
        </div>
      )}
      <Button type="button" full disabled={pending || (earlier && !day)} onClick={go}>
        {pending ? 'Working…' : earlier && day !== today ? 'Mark job started on this day' : 'Mark job started'}
      </Button>
      {!earlier && (
        <button type="button" onClick={() => setEarlier(true)} className="min-h-[40px] text-sm text-gray-600 underline">Started on an earlier day?</button>
      )}
      <ErrorText>{error}</ErrorText>
    </div>
  )
}
