'use client'

import { Card, Input, Label, TextArea } from '@/components/ui'
import type { SectionProps } from './builder-types'
import { DictateButton } from '@/components/dictate-button'

export function JobSection({ q, set }: SectionProps) {
  return (
    <Card>
      <h2 className="text-base font-bold text-brand-navy">Job</h2>
      <div className="mt-3 space-y-3">
        <div><Label htmlFor="jt">Title</Label><Input id="jt" autoCapitalize="sentences" value={q.title} onChange={e => set({ title: e.target.value })} placeholder="Bathroom refit" /></div>
        <div>
          <div className="flex items-end justify-between gap-2">
            <Label htmlFor="jd" hint="Optional.">Description</Label>
            <DictateButton className="mb-1.5" onText={t => set({ description: q.description.trim() ? `${q.description.trim()} ${t}` : t })} />
          </div>
          <TextArea id="jd" rows={4} autoCapitalize="sentences" value={q.description} onChange={e => set({ description: e.target.value })} placeholder="What you'll do, in your own words. Tap Talk to say it instead." />
        </div>
        <label className="flex min-h-[48px] items-start gap-3 rounded-xl border border-gray-200 p-3 text-sm">
          <input
            type="checkbox"
            className="mt-0.5 h-5 w-5 shrink-0"
            checked={q.workDone}
            onChange={e => set(e.target.checked
              ? { workDone: true, timing: 'on_completion', deposit: { ...q.deposit, required: false } }
              : { workDone: false })}
          />
          <span>
            <span className="block font-semibold text-brand-navy">The work is already done</span>
            <span className="block text-gray-600">For call outs and small jobs you&apos;ve finished. Your client confirms the work is done and pays in one go.</span>
          </span>
        </label>
      </div>
    </Card>
  )
}
