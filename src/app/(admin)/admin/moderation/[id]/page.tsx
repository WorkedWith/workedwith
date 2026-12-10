import { notFound } from 'next/navigation'
import { createAdminClient } from '@/lib/supabase/admin'
import { KIND_LABEL, type CaseKind } from '@/lib/moderation/cases'
import { reviewScores } from '@/components/reviews/score-rows'
import { ScoreRows } from '@/components/reviews/score-rows'
import { CaseActions, CaseNoteForm, CheckinButton } from './case-actions'

export const metadata = { title: 'Case — WorkedWith Admin' }

const when = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' })

export default async function CasePage({ params }: { params: { id: string } }) {
  const admin = createAdminClient()
  const { data: c } = await admin.from('moderation_cases').select('*').eq('id', params.id).maybeSingle()
  if (!c) notFound()
  const peopleIds = Array.from(new Set([c.subject_user_id, c.other_user_id, c.reporter_id].filter((x): x is string => !!x)))
  const { data: us } = peopleIds.length ? await admin.from('users').select('id, full_name, email, phone, suspended_at, suspended_reason, banned_at, created_at').in('id', peopleIds) : { data: [] }
  const { data: tps } = peopleIds.length ? await admin.from('trade_profiles').select('user_id, company_name, public_slug').in('user_id', peopleIds) : { data: [] }
  const trade = new Map((tps ?? []).map(t => [t.user_id as string, t]))
  const { data: job } = c.job_id ? await admin.from('jobs').select('id, title, status, total_pence, trade_user_id, client_user_id').eq('id', c.job_id).maybeSingle() : { data: null }
  const { data: reviews } = c.job_id ? await admin.from('reviews').select('*').eq('job_id', c.job_id) : c.review_id ? await admin.from('reviews').select('*').eq('id', c.review_id) : { data: [] }
  const { data: stages } = c.job_id ? await admin.from('payment_stages').select('name, amount_pence, amount_paid_pence, status').eq('job_id', c.job_id).order('position') : { data: [] }
  const { data: events } = c.job_id ? await admin.from('job_events').select('created_at, summary').eq('job_id', c.job_id).order('created_at', { ascending: false }).limit(15) : { data: [] }
  const { data: checkins } = await admin.from('moderation_checkins').select('*').eq('case_id', c.id).order('sent_at')
  const { data: notes } = await admin.from('moderation_notes').select('*').eq('case_id', c.id).order('created_at')
  const { data: history } = peopleIds.length ? await admin.from('moderation_actions').select('*').in('user_id', peopleIds).order('created_at', { ascending: false }) : { data: [] }
  const { data: otherCases } = c.subject_user_id ? await admin.from('moderation_cases').select('id, kind, summary, opened_at, status').eq('subject_user_id', c.subject_user_id).neq('id', c.id).order('opened_at', { ascending: false }).limit(10) : { data: [] }
  const name = (id: string | null) => (id ? ((us ?? []).find(u => u.id === id)?.full_name as string | null) ?? 'Someone' : 'Someone')
  const pounds = (p: number) => `£${(p / 100).toLocaleString('en-GB', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`

  return (
    <div className="max-w-4xl space-y-5">
      <a href="/admin/moderation" className="text-sm text-gray-500">‹ Moderation</a>
      <div>
        <div className="flex flex-wrap items-center gap-2">
          {c.severity === 'urgent' && <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-800">Urgent</span>}
          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-700">{KIND_LABEL[c.kind as CaseKind]}</span>
          <span className="text-xs text-gray-500">Opened {when(c.opened_at)}{c.status === 'closed' ? ` · Closed (${(c.outcome ?? 'no_action').replace('_', ' ')})` : ''}</span>
        </div>
        <h1 className="mt-2 text-xl font-bold text-gray-900">{c.summary}</h1>
        {c.report_text && <blockquote className="mt-3 rounded-xl border-l-4 border-brand-amber bg-amber-50 p-3 text-sm text-gray-800">{c.report_text}</blockquote>}
      </div>

      <section className="grid gap-3 sm:grid-cols-2">
        {(us ?? []).map(u => {
          const tp = trade.get(u.id as string)
          return (
            <div key={u.id as string} className="rounded-xl bg-white p-4 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">{u.id === c.subject_user_id ? 'About' : u.id === c.reporter_id ? 'Reported by' : 'Other side'}</p>
              <p className="mt-1 font-semibold text-gray-900">{(u.full_name as string | null) ?? 'No name'}{tp?.company_name ? ` · ${tp.company_name}` : ''}</p>
              <p className="text-sm text-gray-600">{u.email as string}{u.phone ? ` · ${u.phone}` : ''}</p>
              <p className="text-xs text-gray-500">{tp ? 'Trade' : 'Client'} since {when(u.created_at as string)}</p>
              {u.banned_at ? <p className="mt-2 text-sm font-semibold text-black">Banned</p> : u.suspended_at ? <p className="mt-2 text-sm font-semibold text-red-700">Suspended: {u.suspended_reason as string}</p> : null}
              <div className="mt-3 flex flex-wrap gap-2">
                {tp?.public_slug && <a href={`/t/${tp.public_slug}`} className="text-sm text-brand-navy underline">Profile</a>}
                <CheckinButton caseId={c.id} userId={u.id as string} />
              </div>
              <CaseActions caseId={c.id} userId={u.id as string} name={(u.full_name as string | null) ?? 'them'} suspended={!!u.suspended_at} banned={!!u.banned_at} />
            </div>
          )
        })}
      </section>

      {(checkins ?? []).length > 0 && (
        <section className="rounded-xl bg-white p-4 shadow-sm">
          <h2 className="font-semibold text-gray-900">Check ins</h2>
          <ul className="mt-2 space-y-3">
            {(checkins ?? []).map(k => (
              <li key={k.id} className="text-sm">
                <p className="text-gray-600">{name(k.user_id)} · sent {when(k.sent_at)} · {k.replied_at ? `replied ${when(k.replied_at)}` : 'no reply yet'}</p>
                {k.reply && <blockquote className="mt-1 rounded-lg bg-gray-50 p-3 text-gray-800">{k.reply}</blockquote>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {job && (
        <section className="rounded-xl bg-white p-4 shadow-sm">
          <h2 className="font-semibold text-gray-900">Job: {(job.title as string | null) ?? 'Untitled'}</h2>
          <p className="text-sm text-gray-600">{String(job.status).replace('_', ' ')} · {pounds((job.total_pence as number | null) ?? 0)} · trade {name(job.trade_user_id as string | null)}, client {name(job.client_user_id as string | null)}</p>
          <ul className="mt-2 text-sm text-gray-700">
            {(stages ?? []).map((s, i) => <li key={i}>{s.name as string}: {pounds(s.amount_pence as number)} ({String(s.status).replace(/_/g, ' ')}, {pounds(s.amount_paid_pence as number)} paid)</li>)}
          </ul>
        </section>
      )}

      {(reviews ?? []).length > 0 && (
        <section className="rounded-xl bg-white p-4 shadow-sm">
          <h2 className="font-semibold text-gray-900">Reviews</h2>
          {(reviews ?? []).map(r => (
            <div key={r.id as string} className="mt-3 border-t border-gray-100 pt-3 text-sm">
              <p className="font-medium text-gray-900">{name(r.reviewer_id as string)} about {name(r.reviewee_id as string)}: {Number(r.overall_rating ?? 0).toFixed(1)} {r.is_visible ? '' : '(not live yet)'}</p>
              {r.red_flag && <p className="text-red-700">Red flag: {String(r.red_flag_reason ?? 'other').replace(/_/g, ' ')}</p>}
              {r.written_review && <p className="mt-1 text-gray-700">{r.written_review as string}</p>}
              <ScoreRows className="mt-2" scores={reviewScores(r as Record<string, unknown>, r.reviewee_type === 'client' ? 'client' : 'trade')} />
            </div>
          ))}
        </section>
      )}

      {(events ?? []).length > 0 && (
        <section className="rounded-xl bg-white p-4 shadow-sm">
          <h2 className="font-semibold text-gray-900">Job timeline</h2>
          <ul className="mt-2 space-y-1 text-sm text-gray-700">{(events ?? []).map((e, i) => <li key={i}><span className="text-gray-500">{when(e.created_at as string)}</span> {e.summary as string}</li>)}</ul>
        </section>
      )}

      {((otherCases ?? []).length > 0 || (history ?? []).length > 0) && (
        <section className="rounded-xl bg-white p-4 shadow-sm">
          <h2 className="font-semibold text-gray-900">History</h2>
          <ul className="mt-2 space-y-1 text-sm text-gray-700">
            {(history ?? []).map(h => <li key={h.id}>{when(h.created_at)}: {h.action} for {name(h.user_id)}: {h.reason}</li>)}
            {(otherCases ?? []).map(o => <li key={o.id}><a className="underline" href={`/admin/moderation/${o.id}`}>{KIND_LABEL[o.kind as CaseKind]}</a> {when(o.opened_at)} ({o.status}): {o.summary}</li>)}
          </ul>
        </section>
      )}

      <section className="rounded-xl bg-white p-4 shadow-sm">
        <h2 className="font-semibold text-gray-900">Notes</h2>
        <ul className="mt-2 space-y-2 text-sm">{(notes ?? []).map(n => <li key={n.id} className="rounded-lg bg-gray-50 p-2"><span className="text-xs text-gray-500">{when(n.created_at)}</span><br />{n.body}</li>)}</ul>
        <CaseNoteForm caseId={c.id} status={c.status} />
      </section>
    </div>
  )
}
