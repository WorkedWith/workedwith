'use client'

import { APP_HOST } from '@/lib/app-url'
import { useState, useEffect, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { TRADE_TYPES } from '@/lib/trade-types'
import { createTradeProfile, type CreateTradeProfileInput } from '@/actions/create-trade-profile'
import { addTradeRole } from '@/actions/add-role'
import { checkUsername } from '@/actions/check-username'
import { OperatingAreasPicker } from '@/components/operating-areas-picker'
import type { DistrictEntry } from '@/actions/resolve-district'

type StepKey = 'trades' | 'name' | 'areas' | 'bio' | 'username'
const STEPS: StepKey[] = ['trades', 'name', 'areas', 'bio', 'username']
type UsernameStatus = 'idle' | 'checking' | 'available' | 'taken' | 'invalid'
type FieldErrors = Partial<Record<keyof CreateTradeProfileInput, string>>

type SeededData = { businessName: string; tradeCategory: string; slug: string; operatingAreas: string[] }

const MAX_TRADES = 5

function slugify(name: string): string {
  return name.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30).replace(/-+$/, '')
}

export function TradeOnboardingForm({
  redirectTo,
  upgrading,
  seededToken,
  seededData,
}: {
  redirectTo?: string
  upgrading?: boolean
  seededToken?: string
  seededData?: SeededData
}) {
  const router = useRouter()
  const [stepIndex, setStepIndex] = useState(0)
  const step = STEPS[stepIndex]
  const [isPending, startTransition] = useTransition()

  const [trades, setTrades] = useState<string[]>(seededData?.tradeCategory ? [seededData.tradeCategory] : [])
  const [otherTrade, setOtherTrade] = useState('')
  const [tradeFilter, setTradeFilter] = useState('')
  const [companyName, setCompanyName] = useState(seededData?.businessName ?? '')
  const [bio, setBio] = useState('')
  const [operatingAreas, setOperatingAreas] = useState<DistrictEntry[]>(
    seededData?.operatingAreas.map(code => ({ code, adminDistrict: null })) ?? []
  )
  const [username, setUsername] = useState(seededData?.slug ?? '')

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [globalError, setGlobalError] = useState<string | null>(null)
  const [usernameStatus, setUsernameStatus] = useState<UsernameStatus>('idle')

  // Debounced username check
  useEffect(() => {
    const trimmed = username.trim().toLowerCase()
    if (!trimmed) { setUsernameStatus('idle'); return }
    if (!/^[a-z0-9-]{3,30}$/.test(trimmed)) { setUsernameStatus('invalid'); return }

    setUsernameStatus('checking')
    const timer = setTimeout(async () => {
      try {
        const result = await checkUsername(trimmed)
        setUsernameStatus(result.available ? 'available' : 'taken')
      } catch {
        setUsernameStatus('idle')
      }
    }, 400)

    return () => clearTimeout(timer)
  }, [username])

  function toggleTrade(t: string) {
    setFieldErrors(prev => ({ ...prev, trade_types: undefined, other_trade: undefined }))
    setTrades(prev => prev.includes(t) ? prev.filter(x => x !== t) : prev.length >= MAX_TRADES ? prev : [...prev, t])
  }

  function validate(k: StepKey): FieldErrors {
    const e: FieldErrors = {}
    if (k === 'trades') {
      if (trades.length === 0) e.trade_types = 'Pick at least one trade.'
      else if (trades.includes('Other') && !otherTrade.trim()) e.other_trade = 'Tell us what your trade is.'
    }
    if (k === 'name' && !companyName.trim()) e.company_name = 'Add your business or trading name.'
    if (k === 'areas' && operatingAreas.length === 0) e.operating_areas = 'Add at least one postcode district so clients can find you.'
    if (k === 'bio' && bio.length > 300) e.bio = 'Keep it to 300 characters or fewer.'
    return e
  }

  function next(e?: React.FormEvent) {
    e?.preventDefault()
    const errors = validate(step)
    setFieldErrors(errors)
    if (Object.keys(errors).length) return
    const to = stepIndex + 1
    if (STEPS[to] === 'username' && !username && companyName.trim()) setUsername(slugify(companyName))
    setGlobalError(null)
    setStepIndex(to)
  }

  function back() {
    setGlobalError(null)
    setFieldErrors({})
    setStepIndex(i => Math.max(0, i - 1))
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (usernameStatus !== 'available') return
    setGlobalError(null)
    startTransition(async () => {
      const payload: CreateTradeProfileInput = {
        trade_types: trades,
        other_trade: trades.includes('Other') ? otherTrade.trim() : undefined,
        company_name: companyName,
        bio,
        username: username.trim().toLowerCase(),
        operating_areas: operatingAreas.map(e => e.code),
        seeded_token: seededToken,
      }
      const result = upgrading
        ? await addTradeRole(payload)
        : await createTradeProfile(payload)
      if (result.success) {
        router.push(redirectTo ?? (upgrading ? '/dashboard' : '/welcome'))
      } else if (result.field) {
        setFieldErrors({ [result.field]: result.error })
        const map: Partial<Record<keyof CreateTradeProfileInput, StepKey>> = {
          trade_types: 'trades', other_trade: 'trades', company_name: 'name', operating_areas: 'areas', bio: 'bio', username: 'username',
        }
        const target = map[result.field]
        if (target) setStepIndex(STEPS.indexOf(target))
      } else {
        setGlobalError(result.error)
      }
    })
  }

  const percent = Math.round(((stepIndex + 1) / STEPS.length) * 100)
  const filtered = TRADE_TYPES.filter(t => t !== 'Other' && t.toLowerCase().includes(tradeFilter.trim().toLowerCase()))
  const nextButton = (label = 'Continue', disabled = false) => (
    <button type="submit" disabled={disabled} className="mt-6 min-h-[52px] w-full rounded-xl bg-brand-amber px-4 text-base font-semibold text-brand-navy transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40">
      {label}
    </button>
  )

  return (
    <div className="rounded-2xl bg-white p-6 shadow-xl sm:p-8">
      {/* Progress */}
      <div className="mb-6">
        <div className="flex items-center justify-between text-xs font-semibold text-gray-500">
          {stepIndex > 0
            ? <button type="button" onClick={back} disabled={isPending} className="-ml-1 min-h-[36px] px-1 text-brand-navy">← Back</button>
            : <span />}
          <span>Step {stepIndex + 1} of {STEPS.length}</span>
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-gray-100" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label="Profile progress">
          <div className="h-full rounded-full bg-brand-amber transition-all duration-300" style={{ width: `${percent}%` }} />
        </div>
      </div>

      {step === 'trades' && (
        <form onSubmit={next} noValidate>
          <h2 className="text-xl font-bold text-brand-navy">What trades do you do?</h2>
          <p className="mt-1 text-sm text-gray-500">Pick up to {MAX_TRADES}. Clients find you under each one.</p>
          <input
            type="search"
            value={tradeFilter}
            onChange={e => setTradeFilter(e.target.value)}
            placeholder="Search trades"
            aria-label="Search trades"
            className="mt-4 min-h-[48px] w-full rounded-xl border border-gray-300 px-4 text-base focus:border-transparent focus:outline-none focus:ring-2 focus:ring-brand-amber"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            {filtered.map(t => {
              const on = trades.includes(t)
              return (
                <button key={t} type="button" onClick={() => toggleTrade(t)} aria-pressed={on}
                  disabled={!on && trades.length >= MAX_TRADES}
                  className={`min-h-[44px] rounded-full border px-4 text-sm font-medium transition-colors disabled:opacity-40 ${on ? 'border-brand-navy bg-brand-navy text-white' : 'border-gray-300 text-gray-800 hover:border-brand-navy'}`}>
                  {on ? '✓ ' : ''}{t}
                </button>
              )
            })}
            <button type="button" onClick={() => toggleTrade('Other')} aria-pressed={trades.includes('Other')}
              disabled={!trades.includes('Other') && trades.length >= MAX_TRADES}
              className={`min-h-[44px] rounded-full border border-dashed px-4 text-sm font-medium disabled:opacity-40 ${trades.includes('Other') ? 'border-brand-navy bg-brand-navy text-white' : 'border-gray-400 text-gray-800'}`}>
              {trades.includes('Other') ? '✓ ' : ''}Something else
            </button>
          </div>
          {trades.includes('Other') && (
            <div className="mt-4">
              <label htmlFor="other-trade" className="mb-1.5 block text-sm font-medium text-gray-700">What&apos;s your trade?</label>
              <input id="other-trade" value={otherTrade} maxLength={40} onChange={e => { setOtherTrade(e.target.value); setFieldErrors(p => ({ ...p, other_trade: undefined })) }}
                placeholder="For example, chimney sweep" className={inputClass(!!fieldErrors.other_trade)} />
              {fieldErrors.other_trade && <p className="mt-1 text-xs text-red-600">{fieldErrors.other_trade}</p>}
            </div>
          )}
          {fieldErrors.trade_types && <p className="mt-3 text-sm text-red-600">{fieldErrors.trade_types}</p>}
          {trades.length > 0 && <p className="mt-4 text-sm text-gray-600">Picked: {trades.map(t => (t === 'Other' ? (otherTrade.trim() || 'Something else') : t)).join(', ')}</p>}
          {nextButton()}
        </form>
      )}

      {step === 'name' && (
        <form onSubmit={next} noValidate>
          <h2 className="text-xl font-bold text-brand-navy">What&apos;s your business called?</h2>
          <p className="mt-1 text-sm text-gray-500">This is the heading on your profile, quotes and invoices. Your own name is fine if you trade under it.</p>
          <input autoFocus type="text" value={companyName} maxLength={80}
            onChange={e => { setCompanyName(e.target.value); setFieldErrors(p => ({ ...p, company_name: undefined })) }}
            placeholder="For example, Jasmine's Tiling" aria-label="Business or trading name" className={`mt-4 ${inputClass(!!fieldErrors.company_name)}`} />
          {fieldErrors.company_name && <p className="mt-1 text-xs text-red-600">{fieldErrors.company_name}</p>}
          {nextButton()}
        </form>
      )}

      {step === 'areas' && (
        <form onSubmit={next} noValidate>
          <h2 className="text-xl font-bold text-brand-navy">Where do you work?</h2>
          <p className="mb-4 mt-1 text-sm text-gray-500">Add the postcode districts you cover, up to 20. Clients searching there will find you. You can change these later.</p>
          <OperatingAreasPicker value={operatingAreas} onChange={e => { setOperatingAreas(e); setFieldErrors({}) }} />
          {fieldErrors.operating_areas && <p className="mt-2 text-sm text-red-600">{fieldErrors.operating_areas}</p>}
          {nextButton()}
        </form>
      )}

      {step === 'bio' && (
        <form onSubmit={next} noValidate>
          <h2 className="text-xl font-bold text-brand-navy">Tell clients about you</h2>
          <p className="mt-1 text-sm text-gray-500">Optional. A couple of lines on your experience and the work you like doing.</p>
          <textarea value={bio} rows={4} autoFocus
            onChange={e => { setBio(e.target.value); setFieldErrors(p => ({ ...p, bio: undefined })) }}
            placeholder="For example, 15 years as a plumber in Altrincham. Boilers, bathrooms and everything in between."
            aria-label="About you" className={`mt-4 resize-none ${inputClass(!!fieldErrors.bio)}`} />
          <p className={`mt-1 text-right text-xs ${bio.length > 300 ? 'text-red-500' : 'text-gray-400'}`}>{bio.length} / 300</p>
          {fieldErrors.bio && <p className="mt-1 text-xs text-red-600">{fieldErrors.bio}</p>}
          {nextButton(bio.trim() ? 'Continue' : 'Skip for now')}
        </form>
      )}

      {step === 'username' && (
        <form onSubmit={handleSubmit} noValidate>
          <h2 className="text-xl font-bold text-brand-navy">Your profile link</h2>
          <p className="mt-1 text-sm text-gray-500">Share it on your van, cards and social media. You can&apos;t change it later.</p>
          <div className="relative mt-4">
            <input type="text" value={username}
              onChange={e => { setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '')); setFieldErrors(p => ({ ...p, username: undefined })) }}
              placeholder="your-business" maxLength={30} aria-label="Profile link"
              className={inputClass(!!fieldErrors.username || usernameStatus === 'taken')} autoComplete="off" spellCheck={false} />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2">
              {usernameStatus === 'checking' && <SpinnerIcon />}
              {usernameStatus === 'available' && <CheckIcon />}
              {(usernameStatus === 'taken' || usernameStatus === 'invalid') && <XIcon />}
            </span>
          </div>
          <p className="mt-2 break-all rounded-lg bg-gray-50 px-3 py-2 text-sm">
            <span className="text-gray-500">{APP_HOST}/t/</span><span className="font-medium text-brand-navy">{username.trim().toLowerCase() || 'your-business'}</span>
          </p>
          {usernameStatus === 'taken' && <p className="mt-1.5 text-xs text-red-600">That link is taken. Try adding your area, like {username}-altrincham.</p>}
          {usernameStatus === 'invalid' && username.length > 0 && <p className="mt-1.5 text-xs text-red-600">3 to 30 characters: letters, numbers and hyphens only.</p>}
          {fieldErrors.username && <p className="mt-1.5 text-xs text-red-600">{fieldErrors.username}</p>}
          {globalError && <ErrorMessage message={globalError} className="mt-4" />}
          {nextButton(isPending ? 'Creating your profile…' : 'Create my profile', isPending || usernameStatus !== 'available')}
        </form>
      )}
    </div>
  )
}

// ── Sub-components ────────────────────────────────────────────

function ErrorMessage({ message, className }: { message: string; className?: string }) {
  return (
    <p role="alert" className={`text-sm text-red-600 ${className ?? ''}`}>
      {message}
    </p>
  )
}

function inputClass(hasError: boolean) {
  return `w-full rounded-xl border px-4 py-3 text-base pr-10
    focus:outline-none focus:ring-2 focus:border-transparent
    ${hasError
      ? 'border-red-400 focus:ring-red-400'
      : 'border-gray-300 focus:ring-brand-amber'
    }`
}

function SpinnerIcon() {
  return (
    <svg className="h-4 w-4 animate-spin text-gray-400" viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4l3-3-3-3V0a12 12 0 100 24v-4l-3 3 3 3v4A12 12 0 014 12z" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg className="h-4 w-4 text-green-500" viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clipRule="evenodd" />
    </svg>
  )
}

function XIcon() {
  return (
    <svg className="h-4 w-4 text-red-500" viewBox="0 0 20 20" fill="currentColor">
      <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
    </svg>
  )
}
