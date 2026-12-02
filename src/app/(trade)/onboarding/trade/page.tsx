import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { TradeOnboardingForm } from './trade-onboarding-form'
import { parentTrade } from '@/lib/trade-types'

export const metadata = { title: 'Create your trade profile | WorkedWith' }

type PageProps = {
  searchParams: Promise<{ redirect?: string; upgrading?: string; seeded_token?: string }>
}

export default async function TradeOnboardingPage({ searchParams }: PageProps) {
  const { redirect: redirectParam, upgrading: upgradingParam, seeded_token } = await searchParams
  // Only allow internal redirects
  const redirectTo = redirectParam?.startsWith('/') ? redirectParam : undefined
  const upgrading = upgradingParam === 'true'

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/')

  const admin = createAdminClient()
  const { data: userData } = await admin
    .from('users')
    .select('*')
    .eq('id', user.id)
    .single()

  if (!userData || userData.verification_tier === 'unverified') {
    const next = seeded_token
      ? `/onboarding/trade?seeded_token=${encodeURIComponent(seeded_token)}`
      : '/onboarding/trade'
    redirect(`/verify/phone?next=${encodeURIComponent(next)}`)
  }

  // Already has a trade profile — skip onboarding
  const { data: existing } = await admin
    .from('trade_profiles')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle()

  if (existing) redirect(redirectTo ?? '/dashboard')

  // Pre-populate form from seeded profile if a token is present
  let seededExtra: string[] = []
  let seededData: { businessName: string; tradeCategory: string; slug: string; operatingAreas: string[] } | undefined
  if (seeded_token) {
    const { data: rawSeeded } = await admin
      .from('seeded_profiles')
      .select('business_name, trade_category, trade_categories, slug, operating_areas')
      .eq('claim_token', seeded_token)
      .eq('status', 'unclaimed')
      .maybeSingle()

    if (rawSeeded) {
      seededExtra = ((rawSeeded.trade_categories as string[] | null) ?? []).filter(Boolean)
      seededData = {
        businessName: rawSeeded.business_name as string,
        tradeCategory: parentTrade(rawSeeded.trade_category as string) ?? (rawSeeded.trade_category as string),
        slug: rawSeeded.slug as string,
        operatingAreas: (rawSeeded.operating_areas as string[]) ?? [],
      }
    }
  }

  const extraTrades = seededExtra.filter(t => t !== seededData?.tradeCategory)

  return (
    <main className="min-h-screen bg-brand-navy flex flex-col items-center px-4 pb-10 pt-8 sm:justify-center sm:py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <span className="text-2xl font-bold tracking-tight text-white">
            Worked<span className="text-brand-amber">With</span>
          </span>
          <h1 className="mt-4 text-2xl sm:text-3xl font-bold text-white">
            {seededData ? 'Complete your claim' : 'Create your trade profile'}
          </h1>
          {seededData ? (
            <p className="mt-2 text-sm text-white/60">
              We have pre-filled your details from the listing. Edit anything before saving.{extraTrades.length > 0 ? ` Your other listed trades (${extraTrades.join(', ')}) will be added too.` : ''}
            </p>
          ) : (
            <p className="mt-2 text-sm text-white/60">
              This is how clients will find and trust you.
            </p>
          )}
        </div>
        <TradeOnboardingForm
          redirectTo={redirectTo}
          upgrading={upgrading}
          seededToken={seeded_token}
          seededData={seededData}
        />
      </div>
    </main>
  )
}
