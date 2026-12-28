'use client'

import { useEffect, useRef, useState } from 'react'
import { newEventId, trackMeta } from '@/lib/meta/pixel'
import { useFormState, useFormStatus } from 'react-dom'
import { joinEarlyAccess, type EarlyAccessState } from '@/actions/join-early-access'
import { TRADE_TYPES } from '@/lib/trade-types'

const input = 'min-h-[48px] w-full rounded-xl border border-gray-300 bg-white px-3.5 py-3 text-base text-gray-900 focus:border-brand-navy focus:outline-none focus:ring-2 focus:ring-brand-navy/20'
const label = 'mb-1.5 block text-sm font-semibold text-gray-800'
const select = `${input} appearance-none pr-10`

function CopyLink() {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard?.writeText('https://workedwith.co.uk/early-access').then(() => setCopied(true), () => setCopied(false))
      }}
      className="inline-flex min-h-[44px] items-center rounded-xl border border-gray-300 px-4 text-sm font-semibold text-brand-navy hover:bg-gray-50"
    >
      {copied ? 'Link copied' : 'Copy the link'}
    </button>
  )
}

function Submit() {
  const { pending } = useFormStatus()
  return (
    <button type="submit" disabled={pending} className="flex min-h-[52px] w-full items-center justify-center rounded-xl bg-brand-amber px-6 text-base font-bold text-brand-navy hover:bg-amber-400 disabled:opacity-60">
      {pending ? 'Sending' : 'Get early access'}
    </button>
  )
}

export function EarlyAccessForm({ source }: { source?: string }) {
  const [state, action] = useFormState<EarlyAccessState, FormData>(joinEarlyAccess, { ok: false })
  // Event ID made in the browser (not during server render), shared with the server copy of the event
  const [eventId, setEventId] = useState('')
  useEffect(() => { setEventId(newEventId()) }, [])
  const sentRef = useRef(false)
  useEffect(() => {
    if (state.ok && state.isNew && state.eventId && !sentRef.current) {
      sentRef.current = true
      trackMeta('CompleteRegistration', { content_name: 'early_access' }, state.eventId)
    }
  }, [state])
  if (state.ok) {
    const first = state.name?.split(/\s+/)[0]
    return (
      <div>
        <h2 className="text-2xl font-bold text-brand-navy">You&apos;re on the list{first ? `, ${first}` : ''}.</h2>
        <p className="mt-3 leading-relaxed text-gray-600">
          We&apos;ve sent a confirmation to <span className="font-semibold text-gray-900">{state.email}</span>. We&apos;ll email you
          again the day WorkedWith opens, and you&apos;ll get in before everyone else.
        </p>
        <dl className="mt-6 divide-y divide-gray-200 border-y border-gray-200">
          <div className="py-4">
            <dt className="font-semibold text-brand-navy">See how it works</dt>
            <dd className="mt-1 text-sm text-gray-600">
              The 58 second video on the <a href="/" className="underline">home page</a> walks through a job from quote to paid.
            </dd>
          </div>
          <div className="py-4">
            <dt className="font-semibold text-brand-navy">Know another trade who&apos;d want this?</dt>
            <dd className="mt-1 text-sm text-gray-600">Send them workedwith.co.uk/early-access</dd>
            <dd className="mt-3"><CopyLink /></dd>
          </div>
        </dl>
        <p className="mt-6 text-sm text-gray-500">Not in your inbox? Check your spam folder, or email hello@workedwith.co.uk.</p>
      </div>
    )
  }
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="meta_event_id" value={eventId} />
      <div className="mb-6">
        <h2 className="text-xl font-bold text-brand-navy">Join the early access list</h2>
        <p className="mt-1 text-sm text-gray-500">Takes a minute. We only use this to tell you when we open.</p>
      </div>
      <input type="hidden" name="source" value={source ?? ''} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label htmlFor="name" className={label}>Your name</label><input id="name" name="name" required autoComplete="name" className={input} /></div>
        <div><label htmlFor="business_name" className={label}>Business name</label><input id="business_name" name="business_name" required autoComplete="organization" className={input} /></div>
      </div>
      <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
        <div><label htmlFor="trade" className={label}>Your trade</label>
          <div className="relative">
            <select id="trade" name="trade" required defaultValue="" className={select}>
              <option value="" disabled>Choose a trade</option>
              {TRADE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
            <svg aria-hidden="true" viewBox="0 0 20 20" className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-500">
              <path d="M5.5 7.5 10 12l4.5-4.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
        <div><label htmlFor="postcode" className={label}>Postcode</label><input id="postcode" name="postcode" required autoComplete="postal-code" autoCapitalize="characters" className={input} /></div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label htmlFor="email" className={label}>Email</label><input id="email" name="email" type="email" required autoComplete="email" className={input} /></div>
        <div><label htmlFor="mobile" className={label}>Mobile <span className="font-normal text-gray-500">(optional)</span></label><input id="mobile" name="mobile" type="tel" autoComplete="tel" className={input} /></div>
      </div>
      <fieldset>
        <legend className={label}>Is your business a limited company?</legend>
        <div className="flex flex-wrap gap-2">
          {[['yes', 'Yes'], ['no', 'No']].map(([v, l]) => (
            <label key={v} className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-gray-300 px-4 text-sm has-[:checked]:border-brand-navy has-[:checked]:bg-brand-navy/5">
              <input type="radio" className="h-4 w-4 accent-brand-navy" name="is_limited_company" value={v} required />{l}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="flex items-start gap-3 text-sm text-gray-700">
        <input type="checkbox" name="consent" required className="mt-0.5 h-5 w-5 shrink-0 accent-brand-navy" />
        <span>Email me when WorkedWith opens. You can unsubscribe at any time. See our <a href="/privacy" className="underline">privacy policy</a>.</span>
      </label>
      {state.error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{state.error}</p>}
      <Submit />
    </form>
  )
}
