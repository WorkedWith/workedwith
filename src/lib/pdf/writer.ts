import { PDFDocument, StandardFonts, degrees, rgb, type PDFFont, type PDFPage } from 'pdf-lib'

const NAVY = rgb(15 / 255, 31 / 255, 61 / 255)
const AMBER = rgb(245 / 255, 158 / 255, 11 / 255)
const LIGHT = rgb(0.965, 0.97, 0.975)
const AMBER_LIGHT = rgb(1, 0.973, 0.91)
const GREEN = rgb(0.1, 0.55, 0.25)
const GREY = rgb(0.42, 0.45, 0.5)
const A4: [number, number] = [595.28, 841.89]
const MARGIN = 48

/**
 * A small top to bottom PDF writer on pdf-lib (A4, Helvetica). Text is plain; WinAnsi can't print some
 * characters, so they are replaced. Used for invoices, credit notes, letters and the claim pack.
 */
export class PdfWriter {
  private doc!: PDFDocument
  private page!: PDFPage
  private font!: PDFFont
  private bold!: PDFFont
  private y = 0

  static async create(): Promise<PdfWriter> {
    const w = new PdfWriter()
    w.doc = await PDFDocument.create()
    w.font = await w.doc.embedFont(StandardFonts.Helvetica)
    w.bold = await w.doc.embedFont(StandardFonts.HelveticaBold)
    w.newPage()
    return w
  }

  pageCount(): number {
    return this.doc.getPageCount()
  }

  newPage(): void {
    this.page = this.doc.addPage(A4)
    this.y = A4[1] - MARGIN
  }

  private clean(s: string): string {
    return s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, ' ').replace(/[^\x20-\x7E£\n]/g, '')
  }

  private ensure(height: number): void {
    if (this.y - height < MARGIN + 30) this.newPage()
  }

  private wrap(text: string, size: number, width: number, font: PDFFont): string[] {
    const out: string[] = []
    for (const para of this.clean(text).split('\n')) {
      let line = ''
      for (const word of para.split(/\s+/)) {
        const next = line ? `${line} ${word}` : word
        if (font.widthOfTextAtSize(next, size) > width && line) {
          out.push(line)
          line = word
        } else line = next
      }
      out.push(line)
    }
    return out
  }

  text(t: string, opts: { size?: number; bold?: boolean; color?: 'navy' | 'grey' | 'black'; indent?: number; gap?: number } = {}): void {
    const size = opts.size ?? 10
    const font = opts.bold ? this.bold : this.font
    const x = MARGIN + (opts.indent ?? 0)
    const width = A4[0] - MARGIN - x
    const color = opts.color === 'navy' ? NAVY : opts.color === 'grey' ? GREY : rgb(0.1, 0.1, 0.1)
    for (const line of this.wrap(t, size, width, font)) {
      this.ensure(size + 4)
      this.page.drawText(line, { x, y: this.y - size, size, font, color })
      this.y -= size + 4
    }
    this.y -= opts.gap ?? 2
  }

  /** Two columns: label on the left, value right aligned. */
  row(label: string, value: string, opts: { bold?: boolean; size?: number } = {}): void {
    const size = opts.size ?? 10
    const font = opts.bold ? this.bold : this.font
    this.ensure(size + 6)
    const v = this.clean(value)
    const labelLines = this.wrap(label, size, A4[0] - 2 * MARGIN - 120, font)
    this.page.drawText(v, { x: A4[0] - MARGIN - font.widthOfTextAtSize(v, size), y: this.y - size, size, font })
    for (const l of labelLines) {
      this.ensure(size + 4)
      this.page.drawText(l, { x: MARGIN, y: this.y - size, size, font })
      this.y -= size + 4
    }
    this.y -= 2
  }

  rule(): void {
    this.ensure(10)
    this.page.drawLine({ start: { x: MARGIN, y: this.y - 4 }, end: { x: A4[0] - MARGIN, y: this.y - 4 }, thickness: 0.5, color: GREY })
    this.y -= 12
  }

  space(h = 8): void {
    this.y -= h
  }

  /** A photo, scaled to fit the width (max 220pt high). Unsupported formats are skipped. */
  async image(bytes: Uint8Array, kind: 'jpg' | 'png', caption?: string): Promise<void> {
    try {
      const img = kind === 'png' ? await this.doc.embedPng(bytes) : await this.doc.embedJpg(bytes)
      const maxW = A4[0] - 2 * MARGIN
      const scale = Math.min(maxW / img.width, 220 / img.height, 1)
      const w = img.width * scale
      const h = img.height * scale
      this.ensure(h + 20)
      this.page.drawImage(img, { x: MARGIN, y: this.y - h, width: w, height: h })
      this.y -= h + 4
      if (caption) this.text(caption, { size: 8, color: 'grey' })
    } catch {
      if (caption) this.text(`${caption} (photo could not be included)`, { size: 8, color: 'grey' })
    }
  }

  // ── Branded blocks (invoices and credit notes) ────────────────────────

  /** "WorkedWith" wordmark: "Worked" in navy (or white on dark), "With" in amber. */
  wordmark(x: number, y: number, size: number, onDark = false): number {
    const a = 'Worked'
    const b = 'With'
    this.page.drawText(a, { x, y, size, font: this.bold, color: onDark ? rgb(1, 1, 1) : NAVY })
    const wa = this.bold.widthOfTextAtSize(a, size)
    this.page.drawText(b, { x: x + wa, y, size, font: this.bold, color: AMBER })
    return wa + this.bold.widthOfTextAtSize(b, size)
  }

  /**
   * Navy header band across the top: the trade's name and details on the left, the document title,
   * its number and an optional status pill on the right.
   */
  header(p: { name: string; details: string[]; title: string; number: string }): void {
    const h = 104
    this.page.drawRectangle({ x: 0, y: A4[1] - h, width: A4[0], height: h, color: NAVY })
    this.page.drawRectangle({ x: 0, y: A4[1] - h - 4, width: A4[0], height: 4, color: AMBER })
    const name = this.clean(p.name)
    let size = 18
    while (size > 12 && this.bold.widthOfTextAtSize(name, size) > 300) size -= 1
    this.page.drawText(name, { x: MARGIN, y: A4[1] - 50, size, font: this.bold, color: rgb(1, 1, 1) })
    let y = A4[1] - 67
    for (const d of p.details.slice(0, 3)) {
      this.page.drawText(this.clean(d).slice(0, 70), { x: MARGIN, y, size: 9, font: this.font, color: rgb(0.8, 0.83, 0.88) })
      y -= 12
    }
    const title = this.clean(p.title)
    const tw = this.bold.widthOfTextAtSize(title, 12)
    this.page.drawText(title, { x: A4[0] - MARGIN - tw, y: A4[1] - 48, size: 12, font: this.bold, color: AMBER })
    const num = this.clean(p.number)
    this.page.drawText(num, { x: A4[0] - MARGIN - this.bold.widthOfTextAtSize(num, 14), y: A4[1] - 67, size: 14, font: this.bold, color: rgb(1, 1, 1) })
    this.y = A4[1] - h - 4 - 28
  }

  /** Two side by side blocks: free text on the left (Bill to), label and value rows on the right. */
  twoColumn(left: { title: string; lines: string[] }, right: [string, string][]): void {
    const top = this.y
    const half = (A4[0] - 2 * MARGIN) / 2
    this.page.drawText(this.clean(left.title).toUpperCase(), { x: MARGIN, y: top - 8, size: 8, font: this.bold, color: GREY })
    let ly = top - 24
    for (const l of left.lines) {
      for (const line of this.wrap(l, 10, half - 16, this.font)) {
        this.page.drawText(line, { x: MARGIN, y: ly, size: 10, font: this.font, color: rgb(0.1, 0.1, 0.1) })
        ly -= 14
      }
    }
    const rx = MARGIN + half + 8
    const rw = half - 8
    const rh = right.length * 18 + 16
    this.page.drawRectangle({ x: rx, y: top - rh, width: rw, height: rh, color: LIGHT })
    let ry = top - 20
    for (const [label, value] of right) {
      const v = this.clean(value)
      this.page.drawText(this.clean(label), { x: rx + 10, y: ry, size: 9, font: this.font, color: GREY })
      this.page.drawText(v, { x: rx + rw - 10 - this.bold.widthOfTextAtSize(v, 9.5), y: ry, size: 9.5, font: this.bold, color: NAVY })
      ry -= 18
    }
    this.y = Math.min(ly, top - rh) - 18
  }

  /** A table header bar: description on the left, amount on the right. */
  tableHeader(left: string, right: string): void {
    this.ensure(24)
    this.page.drawRectangle({ x: MARGIN, y: this.y - 20, width: A4[0] - 2 * MARGIN, height: 20, color: NAVY })
    this.page.drawText(this.clean(left), { x: MARGIN + 10, y: this.y - 14, size: 9, font: this.bold, color: rgb(1, 1, 1) })
    const r = this.clean(right)
    this.page.drawText(r, { x: A4[0] - MARGIN - 10 - this.bold.widthOfTextAtSize(r, 9), y: this.y - 14, size: 9, font: this.bold, color: rgb(1, 1, 1) })
    this.y -= 28
  }

  /** A table line with a hairline under it. */
  tableRow(label: string, value: string): void {
    const lines = this.wrap(label, 10, A4[0] - 2 * MARGIN - 140, this.font)
    this.ensure(lines.length * 14 + 10)
    const v = this.clean(value)
    this.page.drawText(v, { x: A4[0] - MARGIN - 10 - this.font.widthOfTextAtSize(v, 10), y: this.y - 10, size: 10, font: this.font, color: rgb(0.1, 0.1, 0.1) })
    for (const l of lines) {
      this.page.drawText(l, { x: MARGIN + 10, y: this.y - 10, size: 10, font: this.font, color: rgb(0.1, 0.1, 0.1) })
      this.y -= 14
    }
    this.page.drawLine({ start: { x: MARGIN, y: this.y - 2 }, end: { x: A4[0] - MARGIN, y: this.y - 2 }, thickness: 0.5, color: rgb(0.88, 0.89, 0.91) })
    this.y -= 10
  }

  /** Right hand totals: label and value, optionally as the highlighted final line. */
  total(label: string, value: string, opts: { strong?: boolean } = {}): void {
    const x = A4[0] - MARGIN - 230
    const size = opts.strong ? 12 : 10
    this.ensure(size + 14)
    if (opts.strong) this.page.drawRectangle({ x, y: this.y - size - 8, width: 230, height: size + 14, color: AMBER_LIGHT })
    const font = opts.strong ? this.bold : this.font
    const v = this.clean(value)
    this.page.drawText(this.clean(label), { x: x + 10, y: this.y - size - 1, size, font, color: opts.strong ? NAVY : GREY })
    this.page.drawText(v, { x: A4[0] - MARGIN - 10 - font.widthOfTextAtSize(v, size), y: this.y - size - 1, size, font, color: NAVY })
    this.y -= size + (opts.strong ? 18 : 8)
  }

  /** A tinted panel with a bold title and lines of text (How to pay, notes). */
  panel(title: string, lines: string[], tone: 'amber' | 'grey' = 'grey'): void {
    const width = A4[0] - 2 * MARGIN
    const wrapped = lines.flatMap(l => this.wrap(l, 9.5, width - 24, this.font))
    const h = 30 + wrapped.length * 13
    this.ensure(h + 8)
    this.page.drawRectangle({ x: MARGIN, y: this.y - h, width, height: h, color: tone === 'amber' ? AMBER_LIGHT : LIGHT })
    if (tone === 'amber') this.page.drawRectangle({ x: MARGIN, y: this.y - h, width: 3, height: h, color: AMBER })
    this.page.drawText(this.clean(title), { x: MARGIN + 12, y: this.y - 18, size: 10, font: this.bold, color: NAVY })
    let y = this.y - 34
    for (const l of wrapped) {
      this.page.drawText(l, { x: MARGIN + 12, y, size: 9.5, font: this.font, color: rgb(0.15, 0.15, 0.15) })
      y -= 13
    }
    this.y -= h + 12
  }

  /** Footer on every page: a hairline, the WorkedWith wordmark and a line of small print. */
  footer(note: string, fromPage = 0): void {
    for (const page of this.doc.getPages().slice(fromPage)) {
      const keep = this.page
      this.page = page
      page.drawLine({ start: { x: MARGIN, y: 54 }, end: { x: A4[0] - MARGIN, y: 54 }, thickness: 0.5, color: rgb(0.85, 0.86, 0.88) })
      const w = this.wordmark(MARGIN, 36, 11)
      const n = this.clean(note)
      page.drawText(n, { x: MARGIN + w + 10, y: 37, size: 7.5, font: this.font, color: GREY })
      const site = 'workedwith.co.uk'
      page.drawText(site, { x: A4[0] - MARGIN - this.font.widthOfTextAtSize(site, 8), y: 37, size: 8, font: this.font, color: NAVY })
      this.page = keep
    }
  }

  /** A green "PAID" stamp, slightly tilted, under the totals. */
  paidStamp(label: string, sub?: string): void {
    const t = this.clean(label)
    const size = 18
    const w = Math.max(this.bold.widthOfTextAtSize(t, size), sub ? this.font.widthOfTextAtSize(this.clean(sub), 8) : 0) + 24
    const h = sub ? 42 : 30
    this.ensure(h + 16)
    const x = A4[0] - MARGIN - w - 10
    const y = this.y - h - 4
    const tilt = degrees(-6)
    this.page.drawRectangle({ x, y, width: w, height: h, borderColor: GREEN, borderWidth: 2, opacity: 0, borderOpacity: 0.85, rotate: tilt })
    this.page.drawText(t, { x: x + 12, y: y + h - size - 6, size, font: this.bold, color: GREEN, opacity: 0.9, rotate: tilt })
    if (sub) this.page.drawText(this.clean(sub), { x: x + 13, y: y + 8, size: 8, font: this.font, color: GREEN, opacity: 0.9, rotate: tilt })
    this.y -= h + 18
  }

  /** A table with several columns; the first column wraps, the rest are right aligned. */
  grid(cols: { label: string; width: number }[], rows: string[][], opts: { boldLast?: boolean } = {}): void {
    const total = A4[0] - 2 * MARGIN
    const widths = cols.map(c => c.width * total)
    const xs = widths.reduce<number[]>((acc, w, i) => [...acc, i === 0 ? MARGIN : acc[i - 1] + widths[i - 1]], [])
    this.ensure(24)
    this.page.drawRectangle({ x: MARGIN, y: this.y - 20, width: total, height: 20, color: NAVY })
    cols.forEach((c, i) => {
      const l = this.clean(c.label)
      const tx = i === 0 ? xs[i] + 8 : xs[i] + widths[i] - 8 - this.bold.widthOfTextAtSize(l, 8.5)
      this.page.drawText(l, { x: tx, y: this.y - 14, size: 8.5, font: this.bold, color: rgb(1, 1, 1) })
    })
    this.y -= 28
    rows.forEach((r, ri) => {
      const font = opts.boldLast && ri === rows.length - 1 ? this.bold : this.font
      const first = this.wrap(r[0], 9.5, widths[0] - 16, font)
      this.ensure(first.length * 13 + 10)
      if (opts.boldLast && ri === rows.length - 1) this.page.drawRectangle({ x: MARGIN, y: this.y - first.length * 13 - 4, width: total, height: first.length * 13 + 10, color: AMBER_LIGHT })
      r.slice(1).forEach((v, i) => {
        const val = this.clean(v)
        this.page.drawText(val, { x: xs[i + 1] + widths[i + 1] - 8 - font.widthOfTextAtSize(val, 9.5), y: this.y - 9.5, size: 9.5, font, color: rgb(0.1, 0.1, 0.1) })
      })
      for (const l of first) {
        this.page.drawText(l, { x: xs[0] + 8, y: this.y - 9.5, size: 9.5, font, color: rgb(0.1, 0.1, 0.1) })
        this.y -= 13
      }
      this.page.drawLine({ start: { x: MARGIN, y: this.y - 2 }, end: { x: A4[0] - MARGIN, y: this.y - 2 }, thickness: 0.5, color: rgb(0.88, 0.89, 0.91) })
      this.y -= 10
    })
  }

  stamp(label: string): void {
    this.page.drawText(this.clean(label), { x: A4[0] - MARGIN - 140, y: A4[1] - MARGIN - 30, size: 22, font: this.bold, color: rgb(0.1, 0.55, 0.25), opacity: 0.8 })
  }

  async bytes(): Promise<Uint8Array> {
    return this.doc.save()
  }

  /** Copy all pages of other PDFs onto the end (bundles and the claim pack). */
  static async merge(parts: Uint8Array[]): Promise<Uint8Array> {
    const out = await PDFDocument.create()
    for (const p of parts) {
      const src = await PDFDocument.load(p)
      const pages = await out.copyPages(src, src.getPageIndices())
      pages.forEach(pg => out.addPage(pg))
    }
    return out.save()
  }
}
