import { createAdminClient } from '@/lib/supabase/admin'
import { LaunchButton } from './launch-button'

export const metadata = { title: 'Early access | WorkedWith Admin' }
export const dynamic = 'force-dynamic'

export default async function EarlyAccessAdminPage() {
  const admin = createAdminClient()
  const { data } = await admin
    .from('early_access')
    .select('id, name, business_name, trade, postcode, email, mobile, source, consent_to_email, created_at, launch_email_sent_at')
    .order('created_at', { ascending: false })
    .limit(1000)
  const rows = data ?? []
  const waiting = rows.filter(r => r.consent_to_email && !r.launch_email_sent_at).length

  return (
    <div className="max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Early access</h1>
        <p className="mt-1 text-sm text-gray-500">{rows.length} sign up{rows.length === 1 ? '' : 's'}. Download them from Supabase, Table Editor, early_access, Export.</p>
      </div>
      <section className="rounded-xl border border-gray-200 bg-white p-4">
        <h2 className="mb-2 font-semibold text-gray-900">Launch day</h2>
        <LaunchButton waiting={waiting} />
      </section>
      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs text-gray-500">
            <tr><th className="px-3 py-2">Signed up</th><th className="px-3 py-2">Trading name</th><th className="px-3 py-2">Name</th><th className="px-3 py-2">Trade</th><th className="px-3 py-2">Postcode</th><th className="px-3 py-2">Email</th><th className="px-3 py-2">Mobile</th><th className="px-3 py-2">Source</th><th className="px-3 py-2">Launch email</th></tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {rows.map(r => (
              <tr key={r.id as string}>
                <td className="whitespace-nowrap px-3 py-2 text-gray-500">{new Date(r.created_at as string).toLocaleDateString('en-GB')}</td>
                <td className="px-3 py-2">{r.business_name as string}</td>
                <td className="px-3 py-2">{(r.name as string | null) ?? ''}</td>
                <td className="px-3 py-2">{(r.trade as string | null) ?? ''}</td>
                <td className="px-3 py-2">{(r.postcode as string | null) ?? ''}</td>
                <td className="px-3 py-2">{r.email as string}</td>
                <td className="px-3 py-2">{(r.mobile as string | null) ?? ''}</td>
                <td className="px-3 py-2">{(r.source as string | null) ?? ''}</td>
                <td className="whitespace-nowrap px-3 py-2 text-gray-500">{r.launch_email_sent_at ? new Date(r.launch_email_sent_at as string).toLocaleDateString('en-GB') : r.consent_to_email ? 'Waiting' : 'No consent'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
