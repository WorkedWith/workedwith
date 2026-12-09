import { Resend } from 'resend'
import { esc } from '@/lib/email/layout'
import { deliveryIsLive } from '@/lib/delivery'

/**
 * Seeded outreach only: a plain, personal email from Adam. No banner, no button, no images and no
 * tracking, so it reads like a note from a person (and lands like one). Transactional emails keep the
 * branded layout in layout.ts.
 */
export type OutreachEmail = {
  subject: string
  preheader: string
  /** Paragraphs. A paragraph made of "•" lines is shown as a list. URLs become text links. */
  paragraphs: string[]
  /** Signature lines, then the small print. */
  signature: string[]
  smallPrint: string
}

export type RenderedOutreach = { subject: string; html: string; text: string }

const URL_RE = /(https?:\/\/[^\s<>()]+[^\s<>().,!?;:'"])/g
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif"

/** Escape, then turn URLs into links. Text in brackets after "click here" style phrases is kept as written. */
function linkify(text: string): string {
  return esc(text).replace(URL_RE, url => `<a href="${url}" style="color:#1a56db">${url}</a>`)
}

/** "click here (URL)" and "Privacy policy (URL)" become plain linked words in the HTML version. */
function smallPrintHtml(text: string): string {
  return esc(text)
    .replace(/(click here|Privacy policy) \((https?:\/\/[^)\s]+)\)/g, (_, words: string, url: string) => `<a href="${url}" style="color:#666666">${words}</a>`)
    .replace(/(^|\s)(https?:\/\/[^\s<>()]+[^\s<>().,!?;:'"])/g, (_, pre: string, url: string) => `${pre}<a href="${url}" style="color:#666666">${url}</a>`)
}

export function renderOutreach(e: OutreachEmail): RenderedOutreach {
  const para = (p: string) => {
    const lines = p.split('\n')
    if (lines.every(l => l.startsWith('•'))) {
      return lines.map(l => `<p style="margin:0 0 8px 0">${linkify(l)}</p>`).join('') + '<div style="height:8px"></div>'
    }
    return `<p style="margin:0 0 16px 0">${lines.map(linkify).join('<br>')}</p>`
  }
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(e.subject)}</title></head>
<body style="margin:0;padding:0;background:#ffffff">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(e.preheader)}&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;</div>
<div style="max-width:560px;padding:16px;font-family:${FONT};font-size:15px;line-height:1.55;color:#111111">
${e.paragraphs.map(para).join('\n')}
<p style="margin:24px 0 16px 0">${e.signature.map(esc).join('<br>')}</p>
<p style="margin:24px 0 0 0;font-size:12px;line-height:1.5;color:#666666">${smallPrintHtml(e.smallPrint)}</p>
</div></body></html>`
  const text = [...e.paragraphs, e.signature.join('\n'), e.smallPrint].join('\n\n')
  return { subject: e.subject, html, text }
}

const ADAM = 'Adam from WorkedWith <adam@workedwith.co.uk>'
const fromParts = (from: string) => ({ from, replyTo: from.match(/<([^>]+)>/)?.[1] ?? from })

/** "Adam from WorkedWith <adam@workedwith.co.uk>", or OUTREACH_FROM once a sending subdomain is set up. */
export function outreachFrom(): { from: string; replyTo: string } {
  return fromParts(process.env.OUTREACH_FROM?.trim() || ADAM)
}

/** Notes from Adam to people with an account: always the main domain (NOTES_FROM), never the outreach subdomain. */
export function notesFrom(): { from: string; replyTo: string } {
  return fromParts(process.env.NOTES_FROM?.trim() || ADAM)
}

/**
 * Send a note from Adam (plain layout) to someone with an account. List-Unsubscribe points at the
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
