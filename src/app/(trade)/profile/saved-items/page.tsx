import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { PageShell, PageTitle } from '@/components/ui'
import { SavedItemsClient } from './saved-items-client'
import type { LineKind } from '@/types/v42'

export const metadata = { title: 'Saved items | WorkedWith' }

export default async function SavedItemsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/sign-in')
  const admin = createAdminClient()
  const { data } = await admin.from('saved_items').select('id, description, price_pence, kind, starred, use_count').eq('trade_id', user.id)
    .order('starred', { ascending: false }).order('use_count', { ascending: false }).order('description')
  return (
    <PageShell>
      <PageTitle title="Saved items" sub="Suggested as you type on a quote." back={{ href: '/profile/settings', label: 'Edit profile' }} />
      <SavedItemsClient items={(data ?? []).map(i => ({ id: i.id as string, description: i.description as string, pricePence: i.price_pence as number, kind: (i.kind as LineKind | null) ?? 'other', starred: !!i.starred, useCount: (i.use_count as number | null) ?? 0 }))} />
    </PageShell>
  )
}
