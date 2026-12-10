import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { loadBuilderContext } from '@/lib/quotes/builder-context'
import { bundleToInput, loadQuote } from '@/lib/quotes/service'
import { QuoteBuilder } from '@/components/quotes/quote-builder'
import { PageShell, PageTitle } from '@/components/ui'

export const metadata = { title: 'New quote | WorkedWith' }

export default async function NewQuotePage({ searchParams }: { searchParams: { copy?: string; request?: string } }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/sign-in')
  const admin = createAdminClient()
  const { data: tp } = await admin.from('trade_profiles').select('id').eq('user_id', user.id).maybeSingle()
  if (!tp) redirect('/onboarding/trade')

  const ctx = await loadBuilderContext(admin, user.id)
  let initial = ctx.defaults
  if (searchParams.copy) {
    const b = await loadQuote(admin, searchParams.copy)
    if (b && b.quote.trade_user_id === user.id) initial = { ...bundleToInput(b, { copy: true }), extraTerms: b.quote.extra_terms ?? ctx.defaults.extraTerms }
  }

  // Quoting a request from the profile: the client's details are already known
  if (searchParams.request && /^[0-9a-f-]{36}$/i.test(searchParams.request)) {
    const { data: r } = await admin.from('quote_requests').select('*').eq('id', searchParams.request).eq('trade_profile_id', tp.id as string).maybeSingle()
    if (r) {
      initial = {
        ...initial,
        requestId: r.id as string,
        client: { ...initial.client, name: r.client_name as string, mobile: r.client_mobile as string, email: r.client_email as string, jobAddress: r.job_address as string, jobPostcode: (r.job_postcode as string | null) ?? '' },
        description: r.description as string,
      }
    }
  }

  return (
    <PageShell>
      <PageTitle title="New quote" back={{ href: '/jobs', label: 'Jobs' }} />
      <QuoteBuilder initial={initial} businessName={ctx.businessName} vatRegistered={ctx.vatRegistered} onlinePayReady={ctx.onlinePayReady} savedItems={ctx.savedItems} pastQuotes={ctx.pastQuotes} pastClients={ctx.pastClients} isNewVersion={false} blockers={ctx.blockers} photoPreviews={{}} />
    </PageShell>
  )
}
