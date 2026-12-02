'use client'

import { useState } from 'react'
import { formatPenceExact } from '@/lib/money'
import { EMPTY_LINE, lineTotalPence, quoteTotals, type DiscountInput, type Discounts, type LineInput } from '@/lib/quotes/calc'
import type { LineKind } from '@/types/v42'
import { Card } from '@/components/ui'
import { Sheet } from '@/components/ui/sheet'
import { MoneyInput } from './money-input'
import { PercentInput } from './percent-input'
import type { SavedItemOption, SectionProps } from './builder-types'

const KINDS: { value: LineKind; label: string }[] = [
  { value: 'labour', label: 'Labour' },
  { value: 'materials', label: 'Materials' },
]

const isMaterials = (k: LineKind) => k === 'materials'

/** Saved and remembered items that match the search. Starred and most used first (already in that order). */
function matching(text: string, items: SavedItemOption[]): SavedItemOption[] {
  const q = text.trim().toLowerCase()
  if (!q) return items.slice(0, 30)
  const starts = items.filter(i => i.description.toLowerCase().startsWith(q))
  const contains = items.filter(i => !i.description.toLowerCase().startsWith(q) && i.description.toLowerCase().includes(q))
  return [...starts, ...contains].slice(0, 30)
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

/** Adding: tap something charged before to add it straight away, or start a new item with what was typed. */
function PickItemSheet({ open, items, onPick, onNew, onClose }: {
  open: boolean
  items: SavedItemOption[]
  onPick: (i: SavedItemOption) => void
  onNew: (description: string) => void
  onClose: () => void
}) {
  const [search, setSearch] = useState('')
  const list = matching(search, items)
  const close = () => { setSearch(''); onClose() }
  return (
    <Sheet open={open} title="Add an item" onClose={close}>
      <input
        type="search"
        autoFocus
        value={search}
        autoCapitalize="sentences"
        onChange={e => setSearch(e.target.value)}
        placeholder="Search or type a new item"
        aria-label="Search or type a new item"
        className="block min-h-[48px] w-full rounded-xl border border-gray-300 px-4 text-base focus:border-brand-navy focus:outline-none focus:ring-2 focus:ring-brand-navy/20"
      />
      <button
        type="button"
        onClick={() => { onNew(search.trim()); setSearch('') }}
        className="mt-3 flex min-h-[52px] w-full items-center gap-3 rounded-xl border-2 border-dashed border-gray-300 px-4 text-left text-base font-semibold text-brand-navy"
      >
        <span className="text-xl leading-none">+</span>
        {search.trim() ? <span className="min-w-0 truncate">New item: <span className="font-normal">{search.trim()}</span></span> : 'New item'}
      </button>
      {list.length > 0 && (
        <>
          <p className="mb-1 mt-5 text-xs font-semibold text-gray-500">{search.trim() ? 'Matches' : 'Your items'}</p>
          <ul className="divide-y divide-gray-100">
            {list.map(i => (
              <li key={i.id}>
                <button type="button" onClick={() => { onPick(i); setSearch('') }} className="flex min-h-[56px] w-full items-center justify-between gap-3 text-left">
                  <span className="min-w-0">
                    <span className="block truncate text-base text-gray-900">{i.starred && <span className="mr-1 text-brand-amber" aria-label="Starred">★</span>}{i.description}</span>
                    <span className="block text-xs text-gray-500">{isMaterials(i.kind) ? 'Materials' : 'Labour'}</span>
                  </span>
                  <span className="shrink-0 tabular-nums text-gray-700">{formatPenceExact(i.pricePence)}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {items.length === 0 && !search.trim() && (
        <p className="mt-4 text-sm text-gray-500">Items you add are remembered here, so next time you just tap them.</p>
      )}
    </Sheet>
  )
}

/** A new item, or tapping an item on the quote: edit one item on its own screen. */
function EditItemSheet({ initial, isNew, onSave, onDelete, onClose }: {
  initial: LineInput
  isNew: boolean
  onSave: (l: LineInput) => void
  onDelete: () => void
  onClose: () => void
}) {
  const [draft, setDraft] = useState<LineInput>(initial)
  const [error, setError] = useState<string | null>(null)
  const total = lineTotalPence(draft)
  const save = () => {
    if (!draft.description.trim()) return setError('Say what the item is.')
    if (!(draft.pricePence > 0)) return setError('Add a price.')
    onSave({ ...draft, description: draft.description.trim(), kind: isMaterials(draft.kind) ? 'materials' : 'labour' })
  }
  return (
    <Sheet
      open
      title={isNew ? 'New item' : 'Edit item'}
      onClose={onClose}
      footer={
        <div className="flex gap-2">
          {!isNew && <button type="button" onClick={onDelete} className="min-h-[52px] rounded-xl px-4 text-sm font-semibold text-red-600">Delete</button>}
          <button type="button" onClick={save} className="min-h-[52px] flex-1 rounded-xl bg-brand-amber text-base font-bold text-brand-navy">
            {isNew ? 'Add to quote' : 'Save'}{total > 0 ? ` · ${formatPenceExact(total)}` : ''}
          </button>
        </div>
      }
    >
      <label htmlFor="item-desc" className="mb-1 block text-sm font-semibold text-gray-700">Item</label>
      <input id="item-desc" value={draft.description} autoCapitalize="sentences" autoFocus={isNew && !draft.description}
        onChange={e => { setDraft({ ...draft, description: e.target.value }); setError(null) }}
        placeholder="For example, call out"
        className="block min-h-[48px] w-full rounded-xl border border-gray-300 px-4 text-base focus:border-brand-navy focus:outline-none focus:ring-2 focus:ring-brand-navy/20" />

      <p className="mb-1 mt-4 text-sm font-semibold text-gray-700">Type</p>
      <div className="grid grid-cols-2 overflow-hidden rounded-xl border border-gray-300" role="radiogroup" aria-label="Type">
        {KINDS.map(k => {
          const on = isMaterials(draft.kind) === isMaterials(k.value)
          return (
            <button key={k.value} type="button" role="radio" aria-checked={on} onClick={() => setDraft({ ...draft, kind: k.value })}
              className={`min-h-[48px] text-sm font-semibold ${on ? 'bg-brand-navy text-white' : 'bg-white text-gray-700'}`}>{k.label}</button>
          )
        })}
      </div>

      <div className="mt-4 grid grid-cols-[88px_1fr] gap-3">
        <div>
          <label htmlFor="item-qty" className="mb-1 block text-sm font-semibold text-gray-700">Qty</label>
          <QtyInput id="item-qty" value={draft.quantity} onChange={v => setDraft({ ...draft, quantity: v })} />
        </div>
        <div>
          <label htmlFor="item-price" className="mb-1 block text-sm font-semibold text-gray-700">{draft.quantity !== 1 ? 'Price each' : 'Price'}</label>
          <MoneyInput id="item-price" label="Price" valuePence={draft.pricePence} onChange={p => { setDraft({ ...draft, pricePence: p }); setError(null) }} />
        </div>
      </div>
      {draft.quantity !== 1 && total > 0 && <p className="mt-2 text-right text-sm tabular-nums text-gray-600">{draft.quantity} × {formatPenceExact(draft.pricePence)} = {formatPenceExact(total)}</p>}
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
    </Sheet>
  )
}

function DiscountEditor({ label, sub, value, onChange }: { label: string; sub: number; value: DiscountInput; onChange: (d: DiscountInput) => void }) {
  const mode = value?.mode ?? 'percent'
  return (
    <div className="py-4">
      <div className="flex items-baseline justify-between">
        <p className="text-sm font-semibold text-gray-800">{label}</p>
        <p className="text-xs text-gray-500">on {formatPenceExact(sub)}</p>
      </div>
      <div className="mt-2 flex items-center gap-2">
        <div className="flex shrink-0 overflow-hidden rounded-xl border border-gray-300" role="radiogroup" aria-label={`${label} as`}>
          {(['percent', 'amount'] as const).map(m => (
            <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => onChange({ mode: m, value: 0 })}
              className={`min-h-[46px] w-12 text-sm font-semibold ${mode === m ? 'bg-brand-navy text-white' : 'text-gray-700'}`}>{m === 'percent' ? '%' : '£'}</button>
          ))}
        </div>
        {mode === 'amount'
          ? <MoneyInput label={`${label} amount`} valuePence={value?.value ?? 0} onChange={p => onChange({ mode: 'amount', value: p })} className="flex-1" />
          : <PercentInput label={`${label} percentage`} value={value?.value ?? 0} onChange={v => onChange({ mode: 'percent', value: v })} className="flex-1" />}
      </div>
    </div>
  )
}

function DiscountSheet({ initial, labourPence, materialsPence, grossPence, onSave, onClose }: {
  initial: Discounts
  labourPence: number
  materialsPence: number
  grossPence: number
  onSave: (d: Discounts) => void
  onClose: () => void
}) {
  const [d, setD] = useState<Discounts>(initial)
  const clean = (x: DiscountInput) => (x && x.value > 0 ? x : null)
  return (
    <Sheet open title="Discounts" onClose={onClose}
      footer={<button type="button" onClick={() => onSave({ labour: clean(d.labour), materials: clean(d.materials), job: clean(d.job) })} className="min-h-[52px] w-full rounded-xl bg-brand-amber text-base font-bold text-brand-navy">Save discounts</button>}>
      <p className="text-sm text-gray-500">Leave any at 0 for no discount. VAT is worked out after discounts.</p>
      <div className="divide-y divide-gray-100">
        {labourPence > 0 && <DiscountEditor label="Off the labour" sub={labourPence} value={d.labour} onChange={x => setD({ ...d, labour: x })} />}
        {materialsPence > 0 && <DiscountEditor label="Off the materials" sub={materialsPence} value={d.materials} onChange={x => setD({ ...d, materials: x })} />}
        <DiscountEditor label="Off the whole job" sub={grossPence} value={d.job} onChange={x => setD({ ...d, job: x })} />
      </div>
    </Sheet>
  )
}

type Editing = { index: number | null; line: LineInput; key: number } | null

/** Items on the quote, shown as a tidy list. Tap one to edit it; add from what you've charged before. */
export function LinesSection({ q, set, savedItems, vatRegistered }: SectionProps & { savedItems: SavedItemOption[]; vatRegistered: boolean }) {
  const lines = q.lines.filter(l => l.description.trim() || l.pricePence > 0)
  const [picking, setPicking] = useState(false)
  const [editing, setEditing] = useState<Editing>(null)
  const [discounting, setDiscounting] = useState(0)
  const t = quoteTotals(lines, vatRegistered && q.vatApplies, q.discounts)

  const saveLine = (index: number | null, l: LineInput) => {
    set({ lines: index === null ? [...lines, l] : lines.map((x, i) => (i === index ? l : x)) })
    setEditing(null)
  }
  const openEditor = (index: number | null, line: LineInput) => setEditing({ index, line, key: Date.now() })

  return (
    <Card>
      <h2 className="text-base font-bold text-brand-navy">Items</h2>

      {lines.length === 0 ? (
        <p className="mt-2 text-sm text-gray-500">Add what you&apos;re charging for: labour, materials, a call out.</p>
      ) : (
        <ul className="mt-2 divide-y divide-gray-100">
          {lines.map((l, i) => (
            <li key={i}>
              <button type="button" onClick={() => openEditor(i, l)} className="flex min-h-[60px] w-full items-center justify-between gap-3 py-2 text-left">
                <span className="min-w-0">
                  <span className="block truncate text-base font-medium text-gray-900">{l.description}</span>
                  <span className="block text-xs text-gray-500">
                    {isMaterials(l.kind) ? 'Materials' : 'Labour'}{l.quantity !== 1 ? ` · ${l.quantity} × ${formatPenceExact(l.pricePence)}` : ''}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  <span className="tabular-nums text-gray-900">{formatPenceExact(lineTotalPence(l))}</span>
                  <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4 text-gray-400"><path d="M7.5 5 12.5 10l-5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <button type="button" onClick={() => setPicking(true)} className="mt-3 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl border-2 border-brand-navy text-base font-semibold text-brand-navy">
        <span className="text-xl leading-none">+</span> Add an item
      </button>

      <div className="mt-4 space-y-1.5 border-t border-gray-100 pt-3 text-sm">
        <div className="flex justify-between text-gray-600"><span>Subtotal</span><span className="tabular-nums">{formatPenceExact(t.grossPence)}</span></div>
        {t.labourDiscountPence > 0 && <div className="flex justify-between text-gray-600"><span>Labour discount</span><span className="tabular-nums">−{formatPenceExact(t.labourDiscountPence)}</span></div>}
        {t.materialsDiscountPence > 0 && <div className="flex justify-between text-gray-600"><span>Materials discount</span><span className="tabular-nums">−{formatPenceExact(t.materialsDiscountPence)}</span></div>}
        {t.jobDiscountPence > 0 && <div className="flex justify-between text-gray-600"><span>Discount</span><span className="tabular-nums">−{formatPenceExact(t.jobDiscountPence)}</span></div>}
        {lines.length > 0 && (
          <button type="button" onClick={() => setDiscounting(Date.now())} className="min-h-[40px] text-sm font-semibold text-brand-navy underline">
            {t.discountPence > 0 ? 'Change discounts' : 'Add a discount'}
          </button>
        )}
        {vatRegistered && (
          <label className="flex min-h-[44px] items-center justify-between gap-3 text-gray-600">
            <span>VAT at 20%</span>
            <span className="flex items-center gap-3">
              {q.vatApplies && <span className="tabular-nums">{formatPenceExact(t.vatPence)}</span>}
              <input type="checkbox" className="h-5 w-5" checked={q.vatApplies} onChange={e => set({ vatApplies: e.target.checked })} aria-label="Add VAT at 20%" />
            </span>
          </label>
        )}
        <div className="flex justify-between pt-1 text-base font-bold text-brand-navy"><span>Total</span><span className="tabular-nums">{formatPenceExact(t.totalPence)}</span></div>
      </div>

      <PickItemSheet
        open={picking}
        items={savedItems}
        onClose={() => setPicking(false)}
        onPick={i => { setPicking(false); set({ lines: [...lines, { description: i.description, pricePence: i.pricePence, kind: isMaterials(i.kind) ? 'materials' : 'labour', quantity: 1 }] }) }}
        onNew={description => { setPicking(false); openEditor(null, { ...EMPTY_LINE, description }) }}
      />
      {editing && (
        <EditItemSheet
          key={editing.key}
          initial={editing.line}
          isNew={editing.index === null}
          onClose={() => setEditing(null)}
          onSave={l => saveLine(editing.index, l)}
          onDelete={() => { if (editing.index !== null) set({ lines: lines.filter((_, i) => i !== editing.index) }); setEditing(null) }}
        />
      )}
      {discounting > 0 && (
        <DiscountSheet
          key={discounting}
          initial={q.discounts}
          labourPence={t.labourPence}
          materialsPence={t.materialsPence}
          grossPence={t.grossPence}
          onClose={() => setDiscounting(0)}
          onSave={d => { set({ discounts: d }); setDiscounting(0) }}
        />
      )}
    </Card>
  )
}
