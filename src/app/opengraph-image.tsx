import { ImageResponse } from 'next/og'

export const runtime = 'edge'
export const alt = 'WorkedWith: every job agreed, every job paid'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

/** The picture shown when a WorkedWith link is shared (WhatsApp, Facebook, iMessage and so on). */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
          background: '#0F1F3D', color: '#FFFFFF', padding: '72px 80px', fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', fontSize: 44, fontWeight: 700 }}>
          Worked<span style={{ color: '#F59E0B' }}>With</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 84, fontWeight: 700, lineHeight: 1.05 }}>Every job agreed.</div>
          <div style={{ fontSize: 84, fontWeight: 700, lineHeight: 1.05, color: '#F59E0B' }}>Every job paid.</div>
          <div style={{ marginTop: 32, fontSize: 34, color: 'rgba(255,255,255,0.75)', maxWidth: 940, lineHeight: 1.35 }}>
            Quotes, invoices and payments for UK trades, where your clients build a reputation too.
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 28, color: 'rgba(255,255,255,0.6)' }}>
          <span>workedwith.co.uk</span>
          <span>Always free for clients</span>
        </div>
      </div>
    ),
    size,
  )
}
