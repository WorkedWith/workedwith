import type { createAdminClient } from '@/lib/supabase/admin'

type AdminClient = ReturnType<typeof createAdminClient>

export type Standing = 'ok' | 'suspended' | 'banned'

/** Whether an account can use WorkedWith: suspended and banned accounts can't quote, accept or review. */
export async function standingOf(admin: AdminClient, userId: string): Promise<Standing> {
  const { data } = await admin.from('users').select('suspended_at, banned_at').eq('id', userId).maybeSingle()
  if (data?.banned_at) return 'banned'
  if (data?.suspended_at) return 'suspended'
  return 'ok'
}

export const STANDING_ERROR: Record<Exclude<Standing, 'ok'>, string> = {
  suspended: 'Your account is suspended while we look into something. Reply to our email or contact hello@workedwith.co.uk.',
  banned: 'This account has been closed. Contact hello@workedwith.co.uk if you think this is wrong.',
}

/** Users who shouldn't appear in search or on a public profile. */
export async function hiddenUserIds(admin: AdminClient, userIds: string[]): Promise<Set<string>> {
  if (userIds.length === 0) return new Set()
  const { data } = await admin.from('users').select('id, suspended_at, banned_at').in('id', userIds)
  return new Set((data ?? []).filter(u => u.suspended_at || u.banned_at).map(u => u.id as string))
}
