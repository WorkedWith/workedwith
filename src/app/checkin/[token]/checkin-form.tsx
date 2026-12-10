'use client'

import { useState, useTransition } from 'react'
import { submitCheckin } from '@/actions/moderation'
import { Button, ErrorText, TextArea } from '@/components/ui'

export function CheckinForm({ token }: { token: string }) {
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const [pending, start] = useTransition()
  if (done) return <p className="mt-4 text-sm font-medium text-green-700">Thanks. Someone from the WorkedWith team will read this.</p>
  return (
    <div className="mt-4 space-y-3">
      <TextArea rows={6} maxLength={3000} aria-label="What happened" placeholder="What happened?" value={text} onChange={e => setText(e.target.value)} />
      <Button type="button" full disabled={pending} onClick={() => start(async () => {
        const r = await submitCheckin(token, text)
        if (r.ok) setDone(true)
        else setError(r.error)
      })}>{pending ? 'Sending…' : 'Send to WorkedWith'}</Button>
      <ErrorText>{error}</ErrorText>
    </div>
  )
}
