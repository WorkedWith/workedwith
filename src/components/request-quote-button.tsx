'use client'

import { useRef, useState, useTransition } from 'react'
import { Sheet } from '@/components/ui/sheet'
import { submitQuoteRequest, type RequestInput } from '@/actions/quote-requests'

type Field = 'name' | 'mobile' | 'email' | 'jobAddress' | 'jobPostcode' | 'description'

/**
 * Request a quote (PRD v4.3, replaces Email now). The client fills in their details once and the request lands
 * in the trade's Jobs ready to quote, so nobody types anything twice.
 */
export function RequestQuoteButton({ tradeProfileId, seededProfileId, businessName, prefill, className }: {
  tradeProfileId?: string
  seededProfileId?: string
  businessName: string
  prefill?: { email?: string; mobile?: string }
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const [v, setV] = useState<Record<Field, string>>({
    name: '', mobile: prefill?.mobile ?? '', email: prefill?.email ?? '', jobAddress: '', jobPostcode: '', description: '',
  })
  const [website, setWebsite] = useState('')
  const [error, setError] = useState<{ message: string; field?: string } | null>(null)
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [pending, start] = useTransition()
  const formRef = useRef<HTMLFormElement>(null)

  const set = (k: Field) => (e: { target: { value: string } }) => setV(p => ({ ...p, [k]: e.target.value }))
  const submit = () => {
    setError(null)
    start(async () => {
      const input: RequestInput = { tradeProfileId, seededProfileId, ...v, website }
      const r = await submitQuoteRequest(input)
      if (r.ok) { setSentTo(r.businessName || businessName); return }
      setError({ message: r.error, field: r.field })
      if (r.field) formRef.current?.querySelector<HTMLElement>(`[name="${r.field}"]`)?.focus()
    })
  }

  const input = (k: Field) =>
    `mt-1 block w-full rounded-xl border px-3 py-3 text-base text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-amber ${error?.field === k ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-300'}`
  const label = 'block text-sm font-semibold text-gray-800'

  return (
    <div className="flex-1">
      <button type="button" onClick={() => setOpen(true)}
        className={className ?? 'inline-flex min-h-[48px] w-full items-center justify-center rounded-xl bg-brand-amber px-4 text-[15px] font-bold text-brand-navy hover:bg-amber-400'}>
        Request a quote
      </button>

      <Sheet open={open} title={sentTo ? 'Request sent' : 'Request a quote'} onClose={() => setOpen(false)}
        action={sentTo ? undefined : { label: pending ? 'Sending' : 'Send', onClick: () => { if (!pending) submit() } }}>
        {sentTo ? (
          <div className="py-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-2xl text-green-700" aria-hidden="true">✓</div>
            <h3 className="mt-4 text-xl font-bold text-brand-navy">Sent to {sentTo}</h3>
            <p className="mt-2 text-gray-700">They&apos;ve got your details and what you need. We&apos;ve emailed you a copy.</p>
            <p className="mt-2 text-gray-700">If they quote through WorkedWith you&apos;ll get a text and an email with a link to see it. Nothing is agreed until you accept.</p>
            <button type="button" onClick={() => setOpen(false)} className="mt-6 min-h-[48px] w-full rounded-xl bg-brand-navy px-4 font-semibold text-white">Done</button>
          </div>
        ) : (
          <form ref={formRef} className="space-y-4 pb-6" onSubmit={e => { e.preventDefault(); submit() }} noValidate>
            <div>
              <label htmlFor="rq-description" className={label}>What do you need doing?</label>
              <textarea id="rq-description" name="description" rows={4} value={v.description} onChange={set('description')}
                placeholder="For example: new consumer unit, 3 bed semi, would like it done in the next month" className={input('description')} />
            </div>
            <div>
              <label htmlFor="rq-name" className={label}>Your name</label>
              <input id="rq-name" name="name" autoComplete="name" value={v.name} onChange={set('name')} className={input('name')} />
            </div>
            <div>
              <label htmlFor="rq-mobile" className={label}>Mobile</label>
              <input id="rq-mobile" name="mobile" type="tel" inputMode="tel" autoComplete="tel" value={v.mobile} onChange={set('mobile')} className={input('mobile')} />
            </div>
            <div>
              <label htmlFor="rq-email" className={label}>Email</label>
              <input id="rq-email" name="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" value={v.email} onChange={set('email')} className={input('email')} />
            </div>
            <div>
              <label htmlFor="rq-address" className={label}>Job address</label>
              <input id="rq-address" name="jobAddress" autoComplete="street-address" value={v.jobAddress} onChange={set('jobAddress')} className={input('jobAddress')} />
            </div>
            <div>
              <label htmlFor="rq-postcode" className={label}>Postcode</label>
              <input id="rq-postcode" name="jobPostcode" autoComplete="postal-code" autoCapitalize="characters" value={v.jobPostcode} onChange={set('jobPostcode')} className={`${input('jobPostcode')} max-w-[12rem] uppercase`} />
            </div>
            {/* Hidden from people; bots fill it in */}
            <div className="hidden" aria-hidden="true">
              <label htmlFor="rq-website">Website</label>
              <input id="rq-website" name="website" tabIndex={-1} autoComplete="off" value={website} onChange={e => setWebsite(e.target.value)} />
            </div>
            {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error.message}</p>}
            <button type="submit" disabled={pending} className="min-h-[48px] w-full rounded-xl bg-brand-amber px-4 font-bold text-brand-navy disabled:opacity-60">
              {pending ? 'Sending' : 'Send request'}
            </button>
            <p className="text-xs text-gray-500">We pass your details to {businessName} so they can quote. They won&apos;t be shared with anyone else.</p>
          </form>
        )}
      </Sheet>
    </div>
  )
}
