import { createHmac, timingSafeEqual } from 'crypto'
import { APP_URL } from '@/lib/app-url'

/** Signed, no login link to switch off tips and check ins: "<userId>.<signature>". */
const secret = () => process.env.ID_HASH_PEPPER || process.env.DATA_ENCRYPTION_KEY || 'workedwith-development-only'
const sign = (userId: string) => createHmac('sha256', secret()).update(`tips:${userId}`).digest('base64url').slice(0, 32)

export const tipsToken = (userId: string) => `${userId}.${sign(userId)}`
export const tipsOffUrl = (userId: string) => `${APP_URL}/tips-off/${tipsToken(userId)}`
/** For List-Unsubscribe: mail apps POST here to switch tips off in one click. */
export const tipsOffPostUrl = (userId: string) => `${APP_URL}/api/tips/off/${tipsToken(userId)}`

/** The user id, if the token is genuine. */
export function readTipsToken(token: string): string | null {
  const [userId, sig] = token.split('.')
  if (!userId || !sig) return null
  const want = Buffer.from(sign(userId))
  const got = Buffer.from(sig)
  return want.length === got.length && timingSafeEqual(want, got) ? userId : null
}
