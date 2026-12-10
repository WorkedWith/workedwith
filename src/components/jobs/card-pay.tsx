'use client'

import { useState, useTransition } from 'react'
import { startCardPayment, startJobPayment } from '@/actions/cards'
import { Button, ErrorText, Input } from '@/components/ui'

/**
 * Online payment buttons on a due stage (PRD v4.3): pay by bank first, card underneath when the trade
 * takes cards and the amount is within their card limit.
 */
export function CardPay({ stageId, jobId, balance, allowPart, cards, cardLimit, limitText }: {
  stageId?: string
  /** Pay an amount of the client's choice towards the whole job instead of one stage */
  jobId?: string
  balance: string
  allowPart: boolean
  cards: boolean
  cardLimit: number
  limitText: string | null
}) {
  const [amount, setAmount] = useState(balance)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState<'pay_by_bank' | 'card' | null>(null)
  const [, start] = useTransition()
  const pay = (method: 'pay_by_bank' | 'card') => start(async () => {
    setError(null)
    setPending(method)
    const r = jobId ? await startJobPayment(jobId, amount, method) : await startCardPayment(stageId ?? '', amount, method)
    if (r.ok && r.data) { window.location.href = r.data.url; return }
    setPending(null)
    if (!r.ok) setError(r.error)
  })
  const pence = Math.round(Number(amount) * 100)
  const cardOk = cards && (!Number.isFinite(pence) || pence <= cardLimit)

  return (
    <div className="space-y-2">
      {allowPart && (
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-gray-700">Amount to pay</span>
          <span className="relative block">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-base text-gray-500">£</span>
            <Input inputMode="decimal" className="pl-8" value={amount} onChange={e => setAmount(e.target.value.replace(/[£,\s]/g, ''))} />
          </span>
        </label>
      )}
      <Button type="button" full disabled={!!pending} onClick={() => pay('pay_by_bank')}>
        {pending === 'pay_by_bank' ? 'Opening your bank…' : 'Pay by bank'}
      </Button>
      <p className="text-center text-xs text-gray-500">Approve it in your banking app. No card needed and no fee to you.</p>
      {cards && (
        <Button type="button" full variant="outline" disabled={!!pending || !cardOk} onClick={() => pay('card')}>
          {pending === 'card' ? 'Opening…' : 'Pay by card'}
        </Button>
      )}
      {cards && <p className="text-center text-xs text-gray-500">Apple Pay and Google Pay work too.</p>}
      {cards && limitText && <p className="text-xs text-gray-500">{limitText}</p>}
      <ErrorText>{error}</ErrorText>
    </div>
  )
}
