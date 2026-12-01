import logoImage from '../CoachRICE_White.png'
import { useLoginContent } from '../lib/loginContent'
import ThemeToggle from './ThemeToggle'

// The frame around every sign-in page (Workbench redesign, Dec 2026): a Doerr navy brand panel with the
// CoachRICE logo on the left, the form on the right. On narrow screens the brand panel sits on top.
// Colors are theme tokens, so dark mode works here too; the brand panel stays navy in both themes.
// Text on the brand panel comes from the editable sign-in text (Tool Configuration > Sign-in Pages)
// unless a page passes its own.

export default function AuthShell({ children, eyebrow, title, subtitle, wide = false }) {
  const t = useLoginContent()
  return (
    <div className="cr-shell" style={s.page}>
      <div style={{ ...s.frame, maxWidth: wide ? 1120 : 980 }}>
        <aside style={s.brand}>
          <svg style={s.sparkles} width="360" height="360" viewBox="0 0 340 340" aria-hidden="true">
            <path d="M250 20l12 78 78 12-78 12-12 78-12-78-78-12 78-12z" style={{ fill: '#69cce6' }} opacity="0.30" />
            <path d="M110 190l7 40 40 7-40 7-7 40-7-40-40-7 40-7z" style={{ fill: '#78b3e0' }} opacity="0.32" />
            <path d="M300 230l5 26 26 5-26 5-5 26-5-26-26-5 26-5z" style={{ fill: '#FFFFFF' }} opacity="0.22" />
          </svg>
          <img src={logoImage} alt="CoachRICE" style={s.logo} />
          <div style={s.brandBody}>
            <div style={s.eyebrow}>{eyebrow || t('login_eyebrow')}</div>
            <div style={s.title}>{title || t('login_header_label')}</div>
            <p style={s.sub}>{subtitle || 'Coach education and mentor coaching tools for the CoachRICE program.'}</p>
          </div>
          <div style={s.accent} aria-hidden="true">
            <span style={{ ...s.accentBar, background: '#69cce6' }} />
            <span style={{ ...s.accentBar, background: '#78b3e0' }} />
            <span style={{ ...s.accentBar, background: '#ff8200' }} />
            <span style={{ ...s.accentBar, background: '#c9d647' }} />
          </div>
        </aside>
        <main style={s.panel}>
          <div style={s.toggle}><ThemeToggle size={40} /></div>
          <div style={{ width: '100%', maxWidth: wide ? 560 : 420 }}>{children}</div>
        </main>
      </div>
    </div>
  )
}

const s = {
  page: {
    minHeight: '100vh', boxSizing: 'border-box', padding: '24px 16px', display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: 'var(--cr-page)', fontFamily: "'Montserrat', sans-serif", color: 'var(--cr-ink)',
  },
  frame: {
    width: '100%', display: 'flex', flexWrap: 'wrap', borderRadius: 28, overflow: 'hidden',
    background: 'var(--cr-surface)', boxShadow: '0 10px 40px var(--cr-shadow)',
  },
  brand: {
    flex: '1 1 340px', position: 'relative', overflow: 'hidden', boxSizing: 'border-box', minHeight: 260,
    padding: '40px 40px 36px', background: 'var(--cr-hero)', color: '#FFFFFF', display: 'flex', flexDirection: 'column', gap: 28,
  },
  sparkles: { position: 'absolute', right: -40, top: -40, pointerEvents: 'none' },
  logo: { position: 'relative', width: 92, height: 'auto', display: 'block' },
  brandBody: { position: 'relative', marginTop: 'auto' },
  eyebrow: { fontSize: 12, fontWeight: 600, letterSpacing: 2, textTransform: 'uppercase', color: '#69cce6' },
  title: { margin: '10px 0 0', fontSize: 32, lineHeight: 1.15, fontWeight: 700, letterSpacing: '-0.5px', color: '#FFFFFF' },
  sub: { margin: '12px 0 0', fontSize: 15, lineHeight: 1.6, fontWeight: 500, color: '#E3EAF7', maxWidth: 380 },
  accent: { position: 'relative', display: 'flex', gap: 6 },
  accentBar: { width: 36, height: 5, borderRadius: 3 },
  toggle: { position: 'absolute', top: 16, right: 16 },
  panel: {
    position: 'relative', flex: '1.25 1 420px', boxSizing: 'border-box', padding: '64px 40px 44px', display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: 'var(--cr-surface)',
  },
}
