import { runModerationDaily } from '@/lib/moderation/cases'
import { coverOutstandingPayByBankFees } from '@/lib/cards/connect-webhook'
import type { createAdminClient } from '@/lib/supabase/admin'
import { runTrialMaintenance } from '@/lib/plan-maintenance'
import { runTradeLifecycleEmails } from '@/lib/lifecycle/trade-emails'
import { runConnectionMaintenance } from '@/lib/getting-paid/connection-maintenance'
import { runQuoteFollowUps } from '@/lib/quotes/follow-ups'
import { runStageReminders } from '@/lib/stages/reminders'
import { runBankSync } from '@/lib/payments/bank-sync'
import { runChasing } from '@/lib/chasing/engine'
import { runReviewWindows } from '@/lib/reviews/windows'
import { runAccountingSync } from '@/lib/accounting/sync'
import { runChargebackReminders } from '@/lib/cards/connect-webhook'
import { runRetention } from '@/lib/retention/run'

type AdminClient = ReturnType<typeof createAdminClient>

/**
 * Daily v4.2 jobs. Run from the existing 08:00 cron so the project stays within two Vercel crons.
 * Each step is isolated so one failure never stops the rest.
 */
export async function runDailyV42(admin: AdminClient): Promise<Record<string, unknown>> {
  const results: Record<string, unknown> = {}
  const steps: [string, () => Promise<unknown>][] = [
    ['trials', () => runTrialMaintenance(admin)],
    ['tradeLifecycleEmails', () => runTradeLifecycleEmails(admin)],
    ['bankConnections', () => runConnectionMaintenance(admin)],
    ['bankSync', () => runBankSync(admin)],
    ['quoteFollowUps', () => runQuoteFollowUps(admin)],
    ['stageReminders', () => runStageReminders(admin)],
    ['chasing', () => runChasing(admin)],
    ['reviewWindows', () => runReviewWindows(admin)],
    ['accountingSync', () => runAccountingSync(admin)],
    ['chargebackReminders', () => runChargebackReminders(admin)],
    ['payByBankFees', () => coverOutstandingPayByBankFees(admin)],
    ['moderation', () => runModerationDaily(admin)],
    ['retention', () => runRetention(admin)],
  ]
  for (const [name, fn] of steps) {
    try {
      results[name] = await fn()
    } catch (err) {
      console.error(`daily v4.2 step ${name} failed:`, err)
      results[name] = { error: err instanceof Error ? err.message : 'failed' }
    }
  }
  return results
}
