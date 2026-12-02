'use client'

import { useState, useTransition } from 'react'
import { deleteSavedItem, saveSavedItem, starSavedItem } from '@/actions/quotes'
import { formatPenceExact } from '@/lib/money'
import { MoneyInput } from '@/components/quotes/money-input'
import { Button, Card, ErrorText, Input } from '@/components/ui'
import type { LineKind } from '@/types/v42'

export type SavedItemRow = { id: string; description: string; pricePence: number; kind: LineKind; starred: boolean; useCount: number }

const KIND_LABEL: Record<LineKind, string> = { labour: 'Labour', materials: 'Materials', other: 'Other' }

function ItemRow({ item }: { item: SavedItemRow }) {
  const [editing, setEditing] = useState(false)
  const [price, setPrice] = useState(item.pricePence)
  const [kind, setKind] = useState<LineKind>(item.kind)
  const [pending, start] = useTransition()

  return (
    <li className="py-3">
      <div className="flex min-h-[44px] items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => start(async () => { await starSavedItem(item.id, !item.starred) })}
          className={`min-h-[44px] w-9 shrink-0 text-xl ${item.starred ? 'text-brand-amber' : 'text-gray-300'}`}
          aria-label={item.starred ? `Unstar ${item.description}` : `Star ${item.description}`}
          aria-pressed={item.starred}
          disabled={pending}
        >
          ★
        </button>
        <button type="button" onClick={() => setEditing(e => !e)} className="min-w-0 flex-1 text-left">
          <span className="block text-sm text-gray-900">{item.description}</span>
          <span className="block text-xs text-gray-500">{KIND_LABEL[item.kind]}{item.useCount > 0 ? ` · used ${item.useCount} time${item.useCount === 1 ? '' : 's'}` : ''}</span>
        </button>
        <span className="shrink-0 text-sm tabular-nums text-gray-700">{formatPenceExact(item.pricePence)}</span>
      </div>
      {editing && (
        <div className="mt-2 space-y-2 pl-9">
          <div className="flex gap-1.5">
            {(['labour', 'materials', 'other'] as const).map(k => (
              <button key={k} type="button" onClick={() => setKind(k)} className={`min-h-[36px] rounded-full border px-3 text-xs font-semibold ${kind === k ? 'border-brand-navy bg-brand-navy text-white' : 'border-gray-300 text-gray-700'}`}>{KIND_LABEL[k]}</button>
            ))}
          </div>
          <MoneyInput label={`Price for ${item.description}`} valuePence={price} onChange={setPrice} />
          <div className="flex gap-2">
            <Button type="button" disabled={pending} onClick={() => start(async () => { const r = await saveSavedItem({ id: item.id, description: item.description, pricePence: price, kind }); if (r.ok) setEditing(false) })}>Save</Button>
            <Button type="button" variant="ghost" disabled={pending} onClick={() => start(async () => { await deleteSavedItem(item.id) })} className="text-red-600">Delete</Button>
          </div>
        </div>
      )}
    </li>
  )
}

export function SavedItemsClient({ items }: { items: SavedItemRow[] }) {
  const [desc, setDesc] = useState('')
  const [price, setPrice] = useState(0)
  const [kind, setKind] = useState<LineKind>('other')
  const [error, setError] = useState<string | null>(null)
  const [pending, start] = useTransition()

  function add(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    start(async () => {
      const r = await saveSavedItem({ description: desc, pricePence: price, kind, starred: true })
      if (r.ok) { setDesc(''); setPrice(0); setKind('other') } else setError(r.error)
    })
  }
  const starred = items.filter(i => i.starred)
  const rest = items.filter(i => !i.starred)

  return (
    <div className="space-y-4">
      <Card>
        <p className="text-sm text-gray-600">
          Everything you put on a quote is remembered here and suggested as you type next time. Star the ones you use most so they show first. Tap an item to change its price or delete it.
        </p>
      </Card>
      <Card>
        <h2 className="text-base font-bold text-brand-navy">Starred</h2>
        {starred.length === 0 ? <p className="mt-2 text-sm text-gray-500">Nothing starred yet.</p> : (
          <ul className="mt-1 divide-y divide-gray-100">{starred.map(i => <ItemRow key={i.id} item={i} />)}</ul>
        )}
      </Card>
      {rest.length > 0 && (
        <Card>
          <h2 className="text-base font-bold text-brand-navy">Used before</h2>
          <ul className="mt-1 divide-y divide-gray-100">{rest.map(i => <ItemRow key={i.id} item={i} />)}</ul>
        </Card>
      )}
      <Card>
        <h2 className="text-base font-bold text-brand-navy">Add an item</h2>
        <form onSubmit={add} className="mt-3 space-y-3">
          <Input aria-label="Description" placeholder="Call out" value={desc} onChange={e => setDesc(e.target.value)} />
          <div className="flex gap-1.5">
            {(['labour', 'materials', 'other'] as const).map(k => (
              <button key={k} type="button" onClick={() => setKind(k)} className={`min-h-[36px] rounded-full border px-3 text-xs font-semibold ${kind === k ? 'border-brand-navy bg-brand-navy text-white' : 'border-gray-300 text-gray-700'}`}>{KIND_LABEL[k]}</button>
            ))}
          </div>
          <MoneyInput label="Price" valuePence={price} onChange={setPrice} />
          <ErrorText>{error}</ErrorText>
          <Button type="submit" full disabled={pending}>Add and star</Button>
        </form>
      </Card>
    </div>
  )
}
