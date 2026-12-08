import type { createAdminClient } from '@/lib/supabase/admin'
import { formatPence } from '@/lib/money'
import { CardPay } from './card-pay'

type AdminClient = ReturnType<typeof createAdminClient>

export type OnlinePay = { cards: boolean; cardLimit: number; allowPart: boolean } | null

/** Whether the trade takes online payments: pay by bank once their Stripe account is set up, cards if switched on. */
export async function loadOnlinePay(admin: AdminClient, tradeUserId: string): Promise<OnlinePay> {
  const { data: acc } = await admin.from('trade_card_accounts').select('cards_enabled, charges_enabled, card_limit_pence').eq('trade_id', tradeUserId).maybeSingle()
  if (!acc?.charges_enabled) return null
  const { data: tp } = await admin.from('trade_profiles').select('part_payments_enabled').eq('user_id', tradeUserId).maybeSingle()
  return { cards: !!acc.cards_enabled, cardLimit: acc.card_limit_pence as number, allowPart: !!tp?.part_payments_enabled }
}

/** Pay by bank (main) and card (when the trade takes cards) for one due stage (PRD v4.3). */
export function ClientPayExtras({ online, stageId, balancePence }: { online: NonNullable<OnlinePay>; stageId: string; balancePence: number }) {
  const overLimit = online.cards && balancePence > online.cardLimit
  return (
    <CardPay
      stageId={stageId}
      balance={(balancePence / 100).toFixed(2)}
      allowPart={online.allowPart}
      cards={online.cards}
      cardLimit={online.cardLimit}
      limitText={overLimit ? `Cards are limited to ${formatPence(online.cardLimit)} a payment.${online.allowPart ? ' Pay the rest by bank.' : ' Please pay by bank.'}` : null}
    />
  )
}
