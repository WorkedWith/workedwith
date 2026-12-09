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
  const claim = `Claim your page: ${f.claimLink}`
  const price = f.founding
    ? 'You\'re one of the first trades in Altrincham and Hale, so your first 3 months are free. No card needed, then £19.99 a month.'
    : 'It\'s free for 30 days, no card needed, then £19.99 a month.'
  const body = ((): Pick<OutreachEmail, 'subject' | 'preheader' | 'heading' | 'paragraphs'> => {
    switch (step) {
      case 'day0':
        return {
          subject: `${f.business} is now on WorkedWith`,
          preheader: 'What it is, why it\'s there, and how to take it down.',
          heading: `${f.business} is now on WorkedWith`,
          paragraphs: [
            `I've added ${f.business} to WorkedWith's list of ${f.trade} trades in ${f.area}, using the details on ${f.source}. It shows you haven't claimed it yet.`,
            'WorkedWith is where trades send quotes, get paid without the arguments and leave reviews for clients, so clients have a reputation to protect too.',
            price,
            claim,
            'There\'s a short video on the page showing how it works.',
            'Not for you? Reply "remove" and the page comes down.',
          ],
        }
      case 'day2':
        return {
          subject: 'How a job runs on WorkedWith',
          preheader: 'Quote to paid, in five steps.',
          heading: 'How a job runs on WorkedWith',
          paragraphs: [
            'Here\'s the whole thing in five steps:',
            [
              '1. You send the quote from your phone, with a deposit if you want one.',
              '2. Your client accepts it in their own account.',
              '3. Anything extra goes to them to approve before you do it.',
              '4. They pay by bank transfer, and get reminders if they\'re late.',
              '5. When the job\'s done, you review each other.',
            ].join('\n'),
            claim,
            `Prefer to watch? [Here's the 58 second video](${f.claimLink}#video).`,
            'Any questions, just reply. I read every one.',
          ],
        }
      case 'day14':
        return {
          subject: 'Before you price your next job',
          preheader: 'We\'ve all had that client.',
          heading: 'Know your client before you quote',
          paragraphs: [
            'We\'ve all had one: the client who\'s lovely right up until the invoice goes in.',
            'On WorkedWith, clients have a reputation too. Before you quote, you can see how they\'ve treated other trades: their reviews, how quickly they\'ve paid, and how many jobs they\'ve left unpaid.',
            'So you can ask for a bigger deposit, or walk away before you\'ve bought a thing.',
            `Try it free for ${freePeriod(f)}, no card needed.`,
            claim,
          ],
        }
      case 'day30':
        return {
          subject: 'The worst part of the job, sorted',
          preheader: 'Deposits, stage payments and reminders that send themselves.',
          heading: 'Stop chasing payments',
          paragraphs: [
            ...viewsLine(f),
            'Chasing money is the worst part of the job, so WorkedWith does it for you.',
            [
              '• Take a deposit to book the job in.',
              '• Split bigger jobs into stages your client approves as you go.',
              '• Late payments get reminders automatically.',
              '• Clients pay by bank transfer straight to you, at no extra cost.',
            ].join('\n'),
            ...(f.founding ? [foundingLine] : []),
            claim,
          ],
        }
      case 'day60':
        return {
          subject: 'Reviews from real jobs only',
          preheader: `And a date for ${f.business}'s page.`,
          heading: 'Reviews that can\'t be faked',
          paragraphs: [
            ...viewsLine(f),
            'Anyone can collect five stars from friends and family. On WorkedWith, they can\'t. A review only exists if the job went through the platform, and you and your client review each other once it\'s done.',
            `${f.business}'s page comes down on ${f.removesOn} unless you claim it. Your first ${freePeriod(f)} are free, no card needed.`,
            claim,
          ],
        }
      case 'day80':
        return {
          subject: `Last email about ${f.business}'s page`,
          preheader: `It comes down on ${f.removesOn}.`,
          heading: `${f.business}'s page comes down on ${f.removesOn}`,
          paragraphs: [
            'This is the last time I\'ll email about this.',
            `If you'd like to keep the page, claiming takes about two minutes and your first ${freePeriod(f)} are free.`,
            claim,
            'If not, there\'s nothing to do. The page and your email address will be deleted, and we won\'t list you again.',
            'Thanks for reading, and all the best with the work.',
          ],
        }
    }
  })()
  return { ...body, ...signature(f) }
}
