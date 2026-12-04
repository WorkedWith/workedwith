import { createAdminClient } from '@/lib/supabase/admin'
import { getSetupChecklist, SETUP_STEPS } from '@/lib/home/setup'

/** On the set up pages, while set up isn't finished: how far along you are and a way back to the steps. */
export async function SetupStrip({ userId }: { userId: string }) {
  const checklist = await getSetupChecklist(createAdminClient(), userId)
  const done = SETUP_STEPS.filter(s => checklist[s.key]).length
  if (done === SETUP_STEPS.length) return null
  return (
    <a href="/welcome" className="mb-4 flex min-h-[48px] items-center justify-between gap-3 rounded-xl bg-brand-navy px-4 text-sm text-white">
      <span><span className="font-semibold">Setting up:</span> {done} of {SETUP_STEPS.length} done</span>
      <span className="font-semibold text-brand-amber">All steps ›</span>
    </a>
  )
}
