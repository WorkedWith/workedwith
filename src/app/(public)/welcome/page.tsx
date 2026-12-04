import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import type { User } from '@/types/database'
import { getSetupChecklist, SETUP_STEPS } from '@/lib/home/setup'

export const metadata = { title: 'Welcome to WorkedWith', robots: { index: false } }

export default async function WelcomePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/sign-in')

  const admin = createAdminClient()
  const { data: userData } = await admin.from('users').select('user_type').eq('id', user.id).single()
  const userType = (userData as unknown as Pick<User, 'user_type'> | null)?.user_type
  if (userType !== 'trade' && userType !== 'both') redirect('/dashboard')
  const checklist = await getSetupChecklist(admin, user.id)
  const done = SETUP_STEPS.filter(s => checklist[s.key]).length

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="bg-brand-navy px-4 pb-12 pt-12 text-center sm:px-6">
        <a href="/dashboard" className="text-2xl font-bold tracking-tight text-white">
          Worked<span className="text-brand-amber">With</span>
        </a>
        <h1 className="mt-8 text-3xl font-bold text-white sm:text-4xl">{done === 0 ? 'Your 30 day free trial has started' : done === SETUP_STEPS.length ? "You're all set up" : 'Finish setting up'}</h1>
        <p className="mt-3 text-lg text-white/70">{done === 0 ? 'Everything is included. No card needed until the trial ends.' : `${done} of ${SETUP_STEPS.length} done. Come back here any time from your home screen.`}</p>
      </div>
      <div className="mx-auto -mt-6 max-w-xl px-4 pb-12 sm:px-6">
        <ol className="space-y-3">
          {SETUP_STEPS.map((s, i) => (
            <li key={s.key}>
              <a href={s.href} className="flex min-h-[64px] items-start gap-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm hover:border-brand-amber">
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${checklist[s.key] ? 'bg-green-100 text-green-800' : 'bg-brand-amber text-brand-navy'}`}>{checklist[s.key] ? '✓' : i + 1}</span>
                <span>
                  <span className={`block text-base font-semibold ${checklist[s.key] ? 'text-gray-400 line-through' : 'text-brand-navy'}`}>{s.label}</span>
                  <span className="block text-sm text-gray-600">{s.note}</span>
                </span>
              </a>
            </li>
          ))}
        </ol>
        <a href="/dashboard" className="mt-6 block text-center text-sm font-semibold text-brand-navy underline">Go to home</a>
      </div>
    </main>
  )
}
