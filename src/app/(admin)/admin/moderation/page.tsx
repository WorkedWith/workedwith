import { createAdminClient } from '@/lib/supabase/admin'
import { KIND_LABEL, type CaseKind } from '@/lib/moderation/cases'

export const metadata = { title: 'Moderation — WorkedWith Admin' }

const ago = (iso: string) => {
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000)
  return d === 0 ? 'today' : d === 1 ? 'yesterday' : `${d} days ago`
}

/** Every case that needs a person to look at it: poor reviews, red flags, disputes, patterns, payments and reports. */
export default async function ModerationPage({ searchParams }: { searchParams: { show?: string } }) {
  const admin = createAdminClient()
  const showClosed = searchParams.show === 'closed'
  const { data: rows } = await admin.from('moderation_cases').select('*').eq('status', showClosed ? 'closed' : 'open')
    .order('severity', { ascending: false }).order('opened_at', { ascending: false }).limit(200)
  const cases = rows ?? []
  const ids = Array.from(new Set(cases.flatMap(c => [c.subject_user_id, c.other_user_id]).filter((x): x is string => !!x)))
  const { data: us } = ids.length ? await admin.from('users').select('id, full_name, suspended_at, banned_at').in('id', ids) : { data: [] }
  const user = new Map((us ?? []).map(u => [u.id as string, u]))
  const { data: replies } = cases.length ? await admin.from('moderation_checkins').select('case_id, replied_at').in('case_id', cases.map(c => c.id)) : { data: [] }
  const replied = new Set((replies ?? []).filter(r => r.replied_at).map(r => r.case_id as string))

  return (
    <div className="max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-gray-900">Moderation</h1>
        <div className="flex gap-2 text-sm">
          <a href="/admin/moderation" className={`rounded-full px-3 py-1.5 ${!showClosed ? 'bg-brand-navy text-white' : 'border border-gray-300 text-gray-700'}`}>Open</a>
          <a href="/admin/moderation?show=closed" className={`rounded-full px-3 py-1.5 ${showClosed ? 'bg-brand-navy text-white' : 'border border-gray-300 text-gray-700'}`}>Closed</a>
        </div>
      </div>
      <p className="mt-1 text-sm text-gray-600">Urgent cases are emailed to hello@ as they happen; the rest come in a daily summary.</p>
      {cases.length === 0 ? (
        <p className="mt-6 rounded-xl bg-white p-6 text-sm text-gray-600 shadow-sm">{showClosed ? 'No closed cases yet.' : 'Nothing to look at. Nice.'}</p>
      ) : (
        <ul className="mt-4 space-y-2">
          {cases.map(c => {
            const who = c.subject_user_id ? user.get(c.subject_user_id) : null
            return (
              <li key={c.id}>
                <a href={`/admin/moderation/${c.id}`} className="block rounded-xl bg-white p-4 shadow-sm hover:bg-gray-50">
                  <div className="flex flex-wrap items-center gap-2">
                    {c.severity === 'urgent' && <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-800">Urgent</span>}
                    <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-700">{KIND_LABEL[c.kind as CaseKind]}</span>
                    {replied.has(c.id) && <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-800">Reply in</span>}
                    {who?.banned_at ? <span className="rounded-full bg-black px-2 py-0.5 text-xs font-semibold text-white">Banned</span> : who?.suspended_at ? <span className="rounded-full bg-red-700 px-2 py-0.5 text-xs font-semibold text-white">Suspended</span> : null}
                    <span className="ml-auto text-xs text-gray-500">{ago(c.opened_at)}</span>
                  </div>
                  <p className="mt-2 text-sm text-gray-900">{c.summary}</p>
                  {who && <p className="mt-1 text-xs text-gray-500">About {(who.full_name as string | null) ?? 'someone'}</p>}
                </a>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
