'use client'

/** Second "Get early access" button lower down: scrolls back to the form and puts the cursor in the first field. */
export function JoinButton() {
  return (
    <a
      href="#join"
      onClick={e => {
        const form = document.getElementById('join')
        const first = document.getElementById('business_name') as HTMLInputElement | null
        if (!form) return
        e.preventDefault()
        form.scrollIntoView({ behavior: 'smooth', block: 'start' })
        // Focus without a second jump, so the keyboard opens on phones
        first?.focus({ preventScroll: true })
      }}
      className="flex min-h-[52px] w-full items-center justify-center rounded-xl bg-brand-amber px-6 text-base font-bold text-brand-navy hover:bg-amber-400 sm:inline-flex sm:w-auto"
    >
      Get early access
    </a>
  )
}
