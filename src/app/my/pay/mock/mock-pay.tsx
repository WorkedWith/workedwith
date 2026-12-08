'use client'

import { useTransition, useState } from 'react'
import { mockCardPay } from '@/actions/cards'
import { Button, ErrorText } from '@/components/ui'

export function MockPay({ stageId, amountPence, label, method }: { stageId: string; amountPence: number; label: string; method: 'pay_by_bank' | 'card' }) {
  const [error, setError] = useState<string | null>(null)
  const [pending, start] = useTransition()
  return (
    <>
      <Button type="button" full disabled={pending} onClick={() => start(async () => {
        const r = await mockCardPay(stageId, amountPence, method)
        if (r.ok && r.data) window.location.href = `/my/jobs/${r.data.jobId}?card=paid`
        else if (!r.ok) setError(r.error)
      })}>{pending ? 'Paying…' : `Pay ${label} with ${method === 'pay_by_bank' ? 'a test bank' : 'a test card'}`}</Button>
      <ErrorText>{error}</ErrorText>
    </>
  )
}
