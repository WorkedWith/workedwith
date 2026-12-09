import { APP_URL } from '@/lib/app-url'
import { companyDetails } from './v42'
import { outreachEmail, type OutreachFields, type OutreachStep } from './outreach-emails'
import type { OutreachEmail } from '@/lib/email/outreach'

export type OutreachSample = { id: string; label: string; step: OutreachStep; email: OutreachEmail }

/** Sample listing for previews and test sends. Company details come from Vercel when set. */
function fields(over: Partial<OutreachFields>): OutreachFields {
  return {
    business: 'RG Plumbing Ltd',
    trade: 'plumbing',
    area: 'Altrincham',
    source: 'your public Facebook page',
    profileLink: `${APP_URL}/t/rg-plumbing-ltd`,
    claimLink: `${APP_URL}/claim/sample`,
    removeLink: `${APP_URL}/claim/sample/remove`,
    removesOn: '8th April',
    views: 0,
    founding: false,
    company: companyDetails() ?? { name: '[Company name] Ltd', number: '[company number]', office: '[registered office address]' },
    ...over,
  }
}

export function outreachSamples(): OutreachSample[] {
  const s = (id: string, label: string, step: OutreachStep, over: Partial<OutreachFields> = {}): OutreachSample => ({ id, label, step, email: outreachEmail(step, fields(over)) })
  return [
    s('O1', 'Day 0, founding offer (WA14 or WA15)', 'day0', { founding: true }),
    s('O2', 'Day 0, everyone else', 'day0', { area: 'Sale', founding: false }),
    s('O3', 'Day 2 (only if they visited)', 'day2'),
    s('O4', 'Day 14', 'day14', { founding: true }),
    s('O5', 'Day 30, founding offer, with activity line', 'day30', { founding: true, views: 7 }),
    s('O6', 'Day 30, everyone else, no activity line', 'day30', { founding: false, views: 1 }),
    s('O7', 'Day 60', 'day60', { views: 4 }),
    s('O8', 'Day 80', 'day80'),
  ]
}
