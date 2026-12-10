import { createAdminClient } from '@/lib/supabase/admin'
import { cardsMode } from '@/lib/cards/mode'
import { Card } from '@/components/ui'
import { CardsControls } from './cards-controls'

/** Take payments online: pay by bank (free to the trade, WorkedWith covers the fee) and optional cards. */
export async function CardsSection({ userId }: { userId: string }) {
  const admin = createAdminClient()
  const { data } = await admin.from('trade_card_accounts').select('*').eq('trade_id', userId).maybeSingle()
  return (
    <Card>
      <h2 className="text-lg font-bold text-brand-navy">Take payments online</h2>
      <p className="mt-1 text-sm text-gray-600">Recommended. Set up with Stripe and your clients get a Pay by bank button on every deposit and invoice. It&apos;s free to set up, with no monthly fee, and pay by bank costs you nothing.</p>
      <div className="mt-4">
        <CardsControls mock={cardsMode() === 'mock'} account={data ? { charges: !!data.charges_enabled, enabled: !!data.cards_enabled, limit: ((data.card_limit_pence as number) / 100).toFixed(0) } : null} />
      </div>
    </Card>
  )
}
