import type { QuoteDraftInput } from '@/lib/quotes/calc'
import type { LineKind } from '@/types/v42'

export type SectionProps = {
  q: QuoteDraftInput
  set: (patch: Partial<QuoteDraftInput>) => void
}

export type SavedItemOption = { id: string; description: string; pricePence: number; kind: LineKind; starred: boolean }
export type PastClientOption = { key: string; kind: 'person' | 'company'; name: string; companyName: string; mobile: string; email: string; jobAddress: string; jobPostcode: string }
export type PastQuoteOption = { id: string; title: string; clientName: string; totalPence: number }
