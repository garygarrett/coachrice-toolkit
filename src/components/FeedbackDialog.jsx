import { useState, useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { authFetch } from '../lib/authFetch'

// "Report a bug / give feedback" pop-up, opened from the "?" help menu.
// Sends the message, the kind, and the page the person was on (so the team can find the problem).
const C = { navy: 'var(--cr-ink)', gray: 'var(--cr-muted)', border: 'var(--cr-border)', soft: 'var(--cr-soft)', orange: 'var(--cr-orange)' }
const font = "'Montserrat', sans-serif"
const MAX = 3000

export default function FeedbackDialog({ onClose }) {
  const location = useLocation()
  const [kind, setKind] = useState('bug')
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const box = useRef(null)

  useEffect(() => { box.current?.focus() }, [])
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  async function send() {
    if (!message.trim() || sending) return
    setSending(true); setError('')
    try {
      const res = await authFetch('/api/user-actions?action=feedback-submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind, message, pagePath: location.pathname }),
      })
      const j = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(j.error || 'Your message could not be sent.')
      setSent(true)
    } catch (e) {
      setError(e.message || 'Your message could not be sent.')
    }
    setSending(false)
  }

  const radio = (id, label) => (
    <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: C.navy, fontWeight: 600, cursor: 'pointer' }}>
      <input type="radio" name="feedback-kind" checked={kind === id} onChange={() => setKind(id)} /> {label}
    </label>
  )
  const btn = (primary, disabled) => ({
    fontFamily: font, fontWeight: 700, fontSize: 13, padding: '10px 18px', borderRadius: 8,
    border: primary ? 'none' : `1px solid ${C.navy}`, background: primary ? C.navy : 'var(--cr-surface)', color: primary ? 'var(--cr-surface)' : C.navy,
    cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.5 : 1,
  })

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 2100, background: 'rgba(0,32,91,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, fontFamily: font }}>
      <div role="dialog" aria-modal="true" aria-labelledby="feedback-title" onClick={(e) => e.stopPropagation()}
        style={{ background: 'var(--cr-surface)', borderRadius: 14, padding: 24, width: '100%', maxWidth: 480, boxShadow: '0 12px 40px rgba(0,32,91,0.3)' }}>
        <h2 id="feedback-title" style={{ margin: '0 0 4px', fontSize: 18, color: C.navy }}>Report a bug or give feedback</h2>
        {sent ? (
          <>
            <p style={{ fontSize: 14, color: C.navy, lineHeight: 1.6, margin: '12px 0 18px' }}>Thank you. Your message went to the CoachRICE team.</p>
            <button style={btn(true)} onClick={onClose}>Close</button>
          </>
        ) : (
          <>
            <p style={{ fontSize: 12.5, color: C.gray, lineHeight: 1.5, margin: '0 0 14px' }}>
              Tell us what happened or what would make this tool better. We also record the page you are on ({location.pathname}).
            </p>
            <div style={{ display: 'flex', gap: 18, marginBottom: 12 }}>
              {radio('bug', 'Report a bug')}
              {radio('feedback', 'Give feedback')}
            </div>
            <textarea ref={box} value={message} maxLength={MAX} onChange={(e) => setMessage(e.target.value)}
              aria-label={kind === 'bug' ? 'What went wrong?' : 'Your feedback'}
              placeholder={kind === 'bug' ? 'What went wrong? What did you expect to happen?' : 'What would you like us to know?'}
              style={{ fontFamily: font, fontSize: 13, padding: '10px 12px', border: `1px solid ${C.border}`, borderRadius: 8, width: '100%', boxSizing: 'border-box', minHeight: 130, resize: 'vertical' }} />
            <div style={{ fontSize: 11.5, color: C.gray, marginTop: 6 }}>
              Please leave out participant and client names and any transcript text.
            </div>
            {error && <div role="alert" style={{ fontSize: 12.5, color: 'var(--cr-text-orange)', marginTop: 8 }}>{error}</div>}
            <div style={{ display: 'flex', gap: 8, marginTop: 14, justifyContent: 'flex-end' }}>
              <button style={btn(false)} onClick={onClose}>Cancel</button>
              <button style={btn(true, !message.trim() || sending)} disabled={!message.trim() || sending} onClick={send}>{sending ? 'Sending…' : 'Send'}</button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
