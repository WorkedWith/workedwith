'use client'

import { useState } from 'react'
import { Card, Input, Label, TextArea } from '@/components/ui'
import { Sheet } from '@/components/ui/sheet'
import type { PastClientOption, SectionProps } from './builder-types'

function PickClientSheet({ clients, onPick, onClose }: { clients: PastClientOption[]; onPick: (c: PastClientOption) => void; onClose: () => void }) {
  const [search, setSearch] = useState('')
  const s = search.trim().toLowerCase()
  const list = s
    ? clients.filter(c => [c.name, c.companyName, c.email, c.mobile, c.jobAddress, c.jobPostcode].some(v => v.toLowerCase().includes(s)))
    : clients
  return (
    <Sheet open title="Past clients" onClose={onClose}>
      <input type="search" autoFocus value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name, email or address" aria-label="Search past clients"
        className="block min-h-[48px] w-full rounded-xl border border-gray-300 px-4 text-base focus:border-brand-navy focus:outline-none focus:ring-2 focus:ring-brand-navy/20" />
      {list.length === 0 ? (
        <p className="mt-4 text-sm text-gray-500">No past client matches that.</p>
      ) : (
        <ul className="mt-3 divide-y divide-gray-100">
          {list.map(c => (
            <li key={c.key}>
              <button type="button" onClick={() => onPick(c)} className="flex min-h-[64px] w-full flex-col justify-center py-2 text-left">
                <span className="text-base font-medium text-gray-900">{c.kind === 'company' && c.companyName ? `${c.companyName} (${c.name})` : c.name}</span>
                <span className="text-sm text-gray-500">{[c.jobAddress.split('\n')[0], c.jobPostcode].filter(Boolean).join(', ') || c.email}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  )
}

export function ClientSection({ q, set, pastClients = [] }: SectionProps & { pastClients?: PastClientOption[] }) {
  const c = q.client
  const setC = (patch: Partial<typeof c>) => set({ client: { ...c, ...patch } })
  const [picking, setPicking] = useState(false)
  return (
    <Card>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-bold text-brand-navy">Client</h2>
        {pastClients.length > 0 && (
          <button type="button" onClick={() => setPicking(true)} className="min-h-[40px] rounded-lg px-2 text-sm font-semibold text-brand-navy underline">
            Pick a past client
          </button>
        )}
      </div>
      {picking && (
        <PickClientSheet
          clients={pastClients}
          onClose={() => setPicking(false)}
          onPick={p => {
            set({ client: { kind: p.kind, name: p.name, companyName: p.companyName, mobile: p.mobile, email: p.email, jobAddress: p.jobAddress, jobPostcode: p.jobPostcode } })
            setPicking(false)
          }}
        />
      )}
      <div className="mt-3 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Client type">
        {(['person', 'company'] as const).map(k => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={c.kind === k}
            onClick={() => setC({ kind: k })}
            className={`min-h-[48px] rounded-xl border-2 text-sm font-semibold ${c.kind === k ? 'border-brand-amber bg-amber-50 text-brand-navy' : 'border-gray-200 text-gray-600'}`}
          >
            {k === 'person' ? 'A person' : 'A company'}
          </button>
        ))}
      </div>
      <p className="mt-1.5 text-xs text-gray-500">
        {c.kind === 'person' ? 'Anyone in their own name, including sole traders. The safe default.' : 'A limited company or other business, like a landlord’s company.'}
      </p>
      <div className="mt-4 space-y-3">
        {c.kind === 'company' && (
          <div><Label htmlFor="cco">Company name</Label><Input id="cco" autoCapitalize="words" value={c.companyName} onChange={e => setC({ companyName: e.target.value })} /></div>
        )}
        <div><Label htmlFor="cname">{c.kind === 'company' ? 'Contact name' : 'Name'}</Label><Input id="cname" autoComplete="off" autoCapitalize="words" value={c.name} onChange={e => setC({ name: e.target.value })} /></div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><Label htmlFor="cmob">Mobile</Label><Input id="cmob" type="tel" inputMode="tel" value={c.mobile} onChange={e => setC({ mobile: e.target.value })} placeholder="07700 900123" /></div>
          <div><Label htmlFor="cemail">Email</Label><Input id="cemail" type="email" inputMode="email" autoCapitalize="none" value={c.email} onChange={e => setC({ email: e.target.value })} /></div>
        </div>
        <div><Label htmlFor="caddr">Job address</Label><TextArea id="caddr" rows={2} autoCapitalize="words" autoComplete="street-address" value={c.jobAddress} onChange={e => setC({ jobAddress: e.target.value })} placeholder="House number and street, town" /></div>
        <div className="w-40"><Label htmlFor="cpc" hint="Optional.">Postcode</Label><Input id="cpc" autoCapitalize="characters" autoComplete="postal-code" maxLength={8} value={c.jobPostcode} onChange={e => setC({ jobPostcode: e.target.value.toUpperCase() })} placeholder="WA14 1AB" /></div>
      </div>
    </Card>
  )
}
