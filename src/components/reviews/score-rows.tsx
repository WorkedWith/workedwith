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

export const CLIENT_SCORE_LABELS = { payment: 'Paying', communication: 'Communication', scopeClarity: 'Clear about the job', siteAccess: 'Site access' } as const
export const TRADE_SCORE_LABELS = { quality: 'Quality of work', reliability: 'Reliability', value: 'Value', communication: 'Communication' } as const
