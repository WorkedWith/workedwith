'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { addCaseNote, closeCase, moderateUser, reopenCase, sendCaseCheckin } from '@/actions/moderation'

type Act = 'warning' | 'suspend' | 'unsuspend' | 'ban'
const LABEL: Record<Act, string> = { warning: 'Send a warning', suspend: 'Suspend', unsuspend: 'Lift suspension', ban: 'Ban' }

export function CheckinButton({ caseId, userId }: { caseId: string; userId: string }) {
  const [msg, setMsg] = useState<string | null>(null)
  const [pending, start] = useTransition()
  const router = useRouter()
  return (
    <span className="text-sm">
      <button type="button" disabled={pending} className="text-brand-navy underline" onClick={() => start(async () => {
        const r = await sendCaseCheckin(caseId, userId)
        setMsg(r.ok ? 'Sent' : r.error)
        router.refresh()
      })}>{pending ? 'Sending…' : 'Send check in'}</button>
      {msg && <span className="ml-2 text-gray-500">{msg}</span>}
    </span>
  )
}

/** Warn, suspend, lift or ban one person. The reason is emailed to them. */
export function CaseActions({ caseId, userId, name, suspended, banned }: { caseId: string; userId: string; name: string; suspended: boolean; banned: boolean }) {
  const [act, setAct] = useState<Act | null>(null)
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, start] = useTransition()
  const router = useRouter()
  if (banned) return null
  const options: Act[] = suspended ? ['unsuspend', 'ban'] : ['warning', 'suspend', 'ban']
  return (
    <div className="mt-3 border-t border-gray-100 pt-3">
      <div className="flex flex-wrap gap-2">
        {options.map(o => (
          <button key={o} type="button" onClick={() => { setAct(act === o ? null : o); setError(null) }}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${act === o ? 'bg-brand-navy text-white' : o === 'ban' ? 'border border-red-300 text-red-700' : 'border border-gray-300 text-gray-700'}`}>{LABEL[o]}</button>
        ))}
      </div>
      {act && (
        <div className="mt-2 space-y-2">
          <textarea rows={3} value={reason} onChange={e => setReason(e.target.value)} placeholder={act === 'unsuspend' ? 'Note (for the record)' : `Reason, emailed to ${name}`} className="w-full rounded-lg border border-gray-200 p-2 text-sm" />
          <button type="button" disabled={pending} className={`rounded-lg px-3 py-2 text-sm font-semibold text-white ${act === 'ban' ? 'bg-red-700' : 'bg-brand-navy'}`} onClick={() => {
            if (act === 'ban' && !window.confirm(`Ban ${name}? Their account closes and their phone and ID are blocked from signing up again.`)) return
            start(async () => {
              const r = await moderateUser({ caseId, userId, action: act, reason })
              if (r.ok) { setAct(null); setReason(''); router.refresh() } else setError(r.error)
            })
          }}>{pending ? 'Working…' : `${LABEL[act]} and email ${name}`}</button>
          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>
      )}
    </div>
  )
}

export function CaseNoteForm({ caseId, status }: { caseId: string; status: string }) {
  const [body, setBody] = useState('')
  const [outcome, setOutcome] = useState<'no_action' | 'warning' | 'suspended' | 'banned'>('no_action')
  const [pending, start] = useTransition()
  const router = useRouter()
  return (
    <div className="mt-3 space-y-3">
      <textarea rows={3} value={body} onChange={e => setBody(e.target.value)} placeholder="Private note (only admins see this)" className="w-full rounded-lg border border-gray-200 p-2 text-sm" />
      <button type="button" disabled={pending || !body.trim()} className="rounded-lg bg-brand-navy px-3 py-2 text-sm font-semibold text-white disabled:opacity-50" onClick={() => start(async () => {
        await addCaseNote(caseId, body); setBody(''); router.refresh()
      })}>Add note</button>
      <div className="flex flex-wrap items-center gap-2 border-t border-gray-100 pt-3">
        {status === 'open' ? (
          <>
            <select value={outcome} onChange={e => setOutcome(e.target.value as typeof outcome)} className="rounded-lg border border-gray-200 px-2 py-2 text-sm">
              <option value="no_action">No action needed</option>
              <option value="warning">Warning sent</option>
              <option value="suspended">Suspended</option>
              <option value="banned">Banned</option>
            </select>
            <button type="button" disabled={pending} className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-800" onClick={() => start(async () => { await closeCase(caseId, outcome); router.refresh() })}>Close case</button>
          </>
        ) : (
          <button type="button" disabled={pending} className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-800" onClick={() => start(async () => { await reopenCase(caseId); router.refresh() })}>Reopen case</button>
        )}
      </div>
    </div>
  )
}
