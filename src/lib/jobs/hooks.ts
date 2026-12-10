import type { createAdminClient } from '@/lib/supabase/admin'

type AdminClient = ReturnType<typeof createAdminClient>

/**
 * Called whenever a stage becomes due (deposit on acceptance, approved, or requested by the trade).
 * Phase 6 issues the invoice here; phase 11 queues the accounting sync.
 */
export async function onStageDue(admin: AdminClient, stageId: string): Promise<void> {
  const { issueInvoiceForStage } = await import('@/lib/invoices/issue')
  await issueInvoiceForStage(admin, stageId)
  // Paid early by the client: the stage is paid (or part paid) as soon as it's due, so nothing is chased
  const { data: st } = await admin.from('payment_stages').select('amount_pence, amount_paid_pence, job_id').eq('id', stageId).maybeSingle()
  if (st && (st.amount_paid_pence as number) > 0) {
    const full = (st.amount_paid_pence as number) >= (st.amount_pence as number)
    await admin.from('payment_stages').update({ status: full ? 'paid' : 'part_paid', paid_at: full ? new Date().toISOString() : null }).eq('id', stageId)
  }
}
