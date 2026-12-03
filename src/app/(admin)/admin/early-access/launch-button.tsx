'use client'

import { useState, useTransition } from 'react'
import { sendLaunchEmail } from '@/actions/admin/send-launch-email'

export function LaunchButton({ waiting }: { waiting: number }) {
  const [confirm, setConfirm] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const [pending, start] = useTransition()
  if (waiting === 0) return <p className="text-sm text-gray-500">Nobody is waiting for the launch email.</p>
  return (
    <div className="space-y-2">
      <p className="text-sm text-gray-700">Sends <b>WorkedWith is open</b> (T2 in Emails and texts) to {waiting} {waiting === 1 ? 'person' : 'people'}. Each person only ever gets it once.</p>
      <div className="flex gap-2">
        <input value={confirm} onChange={e => setConfirm(e.target.value)} placeholder="Type SEND" aria-label="Type SEND to confirm"
          className="w-36 rounded-lg border border-gray-300 px-3 py-2 text-sm" />
        <button type="button" disabled={pending || confirm.trim().toUpperCase() !== 'SEND'}
          onClick={() => start(async () => { const r = await sendLaunchEmail(confirm); setMsg(r.ok ? `Sent ${r.sent}${r.failed ? `, ${r.failed} failed` : ''}.` : r.error) })}
          className="rounded-lg bg-brand-navy px-4 py-2 text-sm font-semibold text-white disabled:opacity-40">
          {pending ? 'Sending…' : 'Send launch email'}
        </button>
      </div>
      {msg && <p className="text-sm text-gray-700">{msg}</p>}
    </div>
  )
}
