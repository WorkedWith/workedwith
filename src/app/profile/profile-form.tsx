'use client'

import { thumb } from '@/lib/images/thumb'
import { APP_HOST } from '@/lib/app-url'
import { useState, useTransition } from 'react'
import { updateProfile } from '@/actions/update-profile'
import { uploadProfilePhoto } from '@/actions/upload-profile-photo'
import { TRADE_TYPES, SPECIALISMS, parentTrade } from '@/lib/trade-types'
import type { User, TradeProfile, ClientProfile } from '@/types/database'
import { shrinkPhoto } from '@/lib/images/shrink'

type Props = {
  user: Pick<User, 'full_name' | 'email' | 'phone' | 'phone_verified' | 'user_type' | 'profile_photo_url'>
  tradeProfile: Pick<TradeProfile, 'company_name' | 'trade_types' | 'bio' | 'years_experience' | 'public_slug'> | null
  clientProfile: Pick<ClientProfile, 'postcode' | 'display_name' | 'username'> | null
}

export function ProfileForm({ user, tradeProfile, clientProfile }: Props) {
  const isTrade = user.user_type === 'trade' || user.user_type === 'both'

  const initials = user.full_name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase() ?? '')
    .join('')

  const [photoUrl, setPhotoUrl] = useState<string | null>(user.profile_photo_url)
  const [photoError, setPhotoError] = useState<string | null>(null)
  const [isPendingPhoto, startPhotoTransition] = useTransition()

  function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setPhotoError(null)
    startPhotoTransition(async () => {
      const fd = new FormData()
      fd.append('photo', await shrinkPhoto(file, 800))
      const result = await uploadProfilePhoto(fd)
      if (result.success) {
        setPhotoUrl(result.url)
      } else {
        setPhotoError(result.error)
      }
    })
  }

  const [fullName, setFullName] = useState(user.full_name)
  const [postcode, setPostcode] = useState(clientProfile?.postcode ?? '')
  const [companyName, setCompanyName] = useState(tradeProfile?.company_name ?? '')
  const [bio, setBio] = useState(tradeProfile?.bio ?? '')
  const [tradeTypes, setTradeTypes] = useState<string[]>(tradeProfile?.trade_types ?? [])
  const [yearsExp, setYearsExp] = useState(
    tradeProfile?.years_experience != null ? String(tradeProfile.years_experience) : ''
  )
  const [displayName, setDisplayName] = useState(clientProfile?.display_name ?? '')
  const [username, setUsername] = useState(clientProfile?.username ?? '')
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  function toggleTradeType(t: string) {
    setTradeTypes(prev => {
      if (prev.includes(t)) {
        // Unticking a main trade also clears its specialisms
        const children = (SPECIALISMS as Record<string, readonly string[] | undefined>)[t] ?? []
        return prev.filter(x => x !== t && !children.includes(x))
      }
      // Ticking a specialism also ticks its main trade so search finds them either way
      const parent = parentTrade(t)
      const next = [...prev, t]
      return parent && !next.includes(parent) ? [...next, parent] : next
    })
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccess(false)

    const parsed = yearsExp !== '' ? parseInt(yearsExp, 10) : null
    const years_experience = parsed !== null && !isNaN(parsed) ? parsed : null

    startTransition(async () => {
      const result = await updateProfile({
        full_name: fullName,
        ...(isTrade
          ? { company_name: companyName, bio, trade_types: tradeTypes, years_experience }
          : { postcode, display_name: displayName, ...(clientProfile?.username !== undefined ? { username } : {}) }),
      })
      if (result.success) {
        setSuccess(true)
      } else {
        setError(result.error)
      }
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">

      {/* Profile photo */}
      <div className="flex flex-col items-center gap-3 pb-2">
        <div className="w-24 h-24 rounded-full overflow-hidden bg-brand-navy flex items-center justify-center flex-shrink-0">
          {photoUrl ? (
            <img src={thumb(photoUrl, 256)} alt="Profile photo" className="w-full h-full object-cover" />
          ) : (
            <span className="text-white text-3xl font-bold select-none">{initials}</span>
          )}
        </div>
        <label className={`cursor-pointer rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors ${isPendingPhoto ? 'opacity-50 cursor-not-allowed' : ''}`}>
          {isPendingPhoto ? 'Uploading…' : photoUrl ? 'Change photo' : 'Upload photo'}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handlePhotoChange}
            disabled={isPendingPhoto}
            className="sr-only"
          />
        </label>
        {photoError && <p className="text-xs text-red-600 text-center">{photoError}</p>}
        <p className="text-xs text-gray-400">JPG, PNG, or WebP. Max 5 MB.</p>
      </div>

      {/* Full name */}
      <div>
        <label htmlFor="full_name" className="block text-sm font-medium text-gray-700 mb-1.5">
          Full name
        </label>
        <input
          id="full_name"
          type="text"
          required
          value={fullName}
          onChange={e => setFullName(e.target.value)}
          className="w-full min-h-[44px] rounded-xl border border-gray-300 px-4 py-2.5 text-sm text-gray-900 focus:border-brand-amber focus:outline-none focus:ring-1 focus:ring-brand-amber"
        />
      </div>

      {/* Email — read only */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">Email address</label>
        <input
          type="email"
          value={user.email}
          readOnly
          className="w-full min-h-[44px] rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm text-gray-400 cursor-not-allowed"
        />
      </div>

      {/* Phone — read only */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">Phone number</label>
        <div className="flex items-center gap-3">
          <input
            type="text"
            value={user.phone ?? 'Not set'}
            readOnly
            className="flex-1 min-h-[44px] rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm text-gray-400 cursor-not-allowed"
          />
          {user.phone_verified && (
            <span className="shrink-0 rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
              ✓ Checked
            </span>
          )}
        </div>
      </div>

      {/* Client only: postcode */}
      {!isTrade && (
      <div>
        <label htmlFor="postcode" className="block text-sm font-medium text-gray-700 mb-1.5">
          Postcode
        </label>
        <input
          id="postcode"
          type="text"
          required
          value={postcode}
          onChange={e => setPostcode(e.target.value.toUpperCase())}
          placeholder="SW1A 1AA"
          autoComplete="postal-code" autoCapitalize="characters"
          className="w-full min-h-[44px] rounded-xl border border-gray-300 px-4 py-2.5 text-sm text-gray-900 uppercase focus:border-brand-amber focus:outline-none focus:ring-1 focus:ring-brand-amber"
        />
      </div>
      )}

      {/* Client only: display name */}
      {!isTrade && (
        <div>
          <label htmlFor="display_name" className="block text-sm font-medium text-gray-700 mb-1.5">
            Display name
          </label>
          <input
            id="display_name"
            type="text"
            value={displayName}
            onChange={e => setDisplayName(e.target.value)}
            placeholder="How your name appears to tradespeople"
            className="w-full min-h-[44px] rounded-xl border border-gray-300 px-4 py-2.5 text-sm text-gray-900 focus:border-brand-amber focus:outline-none focus:ring-1 focus:ring-brand-amber"
          />
        </div>
      )}

      {/* Client only: username */}
      {!isTrade && clientProfile && clientProfile.username !== null && (
        <div>
          <label htmlFor="username" className="block text-sm font-medium text-gray-700 mb-1.5">
            WorkedWith username
          </label>
          <input
            id="username"
            type="text"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={username}
            onChange={e => setUsername(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-gray-300 px-4 py-2.5 text-sm text-gray-900 focus:border-brand-amber focus:outline-none focus:ring-1 focus:ring-brand-amber"
          />
          <p className="mt-1 text-xs text-gray-500">
            Tradespeople use this to find your profile. If you change it, tell anyone you have already given it to.
          </p>
        </div>
      )}

      {/* Trade only fields */}
      {isTrade && (
        <>
          <div>
            <label htmlFor="company_name" className="block text-sm font-medium text-gray-700 mb-1.5">
              Business or trading name
            </label>
            <input
              id="company_name"
              type="text"
              value={companyName}
              onChange={e => setCompanyName(e.target.value)}
              placeholder="Shown as the heading on your profile"
              className="w-full min-h-[44px] rounded-xl border border-gray-300 px-4 py-2.5 text-sm text-gray-900 focus:border-brand-amber focus:outline-none focus:ring-1 focus:ring-brand-amber"
            />
          </div>

          <div>
            <p className="block text-sm font-medium text-gray-700 mb-2">Trade types</p>
            <div className="columns-2 gap-x-4 sm:columns-3">
              {TRADE_TYPES.map(t => (
                <div key={t} className="mb-2 break-inside-avoid">
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={tradeTypes.includes(t)}
                      onChange={() => toggleTradeType(t)}
                      className="h-4 w-4 rounded border-gray-300 text-brand-amber accent-brand-amber"
                    />
                    <span className="text-sm text-gray-700">{t}</span>
                  </label>
                </div>
              ))}
            </div>
            {TRADE_TYPES.filter(t => tradeTypes.includes(t) && SPECIALISMS[t]).map(t => (
              <div key={t} className="mt-4">
                <p className="mb-2 text-xs font-medium text-gray-500">
                  {t} specialisms <span className="font-normal text-gray-400">(optional)</span>
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {SPECIALISMS[t]!.map(sp => (
                    <label key={sp} className="flex cursor-pointer items-center gap-2">
                      <input
                        type="checkbox"
                        checked={tradeTypes.includes(sp)}
                        onChange={() => toggleTradeType(sp)}
                        className="h-4 w-4 rounded border-gray-300 text-brand-amber accent-brand-amber"
                      />
                      <span className="text-sm text-gray-700">{sp}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div>
            <label htmlFor="years_exp" className="block text-sm font-medium text-gray-700 mb-1.5">
              Years of experience
            </label>
            <input
              id="years_exp"
              type="number"
              min="0"
              max="60"
              value={yearsExp}
              onChange={e => setYearsExp(e.target.value)}
              placeholder="e.g. 12"
              className="w-full min-h-[44px] rounded-xl border border-gray-300 px-4 py-2.5 text-sm text-gray-900 focus:border-brand-amber focus:outline-none focus:ring-1 focus:ring-brand-amber"
            />
          </div>

          <div>
            <label htmlFor="bio" className="block text-sm font-medium text-gray-700 mb-1.5">
              Business bio <span className="font-normal text-gray-400">(optional)</span>
            </label>
            <p className="mb-2 text-xs text-gray-500">Shown on your public profile. A few lines on your business: what you do, where, and how long you&apos;ve been doing it.</p>
            <textarea
              id="bio"
              rows={4}
              maxLength={500}
              value={bio}
              onChange={e => setBio(e.target.value)}
              placeholder="For example, family run plumbing business in Altrincham since 2010. Boilers, bathrooms and everything in between."
              className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm text-gray-900 focus:border-brand-amber focus:outline-none focus:ring-1 focus:ring-brand-amber resize-none"
            />
            <p className="mt-1 text-right text-xs text-gray-400">{bio.length}/500</p>
          </div>

          {tradeProfile?.public_slug && (
            <div className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3">
              <p className="mb-1 text-xs text-gray-400">Your public profile</p>
              <a
                href={`/t/${tradeProfile.public_slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-medium text-brand-amber hover:underline"
              >
                {APP_HOST}/t/{tradeProfile.public_slug}
              </a>
            </div>
          )}
        </>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3">
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      {success && (
        <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3">
          <p className="text-sm text-green-700">Profile updated.</p>
        </div>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="w-full min-h-[48px] rounded-xl bg-brand-amber px-6 text-base font-semibold text-brand-navy hover:bg-amber-400 disabled:opacity-50 transition-colors"
      >
        {isPending ? 'Saving…' : 'Save changes'}
      </button>
    </form>
  )
}
