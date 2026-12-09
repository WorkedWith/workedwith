'use client'

import type { ReactNode } from 'react'
import { useState, useTransition } from 'react'
import { createClient } from '@/lib/supabase/client'
import { signOut } from '@/actions/sign-out'
import { deleteAccount } from '@/actions/delete-account'
import { addClientRole } from '@/actions/add-role'

export function SettingsContent({ email, userType, tips }: { email: string; userType: string | null; tips?: ReactNode }) {
  const [resetSent, setResetSent] = useState(false)
  const [resetPending, startResetTransition] = useTransition()
  const [deleteConfirm, setDeleteConfirm] = useState(false)
  const [deletePending, startDeleteTransition] = useTransition()
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [roleError, setRoleError] = useState<string | null>(null)
  const [rolePending, startRoleTransition] = useTransition()

  function handlePasswordReset() {
    startResetTransition(async () => {
      const supabase = createClient()
      await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/update-password`,
      })
      setResetSent(true)
    })
  }

  function handleDelete() {
    setDeleteError(null)
    startDeleteTransition(async () => {
      const result = await deleteAccount()
      if (result?.error) {
        setDeleteError(result.error)
        setDeleteConfirm(false)
      }
    })
  }

  function handleAddClientRole() {
    setRoleError(null)
    startRoleTransition(async () => {
      const result = await addClientRole()
      if (result?.error) setRoleError(result.error)
      // on success, addClientRole redirects to /dashboard
    })
  }

  return (
    <div className="space-y-6">

      {/* Edit profile */}
      {userType && (
        <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="mb-1 text-base font-semibold text-brand-navy">Your profile</h2>
          <p className="mb-4 text-sm text-gray-500">
            {userType === 'trade' || userType === 'both'
              ? 'Update your trades, areas covered, bio and photo.'
              : userType === 'client_business'
                ? 'Update your organisation details.'
                : 'Update your name, username and photo.'}
          </p>
          <a
            href="/profile/edit"
            className="inline-flex min-h-[44px] items-center rounded-xl bg-brand-navy px-5 text-sm font-semibold text-white hover:opacity-90 transition-opacity"
          >
            Edit profile
          </a>
        </section>
      )}

      {/* Plan and billing (trades only) */}
      {(userType === 'trade' || userType === 'both') && (
        <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="mb-1 text-base font-semibold text-brand-navy">Subscription</h2>
          <p className="mb-4 text-sm text-gray-500">
            See your plan, upgrade, downgrade or manage billing.
          </p>
          <a
            href="/subscription"
            className="inline-flex min-h-[44px] items-center rounded-xl bg-brand-amber px-5 text-sm font-semibold text-brand-navy hover:bg-amber-400 transition-colors"
          >
            Manage your plan
          </a>
        </section>
      )}

      {tips}

      {/* Change password */}
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-base font-semibold text-brand-navy">Change password</h2>
        {resetSent ? (
          <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3">
            <p className="text-sm text-green-700">Password reset email sent, check your inbox.</p>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">Email address</label>
              <input
                type="email"
                value={email}
                readOnly
                className="w-full min-h-[44px] rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm text-gray-400 cursor-not-allowed"
              />
            </div>
            <button
              onClick={handlePasswordReset}
              disabled={resetPending}
              className="min-h-[44px] rounded-xl border-2 border-brand-navy px-5 text-sm font-semibold text-brand-navy hover:bg-brand-navy hover:text-white disabled:opacity-50 transition-colors"
            >
              {resetPending ? 'Sending…' : 'Send password reset email'}
            </button>
          </div>
        )}
      </section>

      {/* Add another role */}
      {userType !== null && (
        <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="mb-2 text-base font-semibold text-brand-navy">Add another role</h2>

          {userType === 'both' ? (
            <p className="text-sm text-gray-500">
              You have both a trade and client profile on this account.
            </p>
          ) : userType === 'trade' ? (
            <>
              <p className="mb-4 text-sm text-gray-500">
                Use WorkedWith as a client too. Build your client reputation and find tradespeople.
              </p>
              {roleError && (
                <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
                  <p className="text-sm text-red-700">{roleError}</p>
                </div>
              )}
              <button
                onClick={handleAddClientRole}
                disabled={rolePending}
                className="min-h-[44px] rounded-xl bg-brand-amber px-5 text-sm font-semibold text-brand-navy hover:bg-amber-400 disabled:opacity-50 transition-colors"
              >
                {rolePending ? 'Adding…' : 'Add client profile'}
              </button>
            </>
          ) : (userType === 'client_individual' || userType === 'client_business') ? (
            <>
              <p className="mb-4 text-sm text-gray-500">
                Already working in the trades? Add your trade profile to the same account.
              </p>
              <a
                href="/onboarding/trade?upgrading=true"
                className="inline-flex min-h-[44px] items-center rounded-xl bg-brand-amber px-5 text-sm font-semibold text-brand-navy hover:bg-amber-400 transition-colors"
              >
                Add trade profile
              </a>
            </>
          ) : null}
        </section>
      )}

      {/* Sign out */}
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="mb-2 text-base font-semibold text-brand-navy">Sign out</h2>
        <p className="mb-4 text-sm text-gray-500">Sign out of your WorkedWith account on this device.</p>
        <form action={signOut}>
          <button
            type="submit"
            className="min-h-[44px] rounded-xl border-2 border-gray-300 px-5 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
          >
            Sign out
          </button>
        </form>
      </section>

      {/* Delete account */}
      <section className="rounded-2xl border border-red-200 bg-white p-6 shadow-sm">
        <h2 className="mb-2 text-base font-semibold text-red-700">Close account</h2>
        <p className="mb-4 text-sm text-gray-500">
          Close your account and remove your login. Your reviews are anonymised but kept. Quotes, invoices and payments from WorkedWith jobs are kept for 6 years for the trade&apos;s tax and legal records, then anonymised. A client keeps access to nothing once closed; a trade&apos;s clients keep their own invoices and receipts. This cannot be undone.
        </p>
        <p className="mb-4 text-sm font-medium text-gray-700">
          Important: once this account is closed, your phone number cannot be used to create a new WorkedWith account. If you think you may want to come back, do not close it. If you do need to return later, contact support and we can review it.
        </p>

        {deleteError && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
            <p className="text-sm text-red-700">{deleteError}</p>
          </div>
        )}

        {!deleteConfirm ? (
          <button
            onClick={() => setDeleteConfirm(true)}
            className="min-h-[44px] rounded-xl border-2 border-red-300 px-5 text-sm font-semibold text-red-600 hover:bg-red-50 transition-colors"
          >
            Close my account
          </button>
        ) : (
          <div className="space-y-3">
            <p className="text-sm font-semibold text-red-700">Are you sure? This cannot be undone.</p>
            <div className="flex gap-3">
              <button
                onClick={handleDelete}
                disabled={deletePending}
                className="min-h-[44px] rounded-xl bg-red-600 px-5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50 transition-colors"
              >
                {deletePending ? 'Closing…' : 'Yes, close my account'}
              </button>
              <button
                onClick={() => setDeleteConfirm(false)}
                className="min-h-[44px] rounded-xl border-2 border-gray-300 px-5 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </section>

    </div>
  )
}
