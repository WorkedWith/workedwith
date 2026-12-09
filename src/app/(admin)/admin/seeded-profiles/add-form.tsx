'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { TradePicker } from '@/components/trade-picker'
import { createSeededProfile } from '@/actions/admin/create-seeded-profile'

const UK_DISTRICT_RE = /^[A-Z]{1,2}\d[A-Z0-9]?$/i

export function AddSeededProfileForm() {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const [businessName, setBusinessName] = useState('')
  const [tradeCategories, setTradeCategories] = useState<string[]>([])
  const [areasRaw, setAreasRaw] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [sourceNote, setSourceNote] = useState('')
  const [bio, setBio] = useState('')
  const [chNumber, setChNumber] = useState('')

  function parseAreas(raw: string): string[] {
    return raw
      .split(/[\s,]+/)
      .map(s => s.trim().toUpperCase())
      .filter(s => UK_DISTRICT_RE.test(s))
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    const areas = parseAreas(areasRaw)
    if (areas.length === 0) {
      setError('Enter at least one valid UK outward code, e.g. SW1, M1.')
      return
    }
    if (email.trim() && chNumber.trim() && !sourceNote.trim()) {
      setError('Add where you found their details. The email tells them, so it can\'t go without it.')
      return
    }

    startTransition(async () => {
      const result = await createSeededProfile({
        business_name: businessName,
        trade_categories: tradeCategories,
        operating_areas: areas,
        contact_phone: phone.trim() || null,
        contact_email: email.trim() || null,
        source_note: sourceNote.trim() || null,
        bio: bio.trim() || null,
        companies_house_number: chNumber.trim() || null,
      })

      if (result.success) {
        const note =
          result.outreach === 'sent' ? 'First message sent.'
          : result.outreach === 'queued' ? 'Message could not be sent now. It will be retried tonight.'
          : result.outreach === 'switched_off' ? 'Outreach is switched off, so nothing was sent. Day 0 goes out the first night it is on.'
          : result.outreach === 'company_details_missing' ? 'Not emailed: company details missing (COMPANY_LEGAL_NAME, COMPANY_NUMBER, COMPANY_REGISTERED_OFFICE in Vercel).'
          : result.outreach === 'no_source' ? 'Not emailed: add where you found their details, as the email has to say.'
          : 'Not emailed: outreach needs an email and an active limited company number (PECR).'
        setSuccess(`Created: /t/${result.profile.slug}. ${note}`)
        setBusinessName('')
        setTradeCategories([])
        setAreasRaw('')
        setPhone('')
        setEmail('')
        setSourceNote('')
        setBio('')
        router.refresh()
      } else {
        setError(result.error)
      }
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Business name <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            required
            value={businessName}
            onChange={e => setBusinessName(e.target.value)}
            placeholder="Smith Plumbing Ltd"
            className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-brand-amber focus:outline-none focus:ring-1 focus:ring-brand-amber"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Trade category <span className="text-red-500">*</span>
          </label>
          <TradePicker
            value=""
            onChange={v => setTradeCategories(prev => (prev.includes(v) || prev.length >= 8 ? prev : [...prev, v]))}
            placeholder={tradeCategories.length === 0 ? 'Select trade' : 'Add another trade'}
          />
          {tradeCategories.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {tradeCategories.map(t => (
                <span key={t} className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-sm font-medium text-amber-800">
                  {t}
                  <button
                    type="button"
                    onClick={() => setTradeCategories(prev => prev.filter(x => x !== t))}
                    aria-label={`Remove ${t}`}
                    className="text-amber-700 hover:text-amber-900"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
          <p className="mt-1 text-xs text-gray-400">Add every trade they do. A specialism also adds its main trade.</p>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">
          Operating areas <span className="text-red-500">*</span>
          <span className="ml-1 font-normal text-gray-400">(outward codes, space or comma separated)</span>
        </label>
        <input
          type="text"
          required
          value={areasRaw}
          onChange={e => setAreasRaw(e.target.value)}
          placeholder="SW1 SW2 SW3"
          className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm font-mono focus:border-brand-amber focus:outline-none focus:ring-1 focus:ring-brand-amber"
        />
        {areasRaw.trim() && (
          <p className="mt-1 text-xs text-gray-400">
            Parsed: {parseAreas(areasRaw).join(', ') || 'no valid codes yet'}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Phone <span className="font-normal text-gray-400">(optional, for outreach)</span>
          </label>
          <input
            type="tel"
            value={phone}
            onChange={e => setPhone(e.target.value)}
            placeholder="+44 7700 900000"
            className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-brand-amber focus:outline-none focus:ring-1 focus:ring-brand-amber"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Email <span className="font-normal text-gray-400">(optional, for outreach)</span>
          </label>
          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="hello@example.co.uk"
            className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-brand-amber focus:outline-none focus:ring-1 focus:ring-brand-amber"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">
          Companies House number <span className="font-normal text-gray-400">(needed for outreach: only active limited companies are emailed)</span>
        </label>
        <input
          type="text"
          value={chNumber}
          onChange={e => setChNumber(e.target.value)}
          placeholder="01234567"
          className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-brand-amber focus:outline-none focus:ring-1 focus:ring-brand-amber"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">
          Bio <span className="font-normal text-gray-400">(optional, shown on their page. Paste it from their own Facebook, Instagram or website)</span>
        </label>
        <textarea
          value={bio}
          onChange={e => setBio(e.target.value.slice(0, 300))}
          rows={4}
          placeholder="What they say about themselves"
          className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-brand-amber focus:outline-none focus:ring-1 focus:ring-brand-amber"
        />
        <p className="mt-1 text-xs text-gray-400">{bio.length}/300</p>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">
          Where you found their details <span className="font-normal text-gray-400">(needed to email them. Shown in the email as &ldquo;We found your email address on &hellip;&rdquo;, so write it as a phrase)</span>
        </label>
        <input
          type="text"
          value={sourceNote}
          onChange={e => setSourceNote(e.target.value)}
          placeholder="your public Facebook page"
          className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-brand-amber focus:outline-none focus:ring-1 focus:ring-brand-amber"
        />
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}
      {success && (
        <p className="rounded-lg bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-700">
          {success}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="rounded-lg bg-brand-navy px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-navy/90 disabled:opacity-50 transition-colors"
      >
        {isPending ? 'Adding…' : 'Add listing'}
      </button>
    </form>
  )
}
