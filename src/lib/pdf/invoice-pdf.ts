import { PdfWriter } from './writer'
import { ukDate } from '@/lib/email/format'
import { formatPenceExact } from '@/lib/money'
import { formatSortCode } from '@/lib/getting-paid/bank-format'
import { paidLine, type InvoiceDoc } from '@/lib/invoices/document'
import type { CreditNote } from '@/types/v42'

const date = (iso: string) => ukDate(iso, { year: true })

/** Invoice PDF, branded: navy header, details box, table, totals, how to pay and a WorkedWith footer. Meets the HMRC VAT invoice fields when the trade is VAT registered (PRD 11). */
export async function renderInvoicePdf(d: InvoiceDoc, w?: PdfWriter): Promise<PdfWriter> {
  const pdf = w ?? (await PdfWriter.create())
  if (w) pdf.newPage()
  const first = pdf.pageCount() - 1
  const inv = d.invoice
  const isDeposit = inv.approval_basis === 'deposit'
  const credited = d.credits.reduce((s, c) => s + c.amount_pence, 0)
  const balance = Math.max(0, inv.total_pence - inv.amount_paid_pence - credited)
  const paid = inv.status === 'paid' || balance === 0

  pdf.header({
    name: d.trade.name,
    details: [d.trade.address, d.trade.email, d.trade.vatNumber ? `VAT number ${d.trade.vatNumber}` : null].filter((x): x is string => !!x),
    title: isDeposit ? 'DEPOSIT INVOICE' : 'INVOICE',
    number: inv.invoice_number,
  })
  pdf.twoColumn(
    { title: 'Bill to', lines: [d.client.company ? `${d.client.company}, for the attention of ${d.client.name}` : d.client.name, ...(d.client.jobAddress ? [d.client.jobAddress] : [])] },
    [['Invoice date (tax point)', date(inv.issued_at)], ['Due by', date(inv.due_at)], ['Payment reference', inv.invoice_number]],
  )
  pdf.text(d.jobTitle, { size: 12, bold: true, color: 'navy', gap: 4 })
  if (d.requestedByTrade) pdf.text('Payment requested by the trade. Not approved by the client.', { bold: true, gap: 6 })
  pdf.tableHeader('Description', 'Amount')
  for (const l of d.lines) pdf.tableRow(l.description, formatPenceExact(l.amountPence))
  pdf.space(4)
  if (inv.vat_pence > 0) {
    pdf.total('Total excluding VAT', formatPenceExact(inv.net_pence))
    pdf.total('VAT at 20%', formatPenceExact(inv.vat_pence))
  }
  pdf.total('Total', formatPenceExact(inv.total_pence))
  if (inv.amount_paid_pence > 0 && !paid) pdf.total('Paid so far', formatPenceExact(inv.amount_paid_pence))
  if (credited > 0) pdf.total('Credited', formatPenceExact(credited))
  pdf.total(paid ? 'Paid in full' : 'Balance due', formatPenceExact(paid ? inv.amount_paid_pence : balance), { strong: true })
  pdf.space(8)
  if (paid) pdf.paidStamp('PAID', date(inv.paid_at ?? inv.issued_at))
  if (d.payments.length > 0) pdf.panel('Payments received', d.payments.map(p => `${formatPenceExact(p.amount_pence)} on ${paidLine(p)}`))
  if (d.payee && !paid) {
    pdf.panel('How to pay', [
      `Bank transfer to ${d.payee.accountName}`,
      `Sort code ${formatSortCode(d.payee.sortCode)}   Account number ${d.payee.accountNumber}`,
      `Reference ${inv.invoice_number} (please use this so your payment is matched)`,
      `Or view and pay online: ${d.url}`,
    ], 'amber')
  }
  pdf.footer('Sent via WorkedWith. WorkedWith never holds your money: you pay the trade directly.', first)
  return pdf
}

export async function renderCreditNotePdf(cn: CreditNote, d: InvoiceDoc, w?: PdfWriter): Promise<PdfWriter> {
  const pdf = w ?? (await PdfWriter.create())
  if (w) pdf.newPage()
  const first = pdf.pageCount() - 1
  pdf.header({
    name: d.trade.name,
    details: [d.trade.address, d.trade.vatNumber ? `VAT number ${d.trade.vatNumber}` : null].filter((x): x is string => !!x),
    title: 'CREDIT NOTE',
    number: cn.credit_note_number,
  })
  pdf.twoColumn(
    { title: 'Issued to', lines: [d.client.company ? `${d.client.company}, for the attention of ${d.client.name}` : d.client.name] },
    [['Date', date(cn.issued_at)], ['Against invoice', d.invoice.invoice_number]],
  )
  pdf.tableHeader('Reason', 'Amount')
  pdf.tableRow(cn.reason, formatPenceExact(cn.amount_pence))
  pdf.space(4)
  if (cn.vat_pence > 0) {
    pdf.total('Excluding VAT', formatPenceExact(cn.net_pence))
    pdf.total('VAT at 20%', formatPenceExact(cn.vat_pence))
  }
  pdf.total('Total credited', formatPenceExact(cn.amount_pence), { strong: true })
  pdf.footer('Sent via WorkedWith.', first)
  return pdf
}

/**
 * One page for a whole job (or a set of invoices): every invoice as a line with its own number, date,
 * amount and status, then the totals. Each invoice still exists on its own; this is the summary.
 */
export async function renderInvoiceStatementPdf(docs: InvoiceDoc[], title: string): Promise<PdfWriter> {
  const pdf = await PdfWriter.create()
  const first = docs[0]
  const sameTrade = docs.every(d => d.trade.name === first.trade.name)
  const sameJob = docs.every(d => d.jobTitle === first.jobTitle)
  pdf.header({
    name: sameTrade ? first.trade.name : 'Your invoices',
    details: sameTrade ? [first.trade.address, first.trade.email, first.trade.vatNumber ? `VAT number ${first.trade.vatNumber}` : null].filter((x): x is string => !!x) : [],
    title: 'STATEMENT',
    number: title,
  })
  pdf.twoColumn(
    { title: 'For', lines: [first.client.company ? `${first.client.company}, for the attention of ${first.client.name}` : first.client.name, ...(sameJob && first.client.jobAddress ? [first.client.jobAddress] : [])] },
    [['Date', date(new Date().toISOString())], ['Invoices', String(docs.length)]],
  )
  if (sameJob) pdf.text(first.jobTitle, { size: 12, bold: true, color: 'navy', gap: 6 })
  let total = 0
  let paidSum = 0
  const rows = docs.map(d => {
    const inv = d.invoice
    const credited = d.credits.reduce((s, c) => s + c.amount_pence, 0)
    const bal = Math.max(0, inv.total_pence - inv.amount_paid_pence - credited)
    total += inv.total_pence - credited
    paidSum += inv.amount_paid_pence
    const what = d.lines.map(l => l.description).join(', ')
    return [`${inv.invoice_number}  ${sameJob ? what : `${d.jobTitle}: ${what}`}`, date(inv.issued_at), formatPenceExact(inv.total_pence), bal === 0 ? 'Paid' : `${formatPenceExact(bal)} due`]
  })
  pdf.grid([{ label: 'Invoice', width: 0.46 }, { label: 'Date', width: 0.2 }, { label: 'Amount', width: 0.16 }, { label: 'Status', width: 0.18 }], rows)
  pdf.space(4)
  pdf.total('Total invoiced', formatPenceExact(total))
  pdf.total('Paid', formatPenceExact(paidSum))
  const left = Math.max(0, total - paidSum)
  pdf.total(left === 0 ? 'All paid' : 'Left to pay', formatPenceExact(left), { strong: true })
  pdf.space(8)
  if (left === 0) pdf.paidStamp('PAID IN FULL')
  const payee = docs.find(d => d.payee)?.payee
  if (payee && left > 0 && sameTrade) {
    pdf.panel('How to pay', [
      `Bank transfer to ${payee.accountName}`,
      `Sort code ${formatSortCode(payee.sortCode)}   Account number ${payee.accountNumber}`,
      'Use the invoice number of each invoice you pay as the reference.',
    ], 'amber')
  }
  pdf.footer('Sent via WorkedWith. WorkedWith never holds your money: you pay the trade directly.')
  return pdf
}
