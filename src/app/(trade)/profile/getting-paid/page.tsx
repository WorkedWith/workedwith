import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { getBankAccountSummary } from '@/lib/getting-paid/bank-account'
import { formatSortCode } from '@/lib/getting-paid/bank-format'
import { isMockOpenBanking } from '@/lib/open-banking'
import { Card, Notice, PageShell, PageTitle, Row } from '@/components/ui'
import { SetupStrip } from '@/components/setup-strip'
import { BankDetailsForm } from './bank-details-form'
import { CardsSection } from './cards-section'
import { ConnectionCard } from './connection-card'
import { GettingPaidExtras } from './getting-paid-extras'
import { SimulateTransfer } from './simulate-transfer'

export const metadata = { title: 'Getting paid | WorkedWith' }

const RETURN_MESSAGES: Record<string, { tone: 'green' | 'amber' | 'red'; text: string }> = {
  connected: { tone: 'green', text: 'Your bank is connected. Invoices will mark themselves paid when the money arrives.' },
  cancelled: { tone: 'amber', text: 'You did not finish connecting your bank. You can try again any time.' },
  expired: { tone: 'amber', text: 'That link has expired. Please try again.' },
  failed: { tone: 'red', text: 'We could not connect your bank. Please try again, or mark payments yourself.' },
  wrong_account: { tone: 'red', text: 'That bank account is not the one on your invoices. Connect the account clients pay into.' },
}

const ACCOUNTING_MESSAGES: Record<string, { tone: 'green' | 'amber' | 'red'; text: string }> = {
  connected: { tone: 'green', text: 'Accounting software connected. New invoices and payments will be sent automatically.' },
  cancelled: { tone: 'amber', text: 'You did not finish connecting your accounting software.' },
  expired: { tone: 'amber', text: 'That link has expired. Please try again.' },
  failed: { tone: 'red', text: 'We could not connect your accounting software. Please try again.' },
}

export default async function GettingPaidPage({ searchParams }: { searchParams: { bank?: string; accounting?: string; cards?: string; resume?: string } }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/sign-in')
  const admin = createAdminClient()
  const { data: tp } = await admin.from('trade_profiles').select('id').eq('user_id', user.id).maybeSingle()
  if (!tp) redirect('/onboarding/trade')

  const bank = await getBankAccountSummary(admin, user.id)
  const resume = searchParams.resume && /^[0-9a-f-]{36}$/.test(searchParams.resume) ? searchParams.resume : null
  const message = searchParams.bank ? RETURN_MESSAGES[searchParams.bank] : searchParams.accounting ? ACCOUNTING_MESSAGES[searchParams.accounting] : undefined

  const showBankConnection = !isMockOpenBanking() || process.env.VERCEL_ENV !== 'production'

  return (
    <PageShell>
      <SetupStrip userId={user.id} />
      <PageTitle title="Getting paid" sub="How your clients pay you." back={{ href: '/profile/settings', label: 'Edit profile' }} />
      {message && <Notice tone={message.tone}>{message.text}</Notice>}

      {resume && (
        <Notice tone={searchParams.cards === 'ready' ? 'green' : 'blue'}>
          {searchParams.cards === 'ready' ? 'Pay by bank is set up. ' : 'Your quote is saved as a draft. '}
          <a href={`/quotes/${resume}/edit`} className="font-semibold underline">Back to your quote</a>
        </Notice>
      )}

      {/* Online payments first: pay by bank is the main way clients pay */}
      <CardsSection userId={user.id} resumeQuoteId={resume} />

      <Card>
        <h2 className="text-lg font-bold text-brand-navy">Bank details</h2>
        <p className="mt-1 text-sm text-gray-600">The account your clients pay into by bank transfer. It appears only on your own quotes and invoices, the same as on any invoice you send today.</p>
        <p className="mt-2 text-xs text-gray-500">Stored encrypted. WorkedWith can&apos;t move money in or out of your account.</p>
        {bank && (
          <div className="mt-3 divide-y divide-gray-100 rounded-xl bg-gray-50 px-4">
            <Row label="Account name" value={bank.accountName} />
            <Row label="Sort code" value={formatSortCode(bank.sortCode)} />
            <Row label="Account number" value={`Ending ${bank.accountNumberLast4}`} />
          </div>
        )}
        <div className="mt-4">
          <BankDetailsForm initial={bank ? { accountName: bank.accountName, sortCode: formatSortCode(bank.sortCode), last4: bank.accountNumberLast4 } : null} />
        </div>
      </Card>

      {/* Reading incoming transfers waits for a live open banking provider (payments decision, Dec 2026) */}
      {showBankConnection && <Card>
        <h2 className="text-lg font-bold text-brand-navy">Connect your bank</h2>
        <p className="mt-1 text-sm text-gray-600">Optional, recommended. Connect the same account so WorkedWith can see incoming bank transfers.</p>
        <div className="mt-4">
          <ConnectionCard
            hasBankDetails={!!bank}
            status={bank?.connectionStatus ?? 'not_connected'}
            bankName={bank?.bankName ?? null}
            consentExpiresAt={bank?.consentExpiresAt ?? null}
          />
        </div>
        {isMockOpenBanking() && <p className="mt-4 text-xs text-gray-400">Test mode: banks are simulated.</p>}
      </Card>}

      <GettingPaidExtras userId={user.id} />
      {showBankConnection && isMockOpenBanking() && bank && <SimulateTransfer />}
    </PageShell>
  )
}
