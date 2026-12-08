'use client'

import { useState, useTransition } from 'react'
import { setCardLimit, setCardsEnabled, startCardSetup } from '@/actions/cards'
import { Button, ErrorText, Input, Label, Pill } from '@/components/ui'

export function CardsControls({ account, mock }: { account: { charges: boolean; enabled: boolean; limit: string } | null; mock: boolean }) {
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
          <li>✓ Pay by bank: the client approves in their banking app and the money lands in your Stripe account. Stripe’s fee is 0.5% + 20p, never more than £5</li>
          <li>✓ Cards, Apple Pay and Google Pay if you want them: 1.5% + 20p for standard UK cards</li>
          <li>✓ Free to set up, no monthly fee. Stripe takes its fee from each payment and WorkedWith takes nothing</li>
          <li>✓ The price is the same whichever way the client pays</li>
        </ul>
        <p className="text-sm text-gray-600">Setting up takes about 10 minutes on Stripe: your business details, some ID and the bank account Stripe pays into.</p>
        <Button type="button" variant="outline" disabled={pending} onClick={() => run(startCardSetup)}>{account ? 'Finish setting up Stripe' : 'Set up with Stripe'}</Button>
        {mock && <p className="text-xs text-gray-400">Test mode: Stripe is simulated.</p>}
        <ErrorText>{error}</ErrorText>
      </div>
    )
  }
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2"><Pill tone="green">Pay by bank on</Pill><Pill tone={account.enabled ? 'green' : 'grey'}>{account.enabled ? 'Cards on' : 'Cards off'}</Pill><span className="text-sm text-gray-600">Stripe account connected</span></div>
      <p className="text-sm text-gray-600">Clients see Pay by bank on every deposit and invoice. Cards are optional and cost more, so you choose.</p>
      <Button type="button" variant={account.enabled ? 'outline' : 'primary'} disabled={pending} onClick={() => run(() => setCardsEnabled(!account.enabled))}>{account.enabled ? 'Switch cards off' : 'Switch cards on'}</Button>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="flex-1"><Label htmlFor="cl" hint="Above this, clients see bank transfer only.">Card limit per payment (£)</Label><Input id="cl" inputMode="decimal" value={limit} onChange={e => setLimit(e.target.value)} /></div>
        <Button type="button" variant="ghost" disabled={pending} onClick={() => run(() => setCardLimit(limit))}>Save limit</Button>
      </div>
      <ErrorText>{error}</ErrorText>
    </div>
  )
}
