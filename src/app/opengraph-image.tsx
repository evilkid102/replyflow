import { ImageResponse } from 'next/og'

export const alt = 'ReplyFlow: the calm shared inbox with AI included'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: 72,
        background:
          'radial-gradient(60% 70% at 85% 10%, rgba(232,85,58,0.45), transparent 70%), #0e0d0c',
        color: '#fafaf9',
        fontFamily: 'serif',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          fontFamily: 'sans-serif',
          fontSize: 34,
          fontWeight: 700,
        }}
      >
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: 16,
            background: '#e8553a',
            display: 'flex',
          }}
        />
        ReplyFlow
      </div>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <div style={{ fontSize: 84, lineHeight: 1.02, letterSpacing: -2 }}>Customer support</div>
        <div
          style={{ fontSize: 84, lineHeight: 1.02, letterSpacing: -2, display: 'flex', gap: 22 }}
        >
          that feels <span style={{ color: '#ffa184', fontStyle: 'italic' }}>calm.</span>
        </div>
      </div>
      <div style={{ fontFamily: 'sans-serif', fontSize: 28, color: '#a8a29e' }}>
        Shared inbox · AI drafts from your policies · Flat team pricing
      </div>
    </div>,
    size,
  )
}
