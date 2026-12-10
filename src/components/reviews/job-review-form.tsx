'use client'

import { useState, useTransition } from 'react'
import { submitJobReview, type JobReviewInput } from '@/actions/job-reviews'
import { PhotoPicker } from '@/components/quotes/photo-picker'
import { Button, ErrorText, Select, TextArea } from '@/components/ui'
import type { RedFlagReason } from '@/types/database'
import { CLIENT_QUESTIONS, TRADE_QUESTIONS } from './score-rows'

function Stars({ label, hint, value, onChange }: { label: string; hint?: string; value: number; onChange: (n: number) => void }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-gray-100 py-1 last:border-0">
      <span className="min-w-0 flex-1 leading-tight"><span className="block text-sm text-gray-800">{label}</span>{hint && <span className="block text-xs text-gray-500">{hint}</span>}</span>
      <span className="flex shrink-0" role="radiogroup" aria-label={label}>
        {[1, 2, 3, 4, 5].map(n => (
          <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} out of 5`} onClick={() => onChange(n)}
            className={`flex h-11 w-9 items-center justify-center text-2xl ${n <= value ? 'text-brand-amber' : 'text-gray-300'}`}>★</button>
        ))}
      </span>
    </div>
  )
}

const FLAGS: { v: RedFlagReason; l: string }[] = [
  { v: 'non_payment', l: 'Did not pay' },
  { v: 'aggressive_behaviour', l: 'Aggressive behaviour' },
  { v: 'refused_access', l: 'Refused access' },
  { v: 'false_dispute', l: 'False dispute' },
  { v: 'unsafe_site', l: 'Unsafe site' },
  { v: 'other', l: 'Other' },
]

/** One form for both sides; the dimensions follow the existing review system. */
export function JobReviewForm({ jobId, role, initial, initialPhotos }: { jobId: string; role: 'trade' | 'client'; initial: Partial<JobReviewInput> | null; initialPhotos: Record<string, string> }) {
  const [v, setV] = useState<JobReviewInput>({ jobId, text: '', photoPaths: [], ...initial })
  const [pv, setPv] = useState<Record<string, string>>(initialPhotos)
  const [error, setError] = useState<string | null>(null)
  const [pending, start] = useTransition()
  const set = (p: Partial<JobReviewInput>) => setV(prev => ({ ...prev, ...p }))
  return (
    <div className="space-y-3">
      <p className="text-sm text-gray-600">Rate each one. Their overall rating is the average.</p>
      <div>
        {(role === 'client' ? TRADE_QUESTIONS : CLIENT_QUESTIONS).map(q => (
          <Stars key={q.key} label={q.label} hint={q.hint} value={(v[q.key as keyof JobReviewInput] as number | undefined) ?? 0} onChange={n => set({ [q.key]: n } as Partial<JobReviewInput>)} />
        ))}
      </div>
      <label className="flex min-h-[44px] items-center gap-3 text-sm"><input type="checkbox" className="h-5 w-5" checked={!!v.wouldWorkAgain} onChange={e => set({ wouldWorkAgain: e.target.checked })} />I would work with them again</label>
      {role === 'trade' && (
        <div className="space-y-2">
          <label className="flex min-h-[44px] items-center gap-3 text-sm"><input type="checkbox" className="h-5 w-5" checked={!!v.redFlag} onChange={e => set({ redFlag: e.target.checked })} />Raise a red flag about this client</label>
          {v.redFlag && (
            <Select aria-label="Red flag reason" value={v.redFlagReason ?? ''} onChange={e => set({ redFlagReason: (e.target.value || null) as RedFlagReason | null })}>
              <option value="">Pick a reason</option>
              {FLAGS.map(f => <option key={f.v} value={f.v}>{f.l}</option>)}
            </Select>
          )}
        </div>
      )}
      <div>
        <p className="text-sm font-medium text-gray-800">Your review</p>
        <TextArea rows={4} maxLength={500} aria-label="Your review" placeholder="Tell others what they should know" value={v.text} onChange={e => set({ text: e.target.value })} />
      </div>
      <p className="text-xs text-gray-500">{v.text.length} of 500. Up to 5 photos. Never show anyone’s address.</p>
      <PhotoPicker folder="reviews" paths={v.photoPaths} previews={pv} max={5} onChange={(p, x) => { setPv(x); set({ photoPaths: p }) }} label="Add photos" />
      <Button type="button" full disabled={pending} onClick={() => start(async () => {
        setError(null)
        const r = await submitJobReview(v)
        if (r.ok) window.location.reload()
        else setError(r.error)
      })}>{pending ? 'Saving…' : initial ? 'Save changes' : 'Submit review'}</Button>
      <ErrorText>{error}</ErrorText>
    </div>
  )
}
