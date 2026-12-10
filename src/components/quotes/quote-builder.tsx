'use client'

import { useEffect, useMemo, useState, useTransition } from 'react'
import { saveQuoteDraft, sendQuote } from '@/actions/quotes'
import { depositPence, plannedStages, quoteProblemsDetailed, quoteTotals, type ProblemSection, type QuoteDraftInput } from '@/lib/quotes/calc'
import { formatPenceExact } from '@/lib/money'
import { Button, Card, ErrorText, Notice } from '@/components/ui'
import { ClientSection } from './client-section'
import { JobSection } from './job-section'
import { LinesSection } from './lines-section'
import { DepositSection } from './deposit-section'
import { PaymentSection } from './payment-section'
import { StartSection } from './start-section'
import { MoreSection } from './more-section'
import { PhotoPicker } from './photo-picker'
import { QuoteDocument } from './quote-document'
import type { PastClientOption, PastQuoteOption, SavedItemOption } from './builder-types'

type Props = {
  initial: QuoteDraftInput
  businessName: string
  vatRegistered: boolean
  onlinePayReady?: boolean
  savedItems: SavedItemOption[]
  pastQuotes: PastQuoteOption[]
  pastClients?: PastClientOption[]
  isNewVersion: boolean
  blockers: string[]
  photoPreviews: Record<string, string>
}

/**
 * The quote builder (PRD 6). One column, works one handed on a phone. The default quote needs only the
 * client, the job and the price. A sticky bar keeps the total and the Send button in reach.
 */
export function QuoteBuilder({ initial, businessName, vatRegistered, onlinePayReady = true, savedItems, pastQuotes, pastClients = [], isNewVersion, blockers, photoPreviews }: Props) {
  const [q, setQ] = useState<QuoteDraftInput>(initial)
  const [previews, setPreviews] = useState<Record<string, string>>(photoPreviews)
  const [preview, setPreview] = useState(false)
  // While a field has focus the keyboard is up on phones: shrink the bar to just the total
  const [typing, setTyping] = useState(false)
  useEffect(() => {
    const isField = (t: EventTarget | null) => t instanceof HTMLElement && t.matches('input:not([type=checkbox]):not([type=radio]), textarea, select')
    const onIn = (e: FocusEvent) => { if (isField(e.target)) setTyping(true) }
    const onOut = (e: FocusEvent) => { if (isField(e.target) && !isField(e.relatedTarget)) setTyping(false) }
    document.addEventListener('focusin', onIn)
    document.addEventListener('focusout', onOut)
    return () => { document.removeEventListener('focusin', onIn); document.removeEventListener('focusout', onOut) }
  }, [])
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [pending, start] = useTransition()
  const set = (patch: Partial<QuoteDraftInput>) => {
    setNotice(null)
    setQ(prev => ({ ...prev, ...patch }))
  }

  const totals = quoteTotals(q.lines, vatRegistered && q.vatApplies, q.discounts)
  const detailed = useMemo(() => quoteProblemsDetailed(q), [q])
  const [showProblems, setShowProblems] = useState(false)
  const problemsIn = (section: ProblemSection) => (showProblems ? detailed.filter(p => p.section === section).map(p => p.message) : [])
  const dep = depositPence(q.deposit, totals.totalPence)

  function save() {
    setError(null)
    start(async () => {
      const r = await saveQuoteDraft(q)
      if (r.ok && r.data) {
        setQ(prev => ({ ...prev, quoteId: r.data!.quoteId, jobId: r.data!.jobId }))
        setNotice('Draft saved.')
      } else if (!r.ok) setError(r.error)
    })
  }
  /** Deposit prompt: save the quote as a draft, then go and set up pay by bank, and come back to it. */
  function saveThenSetUpPayByBank() {
    setError(null)
    start(async () => {
      const r = await saveQuoteDraft(q)
      if (r.ok && r.data) window.location.href = `/profile/getting-paid?resume=${r.data.quoteId}`
      else if (!r.ok) setError(`${r.error} Save the quote first, then set up pay by bank in Getting paid.`)
    })
  }
  function send() {
    setError(null)
    if (blockers.length) {
      setError(blockers[0])
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    if (detailed.length) {
      setPreview(false)
      setShowProblems(true)
      setError(`${detailed.length === 1 ? 'One thing' : `${detailed.length} things`} to sort before you can send. They're marked in red.`)
      requestAnimationFrame(() => document.getElementById(`section-${detailed[0].section}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
      return
    }
    start(async () => {
      const r = await sendQuote(q)
      if (r.ok && r.data) window.location.href = `/jobs/${r.data.jobId}?sent=1`
      else if (!r.ok) setError(r.error)
    })
  }

  return (
    <div className="space-y-4">
      {blockers.map(b => (
        <Notice key={b} tone="amber">
          {b}{b.includes('bank details') && <> <a href="/profile/getting-paid" className="font-semibold underline">Add bank details</a></>}
        </Notice>
      ))}
      {isNewVersion && <Notice tone="blue">You are editing a quote the client already has. Sending makes a new version and they must accept again.</Notice>}

      {pastQuotes.length > 0 && !q.quoteId && !q.jobId && (
        <details className="rounded-2xl border border-gray-200 bg-white p-4">
          <summary className="min-h-[32px] cursor-pointer text-sm font-semibold text-brand-navy">Copy a previous quote</summary>
          <ul className="mt-2 divide-y divide-gray-100">
            {pastQuotes.map(p => (
              <li key={p.id}><a href={`/quotes/new?copy=${p.id}`} className="flex min-h-[48px] items-center justify-between gap-3 text-sm"><span>{p.title} <span className="text-gray-500">for {p.clientName}</span></span><span className="tabular-nums text-gray-600">{formatPenceExact(p.totalPence)}</span></a></li>
            ))}
          </ul>
        </details>
      )}

      {preview ? (
        <QuoteDocument q={{
          businessName, title: q.title || 'Your job', description: q.description || null, clientName: q.client.name || 'Client',
          clientCompany: q.client.kind === 'company' ? q.client.companyName : null, jobAddress: q.client.jobAddress || null,
          lines: q.lines.filter(l => l.description || l.pricePence), vatApplies: vatRegistered && q.vatApplies, ...totals, workDone: q.workDone,
          deposit: { required: q.deposit.required, amountPence: dep, for: q.deposit.for, refundable: q.deposit.refundable, nonRefundableFrom: q.deposit.nonRefundableFrom },
          stages: plannedStages(q, totals.totalPence, dep), plannedStart: q.plannedStart,
          validUntil: new Date(Date.now() + q.validDays * 86_400_000).toISOString(), clientKind: q.client.kind,
          photos: q.photoPaths.map(p => previews[p]).filter(Boolean).map(url => ({ url })),
        }} />
      ) : (
        <>
          <Section id="client" problems={problemsIn('client')}><ClientSection q={q} set={set} pastClients={pastClients} /></Section>
          <Section id="job" problems={problemsIn('job')}><JobSection q={q} set={set} /></Section>
          <Section id="items" problems={problemsIn('items')}><LinesSection q={q} set={set} savedItems={savedItems} vatRegistered={vatRegistered} /></Section>
          {!q.workDone && (
            <>
              <Section id="deposit" problems={problemsIn('deposit')}><DepositSection q={q} set={set} vatRegistered={vatRegistered} onlinePayReady={onlinePayReady} onSetUpPayByBank={saveThenSetUpPayByBank} /></Section>
              <Section id="payment" problems={problemsIn('payment')}><PaymentSection q={q} set={set} vatRegistered={vatRegistered} /></Section>
              <Section id="start" problems={problemsIn('start')}><StartSection q={q} set={set} /></Section>
            </>
          )}
          <Card>
            <h2 className="text-base font-bold text-brand-navy">Photos</h2>
            <p className="mb-3 text-xs text-gray-500">Optional. Shown to the client with the quote.</p>
            <PhotoPicker folder="quotes" paths={q.photoPaths} previews={previews} onChange={(paths, pv) => { setPreviews(pv); set({ photoPaths: paths }) }} />
          </Card>
          <MoreSection q={q} set={set} />
        </>
      )}

      {/* Actions live at the foot of the page; the sticky bar below stays slim so the form has room */}
      <div id="quote-actions" className="scroll-mt-4 rounded-2xl border border-gray-200 bg-white p-4">
        <div className="flex items-baseline justify-between">
          <p className="text-sm text-gray-600">Total</p>
          <p className="text-xl font-bold tabular-nums text-brand-navy">{formatPenceExact(totals.totalPence)}</p>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button type="button" variant="outline" onClick={() => { setPreview(p => !p); window.scrollTo({ top: 0 }) }}>{preview ? 'Back to edit' : 'Preview'}</Button>
          <Button type="button" variant="outline" onClick={save} disabled={pending}>Save draft</Button>
        </div>
        <Button type="button" full onClick={send} disabled={pending} className="mt-2">{pending ? 'Working…' : 'Send quote'}</Button>
        {notice && <p className="mt-2 text-sm text-green-700">{notice}</p>}
        <ErrorText>{error}</ErrorText>
      </div>

      <div className={`sticky bottom-0 z-20 -mx-4 border-t border-gray-200 bg-white/95 px-4 backdrop-blur sm:bottom-4 sm:mx-0 sm:rounded-2xl sm:border ${typing ? 'py-1.5' : 'py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]'}`}>
        <div className="flex items-center justify-between gap-3">
          <p className="tabular-nums text-brand-navy">
            <span className="text-sm text-gray-500">Total </span>
            <span className={`font-bold ${typing ? 'text-base' : 'text-lg'}`}>{formatPenceExact(totals.totalPence)}</span>
          </p>
          {typing ? (
            <a href="#quote-actions" onMouseDown={e => e.preventDefault()} onClick={e => { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur(); document.getElementById('quote-actions')?.scrollIntoView({ behavior: 'smooth' }) }}
              className="flex h-9 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-brand-navy" aria-label="Go to send and save">
              Send <span aria-hidden="true">↓</span>
            </a>
          ) : (
            <div className="flex gap-2">
              <Button type="button" variant="ghost" onClick={() => setPreview(p => !p)}>{preview ? 'Edit' : 'Preview'}</Button>
              <Button type="button" onClick={send} disabled={pending}>{pending ? 'Working…' : 'Send'}</Button>
            </div>
          )}
        </div>
        {!typing && error && <p className="text-sm text-red-700">{error}</p>}
      </div>
    </div>
  )
}

/** Wraps a builder section; when Send finds something missing there, it's outlined in red with what to fix. */
function Section({ id, problems, children }: { id: ProblemSection; problems: string[]; children: React.ReactNode }) {
  const bad = problems.length > 0
  return (
    <div id={`section-${id}`} className={`scroll-mt-24 rounded-2xl ${bad ? 'ring-2 ring-red-400 ring-offset-2' : ''}`}>
      {bad && (
        <ul className="mb-2 space-y-0.5 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
          {problems.map(p => <li key={p}>{p}</li>)}
        </ul>
      )}
      {children}
    </div>
  )
}
