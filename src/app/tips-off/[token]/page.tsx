import { revalidatePath } from 'next/cache'
import { createAdminClient } from '@/lib/supabase/admin'
import { readTipsToken } from '@/lib/tips'

export const metadata = { title: 'Tips and check ins | WorkedWith', robots: { index: false } }

/** Switch off tips and check ins without signing in. Account emails (billing, quotes, payments) still send. */
export default async function TipsOffPage({ params, searchParams }: { params: { token: string }; searchParams: { done?: string } }) {
  const userId = readTipsToken(params.token)
  async function switchOff() {
    'use server'
    const id = readTipsToken(params.token)
    if (!id) return
    await createAdminClient().from('users').update({ tips_emails: false }).eq('id', id)
    revalidatePath(`/tips-off/${params.token}`)
  }
  const { data: u } = userId ? await createAdminClient().from('users').select('tips_emails').eq('id', userId).maybeSingle() : { data: null }
  const off = u?.tips_emails === false || searchParams.done === '1'

  return (
    <main className="flex min-h-screen items-center justify-center bg-brand-navy px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 text-center shadow-xl">
        {!userId ? (
          <p className="text-gray-700">This link doesn&apos;t look right. You can switch tips off in Account settings.</p>
        ) : off ? (
          <>
            <h1 className="text-xl font-bold text-brand-navy">Tips and check ins are off</h1>
            <p className="mt-2 text-gray-600">You&apos;ll still get emails about your account, quotes and payments. Switch tips back on any time in Account settings.</p>
          </>
        ) : (
          <form action={switchOff}>
            <h1 className="text-xl font-bold text-brand-navy">Switch off tips and check ins?</h1>
            <p className="mt-2 text-gray-600">You&apos;ll still get emails about your account, quotes and payments.</p>
            <button type="submit" className="mt-5 min-h-[48px] w-full rounded-xl bg-brand-amber px-4 font-bold text-brand-navy">Switch them off</button>
          </form>
        )}
      </div>
    </main>
  )
}
