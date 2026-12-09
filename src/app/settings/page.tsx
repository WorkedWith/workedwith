import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { AppHeader } from '@/components/app-header'
import { SettingsContent } from './settings-content'
import { TipsToggle } from './tips-toggle'

export const metadata = { title: 'Settings | WorkedWith', robots: { index: false } }

export default async function SettingsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/sign-in')

  const admin = createAdminClient()
  const { data: rawUser } = await admin.from('users').select('user_type, tips_emails').eq('id', user.id).single()
  const userType = rawUser ? (rawUser.user_type as string | null) : null

  return (
    <main className="min-h-screen bg-gray-50">
      <AppHeader />

      <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
        <h1 className="mb-6 text-2xl font-bold text-brand-navy">Settings</h1>
        <SettingsContent email={user.email ?? ''} userType={userType} tips={userType === 'trade' || userType === 'both' ? <TipsToggle initial={(rawUser?.tips_emails as boolean | null) ?? true} /> : null} />
      </div>
    </main>
  )
}
