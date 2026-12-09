/** WorkedWith's company details for email footers, from Vercel. Null until all three are set. */
export function companyDetails(): { name: string; number: string; office: string } | null {
  const name = process.env.COMPANY_LEGAL_NAME?.trim()
  const number = process.env.COMPANY_NUMBER?.trim()
  const office = process.env.COMPANY_REGISTERED_OFFICE?.trim()
  return name && number && office ? { name, number, office } : null
}

/** "{name}, registered in England and Wales, company number {number}, {registered office}." */
export function companyLine(): string | null {
  const c = companyDetails()
  return c ? `${c.name}, registered in England and Wales, company number ${c.number}, ${c.office}.` : null
}
