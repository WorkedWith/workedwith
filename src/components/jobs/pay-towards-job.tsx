'use client'

import { useState } from 'react'
import { Button } from '@/components/ui'
import { formatPence } from '@/lib/money'
import { CardPay } from './card-pay'

/** The client pays an amount of their choice towards the job at any point, applied to the stages in order. */
export function PayTowardsJob({ jobId, leftPence, cards, cardLimit }: { jobId: string; leftPence: number; cards: boolean; cardLimit: number }) {
  const [open, setOpen] = useState(false)
  return (
    <div>
      <h2 className="text-base font-bold text-brand-navy">Pay towards the job</h2>
      <p className="mt-1 text-sm text-gray-600">Want to pay something now? Pay any amount from £10, up to the {formatPence(leftPence)} left. It goes towards the stages in order.</p>
      {open ? (
        <div className="mt-3 space-y-2">
          <CardPay jobId={jobId} balance="" allowPart cards={cards} cardLimit={cardLimit} limitText={cards ? `Cards are limited to ${formatPence(cardLimit)} a payment.` : null} />
          <p className="text-xs text-gray-500">Paying early doesn&apos;t approve any work. You still check and approve each stage when it&apos;s done.</p>
        </div>
      ) : (
        <div className="mt-3"><Button type="button" variant="outline" full onClick={() => setOpen(true)}>Pay an amount</Button></div>
      )}
    </div>
  )
}
