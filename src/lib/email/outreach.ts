import { Resend } from 'resend'
import { renderEmail } from '@/lib/email/layout'
import { deliveryIsLive } from '@/lib/delivery'

/**
 * Seeded outreach and notes to trades: written in Adam's voice, sent from WorkedWith in the branded
 * layout like every other email. No images and no tracking.
 */
export type OutreachEmail = {
  subject: string
  preheader: string
  /** Optional heading at the top of the branded email. */
  heading?: string
  /** Paragraphs. A paragraph made of "•" lines is shown as a list. URLs become text links. */
  paragraphs: string[]
  /** Signature lines, then the small print. */
  signature: string[]
  smallPrint: string
}

export type RenderedOutreach = { subject: string; html: string; text: string }

/** Short button labels for the links the copy uses, when the sentence itself is too long for a button. */
const BUTTON_FOR: [RegExp, string][] = [
  [/\/claim\//, 'Claim your page'], [/\/subscription/, 'Add a card'], [/\/quotes\/new/, 'Start a quote'],
  [/\/onboarding\//, 'Finish setting up'], [/\/join\/trade/, 'Sign up'],
]

/**
 * Notes and outreach use the branded WorkedWith layout like every other email. The first paragraph that
 * ends "...: link" becomes the button, placed just above the sign off; the copy stays as written.
 */
export function renderOutreach(e: OutreachEmail): RenderedOutreach {
  const cta = e.paragraphs.findIndex(p => /: https?:\/\/\S+$/.test(p) && !p.includes('\n'))
  const m = cta >= 0 ? e.paragraphs[cta].match(/^([\s\S]+?): (https?:\/\/\S+)$/) : null
  let lead: string[] = []
  let button: { label: string; url: string } | undefined
  if (m) {
    const [, text, url] = m
    const short = text.length <= 28 ? text : BUTTON_FOR.find(([re]) => re.test(url))?.[1]
    button = { label: short ?? 'Open WorkedWith', url }
    // A long lead in stays as a sentence above the button
    if (text.length > 28) lead = [`${text.replace(/[,;]$/, '')}.`]
  }
  // The button always sits just above the sign off, after all the copy
  const before = m ? [...e.paragraphs.slice(0, cta), ...lead, ...e.paragraphs.slice(cta + 1)] : e.paragraphs
  return renderEmail({
    subject: e.subject,
    preheader: e.preheader,
    heading: e.heading ?? '',
    paragraphs: before,
    ...(button ? { button } : {}),
    afterButton: [e.signature.join('\n')],
    small: [e.smallPrint],
    ownSmallPrint: true,
  })
}

const ADAM = 'adam@workedwith.co.uk'
const address = (from: string | undefined) => from?.match(/<([^>]+)>/)?.[1] ?? from?.trim()

/**
 * Outreach comes from WorkedWith, branded. OUTREACH_FROM sets the sending address once a sending
 * subdomain is set up (keeps the main domain's reputation safe); until then it's hello@. Replies go to Adam.
 */
export function outreachFrom(): { from: string; replyTo: string } {
  return { from: `WorkedWith <${address(process.env.OUTREACH_FROM) || 'hello@workedwith.co.uk'}>`, replyTo: ADAM }
}

/** Notes to people with an account: from WorkedWith on the main domain. Replies go to Adam (NOTES_FROM to change). */
export function notesFrom(): { from: string; replyTo: string } {
  return { from: 'WorkedWith <hello@workedwith.co.uk>', replyTo: address(process.env.NOTES_FROM) || ADAM }
}

/**
 * Send a note (branded, from WorkedWith) to someone with an account. List-Unsubscribe points at the
 * tips switch off. scheduledAt sends it then (07:00 weekdays); without it, it goes now.
 */
export async function sendNote(to: string, email: OutreachEmail, opts: { kind: string; unsubscribeUrl: string; scheduledAt?: Date; force?: boolean }): Promise<OutreachSendResult> {
  const r = renderOutreach(email)
  if (to.endsWith('.invalid')) return { ok: true, id: null }
  if (!deliveryIsLive() && !opts.force) {
    console.log(`[note:log] to=${to} kind=${opts.kind} subject=${r.subject} at=${opts.scheduledAt?.toISOString() ?? 'now'}`)
    return { ok: true, id: null }
  }
  try {
    const { from, replyTo } = notesFrom()
    const { data, error } = await new Resend(process.env.RESEND_API_KEY).emails.send({
      from, replyTo, to, subject: r.subject, html: r.html, text: r.text,
      headers: {
        'List-Unsubscribe': `<${opts.unsubscribeUrl}>`,
        ...(opts.unsubscribeUrl.startsWith('https://') ? { 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } : {}),
      },
      tags: [{ name: 'kind', value: 'trade_note' }, { name: 'note', value: opts.kind }],
      ...(opts.scheduledAt ? { scheduledAt: opts.scheduledAt.toISOString() } : {}),
    })
    if (error) return { ok: false, error: error.message }
    return { ok: true, id: data?.id ?? null }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Note send failed' }
  }
}

export type OutreachSendResult = { ok: true; id: string | null } | { ok: false; error: string }

/**
 * Send (or schedule) one outreach email. Tagged so the Resend webhook can tell outreach bounces and
 * complaints apart. force: true sends even outside production (used only by the preview test route).
 */
export async function sendOutreach(to: string, email: OutreachEmail, opts: {
  seededProfileId: string
  step: string
  unsubscribeUrl: string
  unsubscribeMailto: string
  scheduledAt?: string
  force?: boolean
}): Promise<OutreachSendResult> {
  const r = renderOutreach(email)
  if (!deliveryIsLive() && !opts.force) {
    console.log(`[outreach:log] to=${to} step=${opts.step} subject=${r.subject} at=${opts.scheduledAt ?? 'now'}`)
    return { ok: true, id: null }
  }
  try {
    const { from, replyTo } = outreachFrom()
    const resend = new Resend(process.env.RESEND_API_KEY)
    const { data, error } = await resend.emails.send({
      from,
      replyTo,
      to,
      subject: r.subject,
      html: r.html,
      text: r.text,
      headers: {
        'List-Unsubscribe': `<${opts.unsubscribeUrl}>, <${opts.unsubscribeMailto}>`,
        'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
      },
      tags: [
        { name: 'kind', value: 'seeded_outreach' },
        { name: 'seeded_id', value: opts.seededProfileId },
        { name: 'step', value: opts.step },
      ],
      ...(opts.scheduledAt ? { scheduledAt: opts.scheduledAt } : {}),
    })
    if (error) return { ok: false, error: error.message }
    return { ok: true, id: data?.id ?? null }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Outreach send failed' }
  }
}
