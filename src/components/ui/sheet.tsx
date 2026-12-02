'use client'

import { useEffect, useRef, type ReactNode } from 'react'

/**
 * A full screen panel on phones (so the keyboard never hides what you're typing into) and a centred panel on
 * larger screens. The main action sits top right, where the keyboard can't cover it. When it closes, the page
 * goes back to exactly where it was.
 */
export function Sheet({ open, title, onClose, children, action, footer }: {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
  action?: { label: string; onClick: () => void }
  footer?: ReactNode
}) {
  const savedY = useRef(0)
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useEffect(() => {
    if (!open) return
    savedY.current = window.scrollY
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeRef.current() }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
      const y = savedY.current
      // After the keyboard closes the page can jump; put it back where the trade left it
      requestAnimationFrame(() => window.scrollTo({ top: y, behavior: 'auto' }))
      setTimeout(() => window.scrollTo({ top: y, behavior: 'auto' }), 250)
    }
  }, [open])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-[60] flex justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 hidden bg-black/40 sm:block" />
      <div className="relative flex h-[100dvh] w-full flex-col bg-white sm:h-auto sm:max-h-[85vh] sm:max-w-lg sm:rounded-2xl sm:shadow-2xl">
        <div className="flex items-center justify-between gap-2 border-b border-gray-100 px-3 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
          <button type="button" onClick={onClose} className="min-h-[44px] min-w-[72px] px-1 text-left text-base text-gray-600">Cancel</button>
          <h2 className="truncate text-base font-bold text-brand-navy">{title}</h2>
          {action
            ? <button type="button" onClick={action.onClick} className="min-h-[44px] min-w-[72px] rounded-lg px-1 text-right text-base font-bold text-brand-navy">{action.label}</button>
            : <span className="min-w-[72px]" />}
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4">{children}</div>
        {footer && <div className="border-t border-gray-100 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">{footer}</div>}
      </div>
    </div>
  )
}
