'use client'

import { useState, useTransition } from 'react'
import { openStripeDashboard, setCardLimit, setCardsEnabled, startCardSetup } from '@/actions/cards'
import { Button, ErrorText, Input, Label, Pill } from '@/components/ui'

export function CardsControls({ account, mock, resumeQuoteId = null }: { account: { charges: boolean; enabled: boolean; limit: string } | null; mock: boolean; resumeQuoteId?: string | null }) {
  const [limit, setLimit] = useState(account?.limit ?? '1000')
  const [error, setError] = useState<string | null>(null)
  const [pending, start] = useTransition()
  const run = (fn: () => Promise<{ ok: boolean; error?: string; data?: { url: string } }>) => start(async () => {
    setError(null)
    const r = await fn()
    if (!r.ok) setError(r.error ?? 'Something went wrong.')
    else if (r.data?.url) window.location.href = r.data.url
    else window.location.reload()
  })
  if (!account || !account.charges) {
    return (
      <div className="space-y-3">
        <ul className="space-y-1 text-sm text-gray-700">
          <li>✓ Pay by bank: free for you</li>
          <li>✓ Cards, Apple Pay and Google Pay: 1.5% + 20p, only if you switch them on</li>
          <li>✓ No set up or monthly fee</li>
        </ul>
        <p className="text-sm text-gray-600">Takes about 3 minutes. We fill in what we already know.</p>
        <Button type="button" disabled={pending} onClick={() => run(() => startCardSetup(resumeQuoteId))}>{account ? 'Finish setting up Stripe' : 'Set up with Stripe'}</Button>
        {mock && <p className="text-xs text-gray-400">Test mode: Stripe is simulated.</p>}
        <ErrorText>{error}</ErrorText>
      </div>
    )
  }
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2"><Pill tone="green">Pay by bank on</Pill><Pill tone={account.enabled ? 'green' : 'grey'}>{account.enabled ? 'Cards on' : 'Cards off'}</Pill><span className="text-sm text-gray-600">Stripe account connected</span></div>
      {!mock && <button type="button" disabled={pending} onClick={() => run(openStripeDashboard)} className="min-h-[44px] text-sm font-semibold text-brand-navy underline">View payouts on Stripe</button>}
      <p className="text-sm text-gray-600">Pay by bank is free for you. Cards cost 1.5% + 20p per payment.</p>
      <Button type="button" variant={account.enabled ? 'outline' : 'primary'} disabled={pending} onClick={() => run(() => setCardsEnabled(!account.enabled))}>{account.enabled ? 'Switch cards off' : 'Switch cards on'}</Button>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="flex-1"><Label htmlFor="cl" hint="Above this, clients see bank transfer only.">Card limit per payment (£)</Label><Input id="cl" inputMode="decimal" value={limit} onChange={e => setLimit(e.target.value)} /></div>
        <Button type="button" variant="ghost" disabled={pending} onClick={() => run(() => setCardLimit(limit))}>Save limit</Button>
      </div>
      <ErrorText>{error}</ErrorText>
    </div>
  )
}
