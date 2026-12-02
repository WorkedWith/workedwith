'use client'

import { depositPence, quoteTotals } from '@/lib/quotes/calc'
import { formatPence, percentOf } from '@/lib/money'
import { Card, Input } from '@/components/ui'
import { MoneyInput } from './money-input'
import { PercentInput } from './percent-input'
import type { SectionProps } from './builder-types'

export function PaymentSection({ q, set, vatRegistered }: SectionProps & { vatRegistered: boolean }) {
  const total = quoteTotals(q.lines, vatRegistered && q.vatApplies, q.discounts).totalPence
  const dep = depositPence(q.deposit, total)
  const remaining = total - dep
  const staged = q.stages.reduce((s, x) => s + x.amountPence, 0)
  const left = remaining - staged
  const updateStage = (i: number, patch: Partial<(typeof q.stages)[number]>) => set({ stages: q.stages.map((s, j) => (j === i ? { ...s, ...patch } : s)) })

  return (
    <Card>
      <h2 className="text-base font-bold text-brand-navy">When you get paid</h2>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {(['on_completion', 'in_stages'] as const).map(t => (
          <button key={t} type="button" onClick={() => set({ timing: t, stages: t === 'in_stages' && q.stages.length === 0 ? [{ name: '', amountPence: 0 }] : q.stages })}
            className={`min-h-[48px] rounded-xl border-2 text-sm font-semibold ${q.timing === t ? 'border-brand-amber bg-amber-50' : 'border-gray-200 text-gray-600'}`}>
            {t === 'on_completion' ? 'On completion' : 'In stages'}
          </button>
        ))}
      </div>
      {q.timing === 'on_completion' ? (
        <p className="mt-3 text-sm text-gray-600">The balance{dep ? ' after the deposit' : ''}, {formatPence(Math.max(0, remaining))}, is one final stage.</p>
      ) : (
        <div className="mt-3 space-y-3">
          {q.stages.map((s, i) => (
            <div key={i} className="rounded-xl border border-gray-200 p-3">
              <div className="flex items-center justify-between">
                <label htmlFor={`stage-${i}`} className="text-xs font-semibold text-gray-600">Stage {i + 1}</label>
                <button type="button" onClick={() => set({ stages: q.stages.filter((_, j) => j !== i) })} className="min-h-[36px] px-1 text-sm text-red-600" aria-label={`Remove stage ${i + 1}`}>Remove</button>
              </div>
              <Input id={`stage-${i}`} autoCapitalize="sentences" value={s.name} onChange={e => updateStage(i, { name: e.target.value })} placeholder="For example, rip out complete" />
              <div className="mt-2 grid grid-cols-[1fr_110px] gap-2">
                <div>
                  <label htmlFor={`stage-amt-${i}`} className="mb-1 block text-xs font-semibold text-gray-600">Amount</label>
                  <MoneyInput id={`stage-amt-${i}`} label={`Stage ${i + 1} amount`} valuePence={s.amountPence} onChange={p => updateStage(i, { amountPence: p })} />
                </div>
                <div>
                  <label htmlFor={`stage-pct-${i}`} className="mb-1 block text-xs font-semibold text-gray-600">% of total</label>
                  <PercentInput id={`stage-pct-${i}`} label={`Stage ${i + 1} percentage of the total`}
                    value={total > 0 && s.amountPence ? (s.amountPence / total) * 100 : 0}
                    onChange={v => updateStage(i, { amountPence: percentOf(total, v) })} />
                </div>
              </div>
            </div>
          ))}
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => set({ stages: [...q.stages, { name: '', amountPence: Math.max(0, left) }] })} className="min-h-[48px] rounded-xl border-2 border-dashed border-gray-300 px-4 text-sm font-semibold text-brand-navy">+ Add a stage</button>
            {left !== 0 && q.stages.length > 0 && (
              <button type="button" onClick={() => updateStage(q.stages.length - 1, { amountPence: q.stages[q.stages.length - 1].amountPence + left })} className="min-h-[48px] rounded-xl px-4 text-sm font-semibold text-brand-navy underline">
                Put the rest in the last stage
              </button>
            )}
          </div>
          <p className={`text-sm ${left === 0 ? 'text-green-700' : 'text-amber-700'}`}>
            {left === 0 ? 'Deposit and stages add up to the total.' : left > 0 ? `${formatPence(left)} still to put in a stage.` : `Stages are ${formatPence(-left)} over the total.`}
          </p>
        </div>
      )}
    </Card>
  )
}
