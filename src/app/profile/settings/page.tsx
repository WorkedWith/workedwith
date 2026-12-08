import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { AppHeader } from '@/components/app-header'
import { TradeProfileMenu } from '@/components/trade-profile-menu'

export const metadata = { title: 'Edit profile | WorkedWith', robots: { index: false } }

/** Everything a trade can change, behind Edit profile. My profile itself shows what clients see. */
export default async function ProfileSettingsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/sign-in')
  return (
    <div className="min-h-screen bg-gray-50">
      <AppHeader />
      <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6">
        <a href="/profile" className="inline-flex min-h-[44px] items-center text-sm font-semibold text-brand-navy">‹ My profile</a>
        <h1 className="mb-4 text-xl font-bold text-brand-navy">Edit profile</h1>
        <TradeProfileMenu />
      </div>
    </div>
  )
}
