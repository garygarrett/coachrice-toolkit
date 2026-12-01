import { useEffect, useState } from 'react'
import { getTheme, setTheme } from '../lib/theme'

// Round moon / sun button that switches light and dark mode (saved per browser, see src/lib/theme.js).
// onDark: the button sits on the navy brand panel, so it is drawn in white.
export default function ThemeToggle({ onDark = false, size = 44 }) {
  const [theme, setThemeState] = useState(getTheme)
  useEffect(() => {
    const sync = () => setThemeState(getTheme())
    window.addEventListener('coachrice:theme', sync)
    return () => window.removeEventListener('coachrice:theme', sync)
  }, [])
  const dark = theme === 'dark'
  const color = onDark ? '#FFFFFF' : 'var(--cr-ink)'
  return (
    <button
      type="button"
      className="cr-theme-toggle"
      onClick={() => setTheme(dark ? 'light' : 'dark')}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={dark ? 'Light mode' : 'Dark mode'}
      style={{
        width: size, height: size, borderRadius: '50%', padding: 0, cursor: 'pointer', flexShrink: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center', color,
        border: onDark ? '1px solid rgba(255,255,255,0.35)' : '1px solid var(--cr-border-strong)',
        background: onDark ? 'rgba(255,255,255,0.08)' : 'var(--cr-surface)',
      }}
    >
      {dark
        ? <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
        : <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></svg>}
    </button>
  )
}
