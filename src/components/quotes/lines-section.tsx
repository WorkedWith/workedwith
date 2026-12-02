'use client'

import { useState } from 'react'
import { formatPenceExact } from '@/lib/money'
import { EMPTY_LINE, lineTotalPence, quoteTotals, type DiscountInput, type Discounts, type LineInput } from '@/lib/quotes/calc'
import type { LineKind } from '@/types/v42'
import { Card } from '@/components/ui'
import { MoneyInput } from './money-input'
import type { SavedItemOption, SectionProps } from './builder-types'

const KINDS: { value: LineKind; label: string }[] = [
  { value: 'labour', label: 'Labour' },
  { value: 'materials', label: 'Materials' },
  { value: 'other', label: 'Other' },
]

/** Saved and remembered lines that match what the trade is typing. Starred and most used first. */
function suggestionsFor(text: string, items: SavedItemOption[], taken: string[]): SavedItemOption[] {
  const q = text.trim().toLowerCase()
  const pool = items.filter(i => !taken.includes(i.description.toLowerCase()) || i.description.toLowerCase() === q)
  if (!q) return pool.filter(i => i.starred).slice(0, 6)
  const starts = pool.filter(i => i.description.toLowerCase().startsWith(q))
  const contains = pool.filter(i => !i.description.toLowerCase().startsWith(q) && i.description.toLowerCase().includes(q))
  return [...starts, ...contains].filter(i => i.description.toLowerCase() !== q).slice(0, 6)
}

function QtyInput({ id, value, onChange }: { id: string; value: number; onChange: (v: number) => void }) {
  const [text, setText] = useState(String(value || 1))
  return (
    <input
      id={id}
      inputMode="decimal"
      value={text}
      onChange={e => {
        const clean = e.target.value.replace(/[^0-9.]/g, '')
        setText(clean)
        const v = Number(clean)
        onChange(Number.isFinite(v) && v > 0 ? v : 0)
      }}
      onBlur={() => { if (!(Number(text) > 0)) { setText('1'); onChange(1) } }}
      className="block min-h-[48px] w-full rounded-xl border border-gray-300 bg-white px-2 text-center text-base tabular-nums focus:border-brand-navy focus:outline-none focus:ring-2 focus:ring-brand-navy/20"
    />
  )
}

function LineRow({ line, index, canRemove, items, takenDescriptions, onChange, onRemove }: {
  line: LineInput
  index: number
  canRemove: boolean
  items: SavedItemOption[]
  takenDescriptions: string[]
  onChange: (patch: Partial<LineInput>) => void
  onRemove: () => void
}) {
  const [focused, setFocused] = useState(false)
  const suggestions = focused ? suggestionsFor(line.description, items, takenDescriptions) : []
  const total = lineTotalPence(line)

  return (
    <li className="rounded-xl border border-gray-200 p-3">
      <div className="relative">
        <label htmlFor={`line-${index}`} className="sr-only">What it is for</label>
        <input
          id={`line-${index}`}
          value={line.description}
          autoComplete="off"
          onChange={e => onChange({ description: e.target.value })}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 150)}
          placeholder="What's it for? For example, call out"
          className="block min-h-[48px] w-full rounded-xl border border-gray-300 bg-white px-3.5 text-base focus:border-brand-navy focus:outline-none focus:ring-2 focus:ring-brand-navy/20"
        />
        {suggestions.length > 0 && (
          <ul role="listbox" className="absolute left-0 right-0 top-full z-30 mt-1 max-h-72 overflow-y-auto rounded-xl border border-gray-200 bg-white shadow-lg">
            {suggestions.map(s => (
              <li key={s.id}>
                <button
                  type="button"
                  onMouseDown={e => e.preventDefault()}
                  onClick={() => { onChange({ description: s.description, pricePence: s.pricePence, kind: s.kind }); setFocused(false) }}
                  className="flex min-h-[48px] w-full items-center justify-between gap-3 px-3.5 text-left text-sm hover:bg-gray-50"
                >
                  <span className="min-w-0">
                    {s.starred && <span className="mr-1 text-brand-amber" aria-label="Starred">★</span>}
                    {s.description}
                    {s.kind !== 'other' && <span className="ml-2 text-xs text-gray-500">{s.kind === 'labour' ? 'Labour' : 'Materials'}</span>}
                  </span>
                  <span className="shrink-0 tabular-nums text-gray-600">{formatPenceExact(s.pricePence)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-2 flex gap-1.5" role="radiogroup" aria-label={`Line ${index + 1} type`}>
        {KINDS.map(k => (
          <button
            key={k.value}
            type="button"
            role="radio"
            aria-checked={line.kind === k.value}
            onClick={() => onChange({ kind: k.value })}
            className={`min-h-[36px] rounded-full border px-3 text-xs font-semibold ${line.kind === k.value ? 'border-brand-navy bg-brand-navy text-white' : 'border-gray-300 text-gray-700'}`}
          >
            {k.label}
          </button>
        ))}
      </div>

      <div className="mt-2 flex items-center gap-2">
        <div className="w-20 shrink-0">
          <label htmlFor={`qty-${index}`} className="sr-only">Quantity</label>
          <QtyInput id={`qty-${index}`} value={line.quantity} onChange={v => onChange({ quantity: v })} />
        </div>
        <span className="text-gray-400" aria-hidden>×</span>
        <MoneyInput label={`Line ${index + 1} price each`} valuePence={line.pricePence} onChange={p => onChange({ pricePence: p })} className="flex-1" />
        {canRemove && (
          <button type="button" onClick={onRemove} className="min-h-[48px] rounded-xl px-2 text-sm text-red-600 hover:bg-red-50" aria-label={`Remove line ${index + 1}`}>
            Remove
          </button>
        )}
      </div>
      {line.quantity !== 1 && total > 0 && (
        <p className="mt-1 text-right text-sm tabular-nums text-gray-600">Line total {formatPenceExact(total)}</p>
      )}
    </li>
  )
}

function DiscountRow({ label, sub, value, onChange }: { label: string; sub: number; value: DiscountInput; onChange: (d: DiscountInput) => void }) {
  const mode = value?.mode ?? 'percent'
  return (
    <div className="rounded-xl border border-gray-200 p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-brand-navy">{label}</p>
        <p className="text-xs text-gray-500">on {formatPenceExact(sub)}</p>
      </div>
      <div className="mt-2 flex items-center gap-2">
        <div className="flex shrink-0 overflow-hidden rounded-xl border border-gray-300" role="radiogroup" aria-label={`${label} as`}>
          {(['percent', 'amount'] as const).map(m => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={mode === m}
              onClick={() => onChange(value ? { mode: m, value: 0 } : { mode: m, value: 0 })}
              className={`min-h-[46px] w-11 text-sm font-semibold ${mode === m ? 'bg-brand-navy text-white' : 'text-gray-700'}`}
            >
              {m === 'percent' ? '%' : '£'}
            </button>
          ))}
        </div>
        {mode === 'amount' ? (
          <MoneyInput label={`${label} amount`} valuePence={value?.value ?? 0} onChange={p => onChange(p > 0 ? { mode: 'amount', value: p } : { mode: 'amount', value: 0 })} className="flex-1" />
        ) : (
          <input
            aria-label={`${label} percentage`}
            inputMode="decimal"
            placeholder="0"
            value={value?.value ? String(value.value) : ''}
            onChange={e => {
              const v = Number(e.target.value.replace(/[^0-9.]/g, ''))
              onChange({ mode: 'percent', value: Number.isFinite(v) ? Math.min(100, v) : 0 })
            }}
            className="block min-h-[48px] w-full flex-1 rounded-xl border border-gray-300 bg-white px-3 text-right text-base tabular-nums focus:border-brand-navy focus:outline-none focus:ring-2 focus:ring-brand-navy/20"
          />
        )}
        <button type="button" onClick={() => onChange(null)} className="min-h-[48px] px-2 text-sm text-gray-600" aria-label={`Remove ${label}`}>
          Remove
        </button>
      </div>
    </div>
  )
}

export function LinesSection({ q, set, savedItems, vatRegistered }: SectionProps & { savedItems: SavedItemOption[]; vatRegistered: boolean }) {
  const lines = q.lines
  const discounts = q.discounts
  const update = (i: number, patch: Partial<LineInput>) => set({ lines: lines.map((l, j) => (j === i ? { ...l, ...patch } : l)) })
  const setDiscount = (key: keyof Discounts, d: DiscountInput) => set({ discounts: { ...discounts, [key]: d } })
  const t = quoteTotals(lines, vatRegistered && q.vatApplies, discounts)
  const taken = lines.map(l => l.description.trim().toLowerCase()).filter(Boolean)
  const hasLabour = t.labourPence > 0
  const hasMaterials = t.materialsPence > 0
  const anyDiscount = !!(discounts.labour || discounts.materials || discounts.job)
  const [showDiscounts, setShowDiscounts] = useState(anyDiscount)

  return (
    <Card>
      <h2 className="text-base font-bold text-brand-navy">Price</h2>
      <p className="mt-1 text-xs text-gray-500">Start typing and pick from things you&apos;ve charged before. Anything new is remembered for next time.</p>
      <ul className="mt-3 space-y-3">
        {lines.map((l, i) => (
          <LineRow
            key={i}
            line={l}
            index={i}
            canRemove={lines.length > 1}
            items={savedItems}
            takenDescriptions={taken}
            onChange={patch => update(i, patch)}
            onRemove={() => set({ lines: lines.filter((_, j) => j !== i) })}
          />
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => set({ lines: [...lines, { ...EMPTY_LINE }] })} className="min-h-[48px] rounded-xl border-2 border-dashed border-gray-300 px-4 text-sm font-semibold text-brand-navy">
          + Add a line
        </button>
        {!showDiscounts && (
          <button type="button" onClick={() => setShowDiscounts(true)} className="min-h-[48px] rounded-xl border-2 border-gray-200 px-4 text-sm font-semibold text-brand-navy">
            + Add a discount
          </button>
        )}
      </div>

      {showDiscounts && (
        <div className="mt-4 space-y-2">
          <p className="text-sm font-semibold text-brand-navy">Discounts</p>
          {hasLabour && (discounts.labour
            ? <DiscountRow label="Labour discount" sub={t.labourPence} value={discounts.labour} onChange={d => setDiscount('labour', d)} />
            : <button type="button" onClick={() => setDiscount('labour', { mode: 'percent', value: 0 })} className="block min-h-[44px] text-sm font-semibold text-brand-navy underline">Discount the labour</button>)}
          {hasMaterials && (discounts.materials
            ? <DiscountRow label="Materials discount" sub={t.materialsPence} value={discounts.materials} onChange={d => setDiscount('materials', d)} />
            : <button type="button" onClick={() => setDiscount('materials', { mode: 'percent', value: 0 })} className="block min-h-[44px] text-sm font-semibold text-brand-navy underline">Discount the materials</button>)}
          {discounts.job
            ? <DiscountRow label="Whole job discount" sub={t.grossPence - t.labourDiscountPence - t.materialsDiscountPence} value={discounts.job} onChange={d => setDiscount('job', d)} />
            : <button type="button" onClick={() => setDiscount('job', { mode: 'percent', value: 0 })} className="block min-h-[44px] text-sm font-semibold text-brand-navy underline">Discount the whole job</button>}
          {!hasLabour && !hasMaterials && (
            <p className="text-xs text-gray-500">To discount labour or materials on their own, mark the lines as Labour or Materials.</p>
          )}
        </div>
      )}

      {vatRegistered && (
        <label className="mt-4 flex min-h-[48px] items-center gap-3 text-sm">
          <input type="checkbox" className="h-5 w-5" checked={q.vatApplies} onChange={e => set({ vatApplies: e.target.checked })} />
          Add VAT at 20%
        </label>
      )}
      <div className="mt-3 space-y-1 border-t border-gray-100 pt-3 text-sm">
        {t.discountPence > 0 && <div className="flex justify-between text-gray-600"><span>Before discount</span><span className="tabular-nums">{formatPenceExact(t.grossPence)}</span></div>}
        {t.labourDiscountPence > 0 && <div className="flex justify-between text-gray-600"><span>Labour discount</span><span className="tabular-nums">−{formatPenceExact(t.labourDiscountPence)}</span></div>}
        {t.materialsDiscountPence > 0 && <div className="flex justify-between text-gray-600"><span>Materials discount</span><span className="tabular-nums">−{formatPenceExact(t.materialsDiscountPence)}</span></div>}
        {t.jobDiscountPence > 0 && <div className="flex justify-between text-gray-600"><span>Discount</span><span className="tabular-nums">−{formatPenceExact(t.jobDiscountPence)}</span></div>}
        {vatRegistered && q.vatApplies && (
          <>
            <div className="flex justify-between text-gray-600"><span>Without VAT</span><span className="tabular-nums">{formatPenceExact(t.netPence)}</span></div>
            <div className="flex justify-between text-gray-600"><span>VAT</span><span className="tabular-nums">{formatPenceExact(t.vatPence)}</span></div>
          </>
        )}
        <div className="flex justify-between text-base font-bold text-brand-navy"><span>Total</span><span className="tabular-nums">{formatPenceExact(t.totalPence)}</span></div>
      </div>
    </Card>
  )
}
