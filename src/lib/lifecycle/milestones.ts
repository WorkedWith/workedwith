import type { createAdminClient } from '@/lib/supabase/admin'
import type { EmailContent } from '@/lib/email/layout'
import { firstOnePaidEmail, nowGetPaidEmail } from '@/lib/email/trade-emails-v2'

type AdminClient = ReturnType<typeof createAdminClient>
type Column = 'first_accepted_email_sent_at' | 'first_paid_email_sent_at'

/**
 * Claims a one time milestone email for a trade. True only the first time, and only when nothing
 * like it happened before (so trades who were already working before this email existed never get it).
 */
async function claim(admin: AdminClient, tradeUserId: string, column: Column, earlierCount: () => PromiseLike<{ count: number | null }>): Promise<boolean> {
  const { data } = await admin.from('trade_profiles').update((column === 'first_paid_email_sent_at' ? { first_paid_email_sent_at: new Date().toISOString() } : { first_accepted_email_sent_at: new Date().toISOString() })).eq('user_id', tradeUserId).is(column, null).select('user_id')
  if (!data?.length) return false
  const { count } = await earlierCount()
  return (count ?? 0) === 0
}

/** The trade's email for an accepted quote: "Now get paid" the first ever time, otherwise the usual one. */
export async function acceptedEmailFor(admin: AdminClient, p: { tradeUserId: string; quoteId: string; client: string; job: string; usual: EmailContent }): Promise<EmailContent> {
  const first = await claim(admin, p.tradeUserId, 'first_accepted_email_sent_at', () =>
    admin.from('quotes').select('id', { count: 'exact', head: true }).eq('trade_user_id', p.tradeUserId).eq('status', 'accepted').neq('id', p.quoteId))
  return first ? nowGetPaidEmail({ client: p.client, job: p.job }) : p.usual
}

/** The trade's email when reviews open on a paid job: "First one paid" the first ever time, otherwise the usual one. */
export async function paidEmailFor(admin: AdminClient, p: { tradeUserId: string; jobId: string; client: string; job: string; usual: EmailContent }): Promise<EmailContent> {
  const first = await claim(admin, p.tradeUserId, 'first_paid_email_sent_at', () =>
    admin.from('jobs').select('id', { count: 'exact', head: true }).eq('trade_user_id', p.tradeUserId).eq('status', 'paid').neq('id', p.jobId))
  return first ? firstOnePaidEmail({ client: p.client, job: p.job, jobId: p.jobId }) : p.usual
}
