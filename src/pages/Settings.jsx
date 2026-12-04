import { useState, useEffect } from 'react'
import Layout from '../components/Layout'
import { useAuth } from '../context/AuthContext'
import { authFetch } from '../lib/authFetch'
import { getTheme, setTheme } from '../lib/theme'
import { nameParts } from '../lib/names'
import GuidedTour from '../components/GuidedTour'
import { usePageTour } from '../lib/helpTour'
import { SETTINGS_TOUR } from '../lib/tourSteps'

// Settings (opened from the name in the top right). Every signed-in account can change its own
// name, email, and password (email and password need the current password), and pick light or dark mode.
// Server action: account-update in api/user-actions.js.

const C = { navy: 'var(--cr-ink)', border: 'var(--cr-border)', muted: 'var(--cr-muted)', white: 'var(--cr-surface)', soft: 'var(--cr-soft)', red: 'var(--cr-error)', green: 'var(--cr-text-lime)' }
const card = { background: C.white, border: `1px solid ${C.border}`, borderRadius: 20, padding: '22px 24px' }
const h2 = { margin: 0, fontSize: 18, fontWeight: 700, color: C.navy }
const sub = { margin: '6px 0 0', fontSize: 13, lineHeight: 1.5, color: C.muted }
const label = { display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600, color: C.navy, flex: '1 1 240px' }
const input = { height: 44, borderRadius: 10, border: '1px solid var(--cr-border-strong)', padding: '0 14px', fontSize: 14, color: C.navy, fontFamily: 'inherit', background: C.white }
const btn = (primary, disabled) => ({
  height: 44, padding: '0 20px', borderRadius: 10, fontFamily: 'inherit', fontSize: 14, fontWeight: 700, cursor: disabled ? 'default' : 'pointer',
  border: `2px solid ${C.navy}`, background: primary ? C.navy : C.white, color: primary ? C.white : C.navy, opacity: disabled ? 0.55 : 1,
})

function Status({ msg }) {
  if (!msg) return null
  return <p role="status" style={{ margin: '12px 0 0', fontSize: 13, fontWeight: 600, color: msg.ok ? C.green : C.red }}>{msg.text}</p>
}

export default function Settings() {
  const { profile, user, updateProfile } = useAuth()
  const [first, setFirst] = useState('')
  const [last, setLast] = useState('')
  const [email, setEmail] = useState('')
  const [emailPw, setEmailPw] = useState('')
  const [curPw, setCurPw] = useState('')
  const [newPw, setNewPw] = useState('')
  const [newPw2, setNewPw2] = useState('')
  const [busy, setBusy] = useState('')
  const [msg, setMsg] = useState({})
  const [theme, setThemeState] = useState(getTheme)

  // First / last come from users.first_name / last_name; older accounts only have a full name, split at the first space.
  useEffect(() => {
    const n = nameParts(profile)
    setFirst(n.first); setLast(n.last)
  }, [profile?.full_name, profile?.first_name, profile?.last_name])
  const fullName = [first.trim(), last.trim()].join(' ').trim()
  const currentEmail = profile?.email || user?.email || ''

  async function send(kind, body) {
    setBusy(kind)
    setMsg((m) => ({ ...m, [kind]: null }))
    try {
      const res = await authFetch('/api/user-actions?action=account-update', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      })
      const j = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(j.error || 'Something went wrong. Please try again.')
      return j
    } catch (e) {
      setMsg((m) => ({ ...m, [kind]: { ok: false, text: e.message } }))
      return null
    } finally { setBusy('') }
  }

  async function saveName(e) {
    e.preventDefault()
    const j = await send('name', { firstName: first, lastName: last })
    if (j) { updateProfile({ full_name: fullName, first_name: first.trim(), last_name: last.trim() }); setMsg((m) => ({ ...m, name: { ok: true, text: 'Your name was saved.' } })) }
  }
  async function saveEmail(e) {
    e.preventDefault()
    const j = await send('email', { newEmail: email, currentPassword: emailPw })
    if (j) {
      if (j.email) updateProfile({ email: j.email })
      setEmail(''); setEmailPw('')
      setMsg((m) => ({ ...m, email: { ok: true, text: 'Your email was changed. Use the new address the next time you sign in.' } }))
    }
  }
  async function savePassword(e) {
    e.preventDefault()
    if (newPw !== newPw2) { setMsg((m) => ({ ...m, pw: { ok: false, text: 'The two new passwords do not match.' } })); return }
    const j = await send('pw', { newPassword: newPw, currentPassword: curPw })
    if (j) { setCurPw(''); setNewPw(''); setNewPw2(''); setMsg((m) => ({ ...m, pw: { ok: true, text: 'Your password was changed.' } })) }
  }
  const pickTheme = (t) => { setTheme(t); setThemeState(t) }

  // Guided tour of this page: opened from the "?" menu > Tour.
  const [tour, setTour] = useState(false)
  usePageTour(() => setTour(true), tour)

  return (
    <Layout active="settings" pageTitle="Settings" themed>
      {tour && <GuidedTour steps={SETTINGS_TOUR} onClose={() => setTour(false)} />}
      <div style={{ maxWidth: 820, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <section data-tour="settings-name" style={card}>
          <h2 style={h2}>Your name</h2>
          <p style={sub}>Your first name is used in the greeting on Home. Your full name fills in &ldquo;Mentor Coach Name&rdquo; on new forms and shows in the top right.</p>
          <form onSubmit={saveName} style={{ marginTop: 16, display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-end' }}>
            <label style={label}>First name
              <input style={input} value={first} onChange={(e) => setFirst(e.target.value)} autoComplete="given-name" maxLength={60} required />
            </label>
            <label style={label}>Last name
              <input style={input} value={last} onChange={(e) => setLast(e.target.value)} autoComplete="family-name" maxLength={60} />
            </label>
            <button type="submit" style={btn(true, busy === 'name' || !first.trim())}
              disabled={busy === 'name' || !first.trim()}>{busy === 'name' ? 'Saving…' : 'Save name'}</button>
          </form>
          <Status msg={msg.name} />
        </section>

        <section data-tour="settings-email" style={card}>
          <h2 style={h2}>Email</h2>
          <p style={sub}>You sign in with <strong style={{ color: C.navy }}>{currentEmail}</strong>. To change it, enter the new address and your current password.</p>
          <form onSubmit={saveEmail} style={{ marginTop: 16, display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-end' }}>
            <label style={label}>New email
              <input style={input} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
            </label>
            <label style={label}>Current password
              <input style={input} type="password" value={emailPw} onChange={(e) => setEmailPw(e.target.value)} autoComplete="current-password" required />
            </label>
            <button type="submit" style={btn(true, busy === 'email' || !email || !emailPw)} disabled={busy === 'email' || !email || !emailPw}>{busy === 'email' ? 'Saving…' : 'Change email'}</button>
          </form>
          <Status msg={msg.email} />
        </section>

        <section data-tour="settings-password" style={card}>
          <h2 style={h2}>Password</h2>
          <p style={sub}>Enter your current password, then your new one twice. Use at least 8 characters.</p>
          <form onSubmit={savePassword} style={{ marginTop: 16, display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-end' }}>
            <label style={label}>Current password
              <input style={input} type="password" value={curPw} onChange={(e) => setCurPw(e.target.value)} autoComplete="current-password" required />
            </label>
            <label style={label}>New password
              <input style={input} type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} autoComplete="new-password" minLength={8} required />
            </label>
            <label style={label}>New password again
              <input style={input} type="password" value={newPw2} onChange={(e) => setNewPw2(e.target.value)} autoComplete="new-password" minLength={8} required />
            </label>
            <button type="submit" style={btn(true, busy === 'pw' || !curPw || newPw.length < 8 || !newPw2)} disabled={busy === 'pw' || !curPw || newPw.length < 8 || !newPw2}>{busy === 'pw' ? 'Saving…' : 'Change password'}</button>
          </form>
          <Status msg={msg.pw} />
        </section>

        <section data-tour="settings-theme" style={card}>
          <h2 style={h2}>Appearance</h2>
          <p style={sub}>Choose light or dark mode for this browser. You can also switch with the moon and sun button at the top.</p>
          <div role="radiogroup" aria-label="Appearance" style={{ marginTop: 16, display: 'flex', gap: 6, background: C.soft, borderRadius: 12, padding: 5, width: 'fit-content' }}>
            {[['light', 'Light'], ['dark', 'Dark']].map(([id, text]) => (
              <button key={id} type="button" role="radio" aria-checked={theme === id} onClick={() => pickTheme(id)}
                style={{ height: 40, padding: '0 22px', border: 0, borderRadius: 9, fontFamily: 'inherit', fontSize: 14, fontWeight: 700, cursor: 'pointer',
                  background: theme === id ? C.white : 'transparent', color: theme === id ? C.navy : C.muted, boxShadow: theme === id ? '0 1px 4px rgba(0,32,91,0.15)' : 'none' }}>
                {text}
              </button>
            ))}
          </div>
        </section>
      </div>
    </Layout>
  )
}
