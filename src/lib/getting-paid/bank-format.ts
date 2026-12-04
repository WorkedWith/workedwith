export function cleanSortCode(input: string): string | null {
  const d = input.replace(/\D/g, '')
  return /^\d{6}$/.test(d) ? d : null
}

export function cleanAccountNumber(input: string): string | null {
  const d = input.replace(/\D/g, '')
  return /^\d{8}$/.test(d) ? d : null
}

/** 123456 to 12 34 56 */
export function formatSortCode(sortCode: string): string {
  return sortCode.replace(/^(\d{2})(\d{2})(\d{2})$/, '$1 $2 $3')
}

/**
 * "adam groves" to "Adam Groves". Only when typed all in lower case: anything with capitals
 * (MR A GROVES, McDonald, Smith & Sons LTD) is left as the trade typed it.
 */
export function capitaliseName(input: string): string {
  const name = input.replace(/\s+/g, ' ').trim()
  if (name !== name.toLowerCase()) return name
  return name.replace(/(^|[\s\-'&(])([a-z])/g, (_, sep: string, c: string) => sep + c.toUpperCase())
}
