import { createHash } from 'crypto'
import type { createAdminClient } from '@/lib/supabase/admin'
import type { EmailContent } from '@/lib/email/layout'
import { sendEmail } from '@/lib/email/send'
import { sendSms } from '@/lib/sms/send'
import { notify } from '@/lib/notify'
import { APP_URL } from '@/lib/app-url'
import type { NotificationType } from '@/types/database'

type AdminClient = ReturnType<typeof createAdminClient>

export type TradeSender = { businessName: string; replyTo: string | null }

export async function getTradeSender(admin: AdminClient, tradeUserId: string): Promise<TradeSender> {
  const { data: tp } = await admin
    .from('trade_profiles')
    .select('company_name, reply_email, business_email')
    .eq('user_id', tradeUserId)
    .maybeSingle()
  const { data: u } = await admin.from('users').select('full_name, email').eq('id', tradeUserId).maybeSingle()
  return {
    businessName: (tp?.company_name as string | null) || (u?.full_name as string | undefined) || 'Your trade',
    replyTo: (tp?.reply_email as string | null) || (tp?.business_email as string | null) || (u?.email as string | null) || null,
  }
}

/**
 * A message to a client, worded as coming from the trade's business, with "sent via WorkedWith" in the
 * footer. Replies go to the trade's reply email, never to WorkedWith (PRD 10, 17, 22). Texts are one way.
 */
export async function messageClient(
  admin: AdminClient,
  p: { tradeUserId: string; clientUserId: string; email: EmailContent; sms?: string | null; type?: NotificationType },
): Promise<void> {
  const sender = await getTradeSender(admin, p.tradeUserId)
  // Every message to a client also shows in their notifications, linked to the same page as the email button
  await notify(admin, p.clientUserId, {
    type: p.type ?? typeFor(p.email),
    title: p.email.heading,
    body: `From ${sender.businessName}: ${firstLine(p.email.paragraphs[0] ?? '')}`,
    link: await notificationLink(admin, p.email.button?.url),
  })
  const { data: c } = await admin.from('users').select('email, phone').eq('id', p.clientUserId).maybeSingle()
  const content: EmailContent = {
    ...p.email,
    small: [...(p.email.small ?? []), `Sent by ${sender.businessName} via WorkedWith. Reply to this email to reach ${sender.businessName}.`],
  }
  if (c?.email) {
    const r = await sendEmail(c.email as string, content, { fromName: sender.businessName, replyTo: sender.replyTo ?? undefined })
    if (!r.ok) console.error('Client email failed (non-fatal):', r.error)
  }
  if (p.sms && c?.phone) {
    const r = await sendSms(c.phone as string, p.sms)
    if (!r.ok) console.error('Client text failed (non-fatal):', r.error)
  }
}

/** A message to the trade: in app notification, email, and a text only when it needs action. */
export async function messageTrade(
  admin: AdminClient,
  p: { tradeUserId: string; type: NotificationType; title: string; body: string; link: string; email?: EmailContent; sms?: string | null },
): Promise<void> {
  await notify(admin, p.tradeUserId, { type: p.type, title: p.title, body: p.body, link: p.link })
  const { data: u } = await admin.from('users').select('email, phone').eq('id', p.tradeUserId).maybeSingle()
  if (p.email && u?.email) {
    const r = await sendEmail(u.email as string, p.email)
    if (!r.ok) console.error('Trade email failed (non-fatal):', r.error)
  }
  if (p.sms && u?.phone) await sendSms(u.phone as string, p.sms)
}

/**
 * The page the email button opens, as a path in the app, so the notification goes to the same place.
 * Client emails often carry a one time sign in link (/open/token): never put that in a notification,
 * use the page it leads to instead.
 */
async function notificationLink(admin: AdminClient, url: string | undefined): Promise<string | undefined> {
  if (!url) return undefined
  let u: URL
  try { u = new URL(url, APP_URL) } catch { return undefined }
  if (u.origin !== new URL(APP_URL).origin) return undefined
  const open = u.pathname.match(/^\/open\/([A-Za-z0-9_-]+)$/)
  if (open) {
    const hash = createHash('sha256').update(open[1]).digest('hex')
    const { data } = await admin.from('client_access_links').select('target_path').eq('token_hash', hash).maybeSingle()
    return (data?.target_path as string | undefined) ?? '/my/jobs'
  }
  return `${u.pathname}${u.search}${u.hash}`
}

function firstLine(text: string): string {
  const plain = text.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
  return plain.length > 160 ? `${plain.slice(0, 157).trimEnd()}…` : plain
}

/** A sensible notification type from the email, when the caller doesn't say. */
function typeFor(email: EmailContent): NotificationType {
  const t = `${email.subject} ${email.heading}`.toLowerCase()
  if (/quote/.test(t)) return 'quote'
  if (/pay|invoice|deposit|receipt|refund/.test(t)) return 'payment'
  if (/extra|variation|change to the price/.test(t)) return 'variation'
  if (/review/.test(t)) return 'review'
  if (/stage/.test(t)) return 'stage'
  return 'job'
}
