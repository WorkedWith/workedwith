// Pure quote maths, used by the builder preview and the server. Integer pence only.

import { percentOf, vatOn } from '@/lib/money'
import type { DepositFor, NonRefundableFrom, PaymentTiming, PlannedStartType, ClientKind, LineKind, DiscountMode } from '@/types/v42'

/** pricePence is the unit price. quantity defaults to 1 and can be a decimal, for example 2.5 hours. */
export type LineInput = { description: string; pricePence: number; kind: LineKind; quantity: number; /** Save for future quotes */ save?: boolean }
/** value is pence when mode is 'amount', a percentage (for example 10) when mode is 'percent'. */
export type DiscountInput = { mode: DiscountMode; value: number } | null
export type Discounts = { labour: DiscountInput; materials: DiscountInput; job: DiscountInput }
export const NO_DISCOUNTS: Discounts = { labour: null, materials: null, job: null }
export const EMPTY_LINE: LineInput = { description: '', pricePence: 0, kind: 'labour', quantity: 1 }
export type StageInput = { name: string; amountPence: number }

export type DepositInput = {
  required: boolean
  mode: 'amount' | 'percent'
  percent: number
  amountPence: number
  for: DepositFor
  refundable: boolean
  nonRefundableFrom: NonRefundableFrom | null
}

export type QuoteDraftInput = {
  quoteId?: string | null
  jobId?: string | null
  /** Set when quoting a request from the trade's profile; marked quoted once sent */
  requestId?: string | null
  client: { kind: ClientKind; name: string; companyName: string; mobile: string; email: string; jobAddress: string; jobPostcode: string }
  title: string
  description: string
  lines: LineInput[]
  discounts: Discounts
  /** Work already done: no deposit, paid on completion, the client accepts and pays in one go. */
  workDone: boolean
  vatApplies: boolean
  validDays: number
  plannedStart: { type: PlannedStartType; date: string | null }
  deposit: DepositInput
  timing: PaymentTiming
  stages: StageInput[]
  extraTerms: string
  followUps: boolean
  photoPaths: string[]
}

export type Totals = {
  /** Before any discount */
  grossPence: number
  labourPence: number
  materialsPence: number
  labourDiscountPence: number
  materialsDiscountPence: number
  jobDiscountPence: number
  discountPence: number
  netPence: number
  vatPence: number
  totalPence: number
}

export function lineTotalPence(l: Pick<LineInput, 'pricePence' | 'quantity'>): number {
  const qty = Number.isFinite(l.quantity) && l.quantity > 0 ? l.quantity : 1
  return Math.max(0, Math.round((l.pricePence || 0) * qty))
}

function discountOn(base: number, d: DiscountInput): number {
  if (!d || base <= 0 || !(d.value > 0)) return 0
  const raw = d.mode === 'percent' ? Math.round((base * Math.min(100, d.value)) / 100) : Math.round(d.value)
  return Math.min(base, Math.max(0, raw))
}

/**
 * Line totals, then any labour and materials discounts, then any whole job discount, then VAT on what is
 * left (VAT is charged on the discounted price).
 */
export function quoteTotals(lines: LineInput[], vatApplies: boolean, discounts: Discounts = NO_DISCOUNTS, rateBp = 2000): Totals {
  let gross = 0, labour = 0, materials = 0
  for (const l of lines) {
    const t = lineTotalPence(l)
    gross += t
    // Anything not marked as materials counts as labour (older lines saved as 'other' included)
    if (l.kind === 'materials') materials += t
    else labour += t
  }
  const labourDiscount = discountOn(labour, discounts.labour)
  const materialsDiscount = discountOn(materials, discounts.materials)
  const afterParts = gross - labourDiscount - materialsDiscount
  const jobDiscount = discountOn(afterParts, discounts.job)
  const net = afterParts - jobDiscount
  const vat = vatApplies ? vatOn(net, rateBp) : 0
  return {
    grossPence: gross, labourPence: labour, materialsPence: materials,
    labourDiscountPence: labourDiscount, materialsDiscountPence: materialsDiscount, jobDiscountPence: jobDiscount,
    discountPence: labourDiscount + materialsDiscount + jobDiscount,
    netPence: net, vatPence: vat, totalPence: net + vat,
  }
}

export function depositPence(d: DepositInput, totalPence: number): number {
  if (!d.required) return 0
  if (d.mode === 'percent') return percentOf(totalPence, Math.min(100, Math.max(0, d.percent)))
  return Math.max(0, Math.round(d.amountPence))
}

/** The stages the client will pay after any deposit. On completion is one final stage. */
export function plannedStages(input: Pick<QuoteDraftInput, 'timing' | 'stages'>, totalPence: number, deposit: number): StageInput[] {
  if (input.timing === 'on_completion') {
    const balance = totalPence - deposit
    return balance > 0 ? [{ name: 'Balance on completion', amountPence: balance }] : []
  }
  return input.stages.map(s => ({ name: s.name.trim(), amountPence: Math.round(s.amountPence) }))
}

export type QuoteProblem = string
export type ProblemSection = 'client' | 'job' | 'items' | 'deposit' | 'payment' | 'start'
export type DetailedProblem = { section: ProblemSection; message: string }

/** Everything that stops a quote being sent (PRD 6), with the section it belongs to. Empty means it can go. */
export function quoteProblemsDetailed(q: QuoteDraftInput): DetailedProblem[] {
  const out: DetailedProblem[] = []
  const add = (section: ProblemSection, message: string) => out.push({ section, message })
  if (!q.client.name.trim()) add('client', 'Add the client’s name.')
  if (q.client.kind === 'company' && !q.client.companyName.trim()) add('client', 'Add the company name.')
  if (!q.client.mobile.trim()) add('client', 'Add the client’s mobile number.')
  if (!q.client.email.trim()) add('client', 'Add the client’s email address.')
  if (!q.client.jobAddress.trim()) add('client', 'Add the job address.')
  if (!q.title.trim()) add('job', 'Give the job a title.')
  const lines = q.lines.filter(l => l.description.trim() || l.pricePence > 0)
  if (lines.length === 0) add('items', 'Add at least one item with a price.')
  if (lines.some(l => !l.description.trim())) add('items', 'Every item needs a description.')
  if (lines.some(l => !(l.quantity > 0))) add('items', 'Every item needs a quantity above 0.')
  for (const [key, label] of [['labour', 'labour'], ['materials', 'materials'], ['job', 'whole job']] as const) {
    const d = q.discounts[key]
    if (d && d.mode === 'percent' && d.value > 100) add('items', `The ${label} discount can't be more than 100%.`)
  }
  const t = quoteTotals(lines, q.vatApplies, q.discounts)
  if (lines.length > 0 && t.totalPence <= 0) add('items', 'The quote total must be more than £0.')
  if (q.workDone && (q.deposit.required || q.timing !== 'on_completion')) add('payment', 'A job that is already done is paid in one go, with no deposit or stages.')
  if (!q.workDone && q.plannedStart.type === 'date' && !q.plannedStart.date) add('start', 'Pick a planned start date.')
  const dep = depositPence(q.deposit, t.totalPence)
  if (q.deposit.required && !q.workDone) {
    if (dep <= 0) add('deposit', 'Set the deposit amount.')
    if (dep >= t.totalPence) add('deposit', 'The deposit must be less than the quote total.')
    if (!q.deposit.refundable && !q.deposit.nonRefundableFrom) add('deposit', 'Pick when the deposit becomes non refundable.')
    if (q.deposit.nonRefundableFrom === 'payment' && q.client.kind !== 'company') add('deposit', 'Non refundable from payment is only for company clients.')
  }
  if (q.timing === 'in_stages' && !q.workDone) {
    if (q.stages.length === 0) add('payment', 'Add at least one stage.')
    if (q.stages.some(s => !s.name.trim())) add('payment', 'Every stage needs a name.')
    if (q.stages.some(s => s.amountPence <= 0)) add('payment', 'Every stage needs an amount.')
  }
  const stageSum = plannedStages(q, t.totalPence, dep).reduce((s, x) => s + x.amountPence, 0)
  if (t.totalPence > 0 && dep + stageSum !== t.totalPence) add('payment', 'The deposit and stages must add up to the quote total.')
  return out
}

/** Everything that stops a quote being sent (PRD 6). Empty means it can go. */
export function quoteProblems(q: QuoteDraftInput): QuoteProblem[] {
  return quoteProblemsDetailed(q).map(p => p.message)
}

/** Split a gross stage amount into net and VAT in proportion to the quote, for invoices. */
export function splitGross(grossPence: number, quoteNet: number, quoteVat: number): { net: number; vat: number } {
  const total = quoteNet + quoteVat
  if (total <= 0 || quoteVat === 0) return { net: grossPence, vat: 0 }
  const vat = Math.round((grossPence * quoteVat) / total)
  return { net: grossPence - vat, vat }
}
