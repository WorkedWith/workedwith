import type { OutreachEmail } from '@/lib/email/outreach'

/** The six outreach steps, in order. Removal at the end sends nothing. */
export type OutreachStep = 'day0' | 'day2' | 'day14' | 'day30' | 'day60' | 'day80'

export type OutreachFields = {
  business: string
  /** "plumbing" */
  trade: string
  /** "Altrincham", or the district code */
  area: string
  /** Where the email address was found, from the admin source note */
  source: string
  profileLink: string
  claimLink: string
  removeLink: string
  /** "8th April" */
  removesOn: string
  /** Real profile visits in the last 30 days */
  views: number
  founding: boolean
  company: { name: string; number: string; office: string }
}

const freePeriod = (f: OutreachFields) => (f.founding ? '3 months' : '30 days')
/** The activity line only shows once it's worth mentioning. */
const viewsLine = (f: OutreachFields) => (f.views >= 3 ? [`${f.views} people have looked at ${f.business}'s page this month.`] : [])
const foundingLine = 'You\'re one of the first trades in Altrincham and Hale, so your first 3 months are free, not 30 days.'

function signature(f: OutreachFields): Pick<OutreachEmail, 'signature' | 'smallPrint'> {
  return {
    signature: ['Adam', 'WorkedWith'],
    smallPrint: `We found your email address on ${f.source}. To remove your page and stop these emails, [click here](${f.removeLink}) or reply "remove". ${f.company.name}, registered in England and Wales, company number ${f.company.number}, ${f.company.office}. [Privacy policy](https://workedwith.co.uk/privacy).`,
  }
}

/** The copy for each step (seeded outreach v2 brief, section 7). No hyphens or dashes anywhere. */
export function outreachEmail(step: OutreachStep, f: OutreachFields): OutreachEmail {
  const body = ((): Pick<OutreachEmail, 'subject' | 'preheader' | 'paragraphs'> => {
    switch (step) {
      case 'day0':
        return {
          subject: `${f.business} now has a page on WorkedWith`,
          preheader: 'What it is, why it\'s there, and how to take it down.',
          paragraphs: [
            'Hi,',
            'You\'ve done the job, sent the invoice, and now you\'re chasing. Again. Every trade has had that client.',
            'I\'m Adam, and I built WorkedWith to sort that out. It puts your quotes, your invoices and client reviews in one place, so your clients have a reputation to protect too.',
            `I've added ${f.business} to our list of ${f.trade} trades in ${f.area}, using the details on ${f.source}. Here's your page: ${f.profileLink}. It says you're not on WorkedWith yet and have no reviews.`,
            'Claim it and you can:',
            [
              '• Send quotes from your phone. Clients accept in their own account, so the price is agreed in writing.',
              '• Get paid without chasing. Deposits, stage payments and automatic reminders. Clients pay by bank transfer straight to you, at no extra cost.',
              '• Review your clients too. You leave a review for every client once the job\'s done, and you can read what other trades have said about them before you quote. People are on their best behaviour when they know a review is coming.',
            ].join('\n'),
            'Every review comes from a real job that went through WorkedWith, so yours can\'t be faked, and neither can theirs.',
            f.founding
              ? `You're one of the first trades in Altrincham and Hale, so your first 3 months are free, not 30 days. No card needed, then £19.99 a month: ${f.claimLink}`
              : `It's free for 30 days, no card needed, then £19.99 a month: ${f.claimLink}`,
            'Not for you? No problem. One click removes the page and you won\'t hear from us again.',
          ],
        }
      case 'day2':
        return {
          subject: 'How a job runs on WorkedWith',
          preheader: 'Quote to paid, in five steps.',
          paragraphs: [
            'Hi,',
            'A quick follow up in case it\'s useful. This is how a job runs on WorkedWith:',
            [
              '1. You send the quote from your phone, with a deposit if you want one.',
              '2. Your client accepts it in their own account.',
              '3. Anything extra on site goes to them to approve before you do it.',
              '4. They pay by bank transfer, or by card if you\'ve switched that on, and get reminders if they\'re late.',
              '5. When the job\'s done, you review each other.',
            ].join('\n'),
            'It all sits in one record, so if a payment is ever questioned, the agreed quote, approvals and photos are right there.',
            `Your page is here when you want it: ${f.claimLink}`,
            'Any questions, just reply. I read every one.',
          ],
        }
      case 'day14':
        return {
          subject: 'Before you price your next job',
          preheader: 'We\'ve all had that client.',
          paragraphs: [
            'Hi,',
            'We\'ve all had one. The client who\'s lovely right up until the invoice goes in.',
            'On WorkedWith, clients have a reputation too. When you quote someone, you can see how they\'ve treated other trades: their reviews, how quickly they\'ve paid, and how many jobs they\'ve left unpaid.',
            'So you can ask for a bigger deposit, price it differently, or walk away before you\'ve bought a single thing.',
            `Records build up as jobs go through the platform, so the more trades in ${f.area} use it, the more you'll see.`,
            `Claim ${f.business}'s page and try it free for ${freePeriod(f)}: ${f.claimLink}`,
          ],
        }
      case 'day30':
        return {
          subject: 'The worst part of the job, sorted',
          preheader: 'Deposits, stage payments and reminders that send themselves.',
          paragraphs: [
            'Hi,',
            ...viewsLine(f),
            'Chasing money is the worst part of the job, so WorkedWith does it for you.',
            [
              '• Take a deposit to book the job in.',
              '• Split bigger jobs into stages your client approves as you go.',
              '• Late payments get reminders automatically, so no more awkward texts.',
              '• Clients pay by bank transfer straight to you, at no extra cost. Pay by bank and cards are there if you want them.',
            ].join('\n'),
            'Every stage is approved in the client\'s own account, so there\'s no "I never agreed to that".',
            ...(f.founding ? [foundingLine] : []),
            `Your page: ${f.claimLink}`,
          ],
        }
      case 'day60':
        return {
          subject: 'Reviews from real jobs only',
          preheader: `And a date for ${f.business}'s page.`,
          paragraphs: [
            'Hi,',
            ...viewsLine(f),
            'Anyone can collect five stars from friends and family. On WorkedWith, they can\'t.',
            'A review only exists if the job went through the platform, from quote to invoice. You and your client review each other once it\'s done, so what\'s on your page is proof, not padding.',
            `${f.business}'s page comes down on ${f.removesOn} unless you claim it. Claiming keeps it, and your first ${freePeriod(f)} are free: ${f.claimLink}`,
          ],
        }
      case 'day80':
        return {
          subject: `Last email about ${f.business}'s page`,
          preheader: `It comes down on ${f.removesOn}.`,
          paragraphs: [
            'Hi,',
            `This is the last time I'll email about this. ${f.business}'s page on WorkedWith comes down on ${f.removesOn}.`,
            `If you'd like to keep it, claiming takes about two minutes and the first ${freePeriod(f)} are free: ${f.claimLink}`,
            'If not, there\'s nothing to do. The page and your email address will be deleted, and we won\'t list you again.',
            'Thanks for reading these, and all the best with the work.',
          ],
        }
    }
  })()
  return { ...body, ...signature(f) }
}
