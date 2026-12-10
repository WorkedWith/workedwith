'use client'

import { useState, useTransition } from 'react'
import { reportProblem } from '@/actions/moderation'
import { Button, ErrorText, TextArea } from '@/components/ui'

/** "Report a problem": goes straight to the WorkedWith team, never to the other person. */
export function ReportProblem({ jobId, aboutSlug }: { jobId?: string; aboutSlug?: string }) {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const [pending, start] = useTransition()
  if (done) return <p className="text-sm text-green-700">Thanks for telling us. Someone from the WorkedWith team will be in touch.</p>
  if (!open) return <button type="button" onClick={() => setOpen(true)} className="min-h-[40px] text-sm text-gray-500 underline">Report a problem</button>
  return (
    <div className="space-y-2 rounded-xl border border-gray-200 bg-white p-4">
      <p className="text-sm font-semibold text-brand-navy">Report a problem</p>
      <p className="text-sm text-gray-600">Tell the WorkedWith team what happened. The other person won&apos;t see this. If anyone is in danger, call 999 first.</p>
      <TextArea rows={4} maxLength={2000} aria-label="What happened" placeholder="What happened?" value={text} onChange={e => setText(e.target.value)} />
      <Button type="button" full disabled={pending} onClick={() => start(async () => {
        const r = await reportProblem({ jobId: jobId ?? null, aboutSlug: aboutSlug ?? null, text })
        if (r.ok) setDone(true)
        else setError(r.error)
      })}>{pending ? 'Sending…' : 'Send to WorkedWith'}</Button>
      <button type="button" onClick={() => setOpen(false)} className="min-h-[40px] text-sm text-gray-500 underline">Cancel</button>
      <ErrorText>{error}</ErrorText>
    </div>
  )
}
