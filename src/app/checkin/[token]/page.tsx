import { createAdminClient } from '@/lib/supabase/admin'
import { hashCheckinToken } from '@/lib/moderation/cases'
import { Card } from '@/components/ui'
import { CheckinForm } from './checkin-form'

export const metadata = { title: 'Tell us what happened | WorkedWith', robots: { index: false } }

/** The reply page linked from a check in email. No sign in: the link itself is the key. */
export default async function CheckinPage({ params }: { params: { token: string } }) {
  const admin = createAdminClient()
  const { data: c } = await admin.from('moderation_checkins').select('replied_at').eq('token_hash', hashCheckinToken(params.token)).maybeSingle()
  return (
    <main className="mx-auto max-w-lg px-4 py-10">
      <p className="text-xl font-bold"><span className="text-brand-navy">Worked</span><span className="text-brand-amber">With</span></p>
      <Card className="mt-6">
        {!c ? (
          <p className="text-sm text-gray-700">This link isn&apos;t valid any more. You can reply to our email instead.</p>
        ) : c.replied_at ? (
          <>
            <h1 className="text-lg font-bold text-brand-navy">Thanks, we&apos;ve got your reply</h1>
            <p className="mt-2 text-sm text-gray-700">Someone from the WorkedWith team will read it. If you want to add anything, reply to our email.</p>
          </>
        ) : (
          <>
            <h1 className="text-lg font-bold text-brand-navy">Tell us what happened</h1>
            <p className="mt-2 text-sm text-gray-700">Only the WorkedWith team sees this. It isn&apos;t shown to the other person and doesn&apos;t change any review.</p>
            <CheckinForm token={params.token} />
          </>
        )}
      </Card>
    </main>
  )
}
