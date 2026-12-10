/**
 * Each rating in a review, one per row on a phone (two columns on wider screens), so long labels
 * never push the stars or the number off the card.
 */
export function ScoreRows({ scores, className = '' }: { scores: { label: string; value: number | null | undefined }[]; className?: string }) {
  const shown = scores.filter((s): s is { label: string; value: number } => typeof s.value === 'number' && s.value > 0)
  if (shown.length === 0) return null
  return (
    <dl className={`grid grid-cols-1 gap-x-6 gap-y-1.5 sm:grid-cols-2 ${className}`}>
      {shown.map(s => {
        const filled = Math.round(s.value)
        return (
          <div key={s.label} className="flex min-w-0 items-center justify-between gap-3">
            <dt className="min-w-0 truncate text-sm text-gray-600">{s.label}</dt>
            <dd className="flex shrink-0 items-center gap-2">
              <span className="text-sm tracking-tight" aria-label={`${s.value.toFixed(1)} out of 5`}>
                {[1, 2, 3, 4, 5].map(n => <span key={n} className={n <= filled ? 'text-brand-amber' : 'text-gray-200'} aria-hidden>★</span>)}
              </span>
              <span className="w-7 text-right text-sm font-medium tabular-nums text-gray-700">{s.value.toFixed(1)}</span>
            </dd>
          </div>
        )
      })}
    </dl>
  )
}

/** What a trade is asked about a client, with the hint shown under each. */
export const CLIENT_QUESTIONS = [
  { key: 'payment', col: 'payment_score', label: 'Prompt payment', hint: 'Paid on time, without chasing' },
  { key: 'scopeClarity', col: 'scope_clarity_score', label: 'Job clarity', hint: 'Clear about what they wanted' },
  { key: 'siteAccess', col: 'site_access_score', label: 'Site access', hint: 'Easy and safe to get in and work' },
  { key: 'keptToJob', col: 'kept_to_job_score', label: 'Kept to the agreed job', hint: 'Didn’t keep adding work without agreeing a price' },
  { key: 'communication', col: 'communication_score', label: 'Communication', hint: 'Easy to reach and quick to reply' },
] as const

/** What a client is asked about a trade. Reliability only appears on older reviews. */
export const TRADE_QUESTIONS = [
  { key: 'quality', col: 'quality_score', label: 'Quality of work', hint: 'How good the finished work is' },
  { key: 'timekeeping', col: 'timekeeping_score', label: 'Timekeeping', hint: 'Turned up when they said they would' },
  { key: 'tidiness', col: 'tidiness_score', label: 'Tidiness', hint: 'Left the site clean and tidy' },
  { key: 'value', col: 'value_score', label: 'Value for money', hint: 'Fair price for the work done' },
  { key: 'stuckToQuote', col: 'stuck_to_quote_score', label: 'Stuck to the quote', hint: 'No surprise costs' },
  { key: 'communication', col: 'communication_score', label: 'Communication', hint: 'Easy to reach and kept you updated' },
] as const
const OLDER_TRADE = [{ col: 'reliability_score', label: 'Reliability' }] as const

/** Every rating in a review, ready for ScoreRows (older questions included when they were answered). */
export function reviewScores(r: Record<string, unknown>, about: 'trade' | 'client'): { label: string; value: number | null }[] {
  const qs: readonly { col: string; label: string }[] = about === 'trade' ? [...TRADE_QUESTIONS, ...OLDER_TRADE] : CLIENT_QUESTIONS
  return qs.map(q => ({ label: q.label, value: r[q.col] === null || r[q.col] === undefined ? null : Number(r[q.col]) }))
}

export const CLIENT_SCORE_LABELS = { payment: 'Prompt payment', communication: 'Communication', scopeClarity: 'Job clarity', siteAccess: 'Site access', keptToJob: 'Kept to the agreed job' } as const
export const TRADE_SCORE_LABELS = { quality: 'Quality of work', reliability: 'Reliability', value: 'Value for money', communication: 'Communication' } as const
