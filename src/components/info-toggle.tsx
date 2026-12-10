import type { ReactNode } from 'react'

/**
 * Keeps pages short: a small "ⓘ" line that opens the extra detail when tapped. No script needed.
 */
export function InfoToggle({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) {
  return (
    <details className={`group ${className}`}>
      <summary className="inline-flex min-h-[36px] cursor-pointer list-none items-center gap-1.5 text-sm font-medium text-brand-navy [&::-webkit-details-marker]:hidden">
        <span aria-hidden className="flex h-5 w-5 items-center justify-center rounded-full border border-current text-[11px] font-bold leading-none">i</span>
        <span className="underline decoration-gray-300 underline-offset-2">{label}</span>
      </summary>
      <div className="mt-2 rounded-xl bg-gray-50 p-3 text-sm leading-relaxed text-gray-700">{children}</div>
    </details>
  )
}
