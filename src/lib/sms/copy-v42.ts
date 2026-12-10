// Texts, in the one WorkedWith voice. One way and about the client's own job, so no opt out line.
// The business name comes first and the link last. Plain GSM characters only (straight apostrophes),
// so each text stays one segment where it can and never goes past two. No dashes.

export const smsQuoteSent = (business: string, link: string, updated: boolean) =>
  updated
    ? `${business} has updated your quote. Have a look and accept it again if you're happy: ${link}`
    : `${business} has sent you a quote. See it and accept, ask for changes or say no: ${link}`

export const smsQuoteNudge = (business: string, link: string) => `${business}: your quote is still waiting for you. See it here: ${link}`

export const smsDepositDue = (business: string, link: string) => `${business}: thanks for accepting. Pay the deposit to book the job in: ${link}`

export const smsStartProposed = (business: string, date: string, link: string) => `${business} can start on ${date}. Confirm it or suggest another date: ${link}`
export const smsConsentRequested = (business: string, link: string) => `${business} would like to start within your 14 day cancellation period. It's your choice: ${link}`

export const smsInvoiceIssued = (business: string, number: string, link: string) => `${business}: invoice ${number} is ready. Pay by bank transfer, details here: ${link}`
export const smsStageDone = (business: string, stage: string, link: string) => `${business} has finished the ${stage} stage. Check it and approve it, or raise an issue: ${link}`
export const smsJobDone = (business: string, title: string, link: string) => `${business} has finished ${title}. Check it and approve it, or raise an issue: ${link}`
export const smsApprovalReminder = (business: string, stage: string, link: string) => `${business} is waiting for you to check ${stage}: ${link}`
export const smsPaymentRequested = (business: string, stage: string, link: string) => `${business} has asked to be paid for ${stage}, without your approval. Details: ${link}`

export const smsVariation = (business: string, link: string) => `${business} has sent a change to your job. Approve it before the work is done: ${link}`

export const smsChase = (business: string, step: string, number: string, link: string) => ({
  heads_up: `${business}: invoice ${number} is due soon. Details: ${link}`,
  due_today: `${business}: invoice ${number} is due today. Details: ${link}`,
  late_1: `${business}: invoice ${number} is overdue. Please pay it now: ${link}`,
  late_2: `${business}: invoice ${number} is a week overdue. Please pay it now: ${link}`,
  final: `${business}: final reminder, invoice ${number} is 14 days overdue. Please pay within 7 days: ${link}`,
}[step] ?? `${business}: invoice ${number}. Details: ${link}`)

export const smsChargeback = (link: string) => `WorkedWith: a client has disputed a card payment. Check the evidence and send it: ${link}`
