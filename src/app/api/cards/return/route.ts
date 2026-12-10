import { NextResponse } from 'next/server'
import { refreshCardAccount } from '@/actions/cards'
import { APP_URL } from '@/lib/app-url'

export const dynamic = 'force-dynamic'

/** Back from Stripe onboarding (or the mock). */
export async function GET(req: Request): Promise<NextResponse> {
  await refreshCardAccount()
  const resume = new URL(req.url).searchParams.get('resume')
  const back = resume && /^[0-9a-f-]{36}$/.test(resume) ? `&resume=${resume}` : ''
  return NextResponse.redirect(`${APP_URL}/profile/getting-paid?cards=ready${back}`)
}
