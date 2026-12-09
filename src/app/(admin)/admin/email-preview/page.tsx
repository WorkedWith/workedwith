import { renderEmail } from '@/lib/email/layout'
import { EMAIL_SAMPLES, SMS_SAMPLES } from '@/lib/email/samples'
import { SendButton } from './send-button'
import { SendOutreachButton } from './send-outreach-button'
import { renderOutreach, outreachFrom, notesFrom } from '@/lib/email/outreach'
import { tradeNoteSamples } from '@/lib/email/trade-samples'
import { outreachSamples } from '@/lib/seeded/outreach-samples'
import { companyDetails } from '@/lib/company'

export const metadata = { title: 'Email preview — WorkedWith Admin' }

export default function EmailPreviewPage() {
  // Old flow emails last: they can't be reached and are kept only until they're deleted
  const groups = Array.from(new Set(EMAIL_SAMPLES.map(s => s.group))).sort((a, b) => Number(a.startsWith('Old flow')) - Number(b.startsWith('Old flow')))
  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold text-gray-900">Emails and texts</h1>
      <p className="mt-1 mb-6 text-sm text-gray-500">
        Every message WorkedWith sends, with sample details. Use “Send to my inbox” to see one in a real mail app.
        Note the ID next to each (for example E9) when you give feedback.
      </p>

      <section className="mb-10">
        <h2 className="mb-1 text-lg font-semibold text-gray-900">Seeded outreach</h2>
        <p className="mb-3 text-xs text-gray-500">
          Branded emails from {outreachFrom().from}, replies to {outreachFrom().replyTo}, no tracking, scheduled for 07:00 on weekdays.
          {!companyDetails() && <strong className="text-red-700"> Company details are not set in Vercel, so outreach will not send (shown here as placeholders).</strong>}
        </p>
        <div className="space-y-6">
          {outreachSamples().map(s => {
            const r = renderOutreach(s.email)
            return (
              <div key={s.id} className="rounded-xl border border-gray-200 bg-white p-4">
                <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-gray-900">{s.id}. {s.label}</p>
                    <p className="mt-1 text-xs text-gray-700">Subject: <strong>{r.subject}</strong></p>
                    <p className="text-xs text-gray-500">Preview: {s.email.preheader}</p>
                  </div>
                  <SendOutreachButton id={s.id} />
                </div>
                <iframe title={s.id} srcDoc={r.html} className="h-[520px] w-full rounded-lg border border-gray-100" />
              </div>
            )
          })}
        </div>
      </section>

      <section className="mb-10">
        <h2 className="mb-1 text-lg font-semibold text-gray-900">Notes from Adam to trades</h2>
        <p className="mb-3 text-xs text-gray-500">
          Branded emails from {notesFrom().from}, replies to {notesFrom().replyTo}. Scheduled ones go at 07:00 on weekdays. Skipped when a trade switches tips off, except Welcome.
          The branded trade account emails are further down.
        </p>
        <div className="space-y-6">
          {tradeNoteSamples().map(s => {
            const r = renderOutreach(s.email)
            return (
              <div key={s.id} className="rounded-xl border border-gray-200 bg-white p-4">
                <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-gray-900">{s.id}. {s.label}</p>
                    <p className="text-xs text-gray-500">When: {s.when}</p>
                    <p className="mt-1 text-xs text-gray-700">Subject: <strong>{r.subject}</strong></p>
                    <p className="text-xs text-gray-500">Preview: {s.email.preheader}</p>
                  </div>
                  <SendOutreachButton id={s.id} kind="note" />
                </div>
                <iframe title={s.id} srcDoc={r.html} className="h-[520px] w-full rounded-lg border border-gray-100" />
              </div>
            )
          })}
        </div>
      </section>

      {groups.map(group => (
        <section key={group} className="mb-10">
          <h2 className="mb-3 text-lg font-semibold text-gray-900">{group}</h2>
          <div className="space-y-6">
            {EMAIL_SAMPLES.filter(s => s.group === group).map(s => {
              const r = renderEmail(s.content)
              return (
                <div key={s.id} className="rounded-xl border border-gray-200 bg-white p-4">
                  <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-gray-900">{s.id}. {s.label}</p>
                      <p className="text-xs text-gray-500">To: {s.to}</p>
                      <p className="mt-1 text-xs text-gray-700">Subject: <strong>{r.subject}</strong></p>
                    </div>
                    <SendButton id={s.id} />
                  </div>
                  <iframe title={s.id} srcDoc={r.html} className="h-[520px] w-full rounded-lg border border-gray-100" />
                </div>
              )
            })}
          </div>
        </section>
      ))}

      <section className="mb-10">
        <h2 className="mb-3 text-lg font-semibold text-gray-900">Texts</h2>
        <div className="space-y-3">
          {SMS_SAMPLES.map(s => (
            <div key={s.id} className="rounded-xl border border-gray-200 bg-white p-4">
              <p className="text-sm font-semibold text-gray-900">{s.id}. {s.label}</p>
              <p className="text-xs text-gray-500">To: {s.to} · {s.text.length} characters</p>
              <p className="mt-2 rounded-lg bg-gray-50 p-3 text-sm text-gray-800">{s.text}</p>
            </div>
          ))}
          <div className="rounded-xl border border-gray-200 bg-white p-4">
            <p className="text-sm font-semibold text-gray-900">S6, S7. Verification codes</p>
            <p className="mt-2 rounded-lg bg-gray-50 p-3 text-sm text-gray-800">
              Your WorkedWith verification code is 123456 (set the friendly name to “WorkedWith” in the Twilio Verify service).
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
