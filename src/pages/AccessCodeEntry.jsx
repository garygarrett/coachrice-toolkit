import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLoginContent } from '../lib/loginContent'
import AuthShell from '../components/AuthShell'

export default function AccessCodeEntry() {
  const navigate = useNavigate()
  const t = useLoginContent()
  const [code, setCode] = useState('')
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    if (!code.trim()) return
    setError(null)
    setSubmitting(true)

    try {
      const res = await fetch(`/api/access-codes?action=verify&code=${encodeURIComponent(code.trim())}`)
      const data = await res.json()

      if (data.valid) {
        sessionStorage.setItem('coachrice_access', 'granted')
        sessionStorage.setItem('coachrice_access_label', data.label || 'Guest')
        sessionStorage.setItem('coachrice_access_role', 'student')
        // Keep the code (not an API key) so the server can re-check it on each AI request
        sessionStorage.setItem('coachrice_access_code', code.trim())
        if (data.systemPrompt) sessionStorage.setItem('coachrice_system_prompt', data.systemPrompt)
        navigate('/access/transcript', { replace: true })
      } else {
        setError(
          data.reason === 'expired' ? 'That access code has expired. Please ask for a new one.'
          : data.reason === 'signup' ? 'That code creates a Mentor Coach or Admin account. Go back and choose Mentor Coach or Admin instead.'
          : 'That access code is not valid. Please check your code and try again.'
        )
        setSubmitting(false)
      }
    } catch {
      setError('Something went wrong. Please try again.')
      setSubmitting(false)
    }
  }

  return (
    <AuthShell>
      <h1 style={s.title}>{t('login_student_title')}</h1>
          <p style={s.subtitle}>{t('login_student_subtitle')}</p>

          <form onSubmit={handleSubmit}>
            <label htmlFor="access-code" style={s.label}>ACCESS CODE</label>
            <input
              id="access-code"
              type="text"
              value={code}
              onChange={e => setCode(e.target.value)}
              placeholder="Enter your access code"
              required
              autoFocus
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              style={s.input}
            />

            {error && (
              <div style={s.errorBox}>{error}</div>
            )}

            <button
              type="submit"
              disabled={submitting || !code.trim()}
              style={{
                ...s.btn,
                opacity: submitting || !code.trim() ? 0.6 : 1,
                cursor: submitting || !code.trim() ? 'not-allowed' : 'pointer',
              }}
            >
              {submitting ? 'Verifying…' : t('login_student_button')}
            </button>
          </form>

          <p style={s.helpText}>
            {t('login_help_prefix')}{' '}
            <a href={`mailto:${t('login_help_email')}`} style={s.link}>{t('login_help_email')}</a>
          </p>

          <div style={s.adminRow}>
            <button onClick={() => navigate('/access')} style={s.adminLink}>
              {t('login_back_link')}
            </button>
          </div>
    </AuthShell>
  )
}

const s = {
  page: {
    minHeight: '100vh',
    background: 'var(--cr-soft)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontFamily: "'Montserrat', sans-serif",
    padding: '24px 16px',
    boxSizing: 'border-box',
  },
  card: {
    width: '100%',
    maxWidth: '440px',
    background: 'var(--cr-surface)',
    borderRadius: '14px',
    overflow: 'hidden',
    boxShadow: '0 4px 24px rgba(0,32,91,0.10)',
  },
  header: {
    background: 'var(--cr-ink)',
    padding: '24px 28px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  logo: {
    height: '32px',
    width: 'auto',
    objectFit: 'contain',
  },
  headerLabel: {
    fontSize: '11px',
    fontWeight: '700',
    color: 'rgba(255,255,255,0.55)',
    letterSpacing: '0.8px',
    textTransform: 'uppercase',
    fontFamily: "'Montserrat', sans-serif",
  },
  body: {
    padding: '32px 28px 28px',
  },
  eyebrow: {
    fontSize: '10px',
    fontWeight: '700',
    color: 'var(--cr-sky)',
    letterSpacing: '1px',
    textTransform: 'uppercase',
    marginBottom: '10px',
    fontFamily: "'Montserrat', sans-serif",
  },
  title: {
    fontSize: '22px',
    fontWeight: '800',
    color: 'var(--cr-ink)',
    margin: '0 0 10px',
    letterSpacing: '-0.3px',
    fontFamily: "'Montserrat', sans-serif",
  },
  subtitle: {
    fontSize: '12px',
    color: 'var(--cr-muted)',
    lineHeight: '1.7',
    margin: '0 0 28px',
    fontFamily: "'Montserrat', sans-serif",
  },
  label: {
    display: 'block',
    fontSize: '9px',
    fontWeight: '700',
    color: 'var(--cr-text)',
    letterSpacing: '0.8px',
    textTransform: 'uppercase',
    marginBottom: '6px',
    fontFamily: "'Montserrat', sans-serif",
  },
  input: {
    width: '100%',
    height: '46px',
    borderRadius: '8px',
    border: '1px solid var(--cr-border)',
    background: 'var(--cr-soft)',
    padding: '0 14px',
    fontSize: '15px',
    fontFamily: "'Montserrat', sans-serif",
    color: 'var(--cr-text)',
    outline: 'none',
    boxSizing: 'border-box',
    marginBottom: '16px',
    letterSpacing: '0.5px',
  },
  errorBox: {
    background: 'var(--cr-tint-orange)',
    border: '1px solid var(--cr-border-orange)',
    borderRadius: '6px',
    padding: '10px 14px',
    fontSize: '11px',
    color: 'var(--cr-ink)',
    marginBottom: '14px',
    lineHeight: '1.5',
    fontFamily: "'Montserrat', sans-serif",
  },
  btn: {
    width: '100%',
    height: '46px',
    borderRadius: '8px',
    background: 'var(--cr-ink)',
    color: 'var(--cr-surface)',
    border: 'none',
    fontSize: '13px',
    fontWeight: '700',
    fontFamily: "'Montserrat', sans-serif",
    letterSpacing: '0.3px',
    marginBottom: '20px',
    transition: 'background 0.15s',
  },
  helpText: {
    textAlign: 'center',
    fontSize: '10px',
    color: 'var(--cr-muted)',
    margin: 0,
    fontFamily: "'Montserrat', sans-serif",
  },
  link: {
    color: 'var(--cr-ink)',
    fontWeight: '600',
    textDecoration: 'none',
  },
  adminRow: {
    textAlign: 'center',
    marginTop: '16px',
    paddingTop: '16px',
    borderTop: '1px solid var(--cr-soft)',
  },
  adminLink: {
    background: 'none',
    border: 'none',
    color: 'var(--cr-muted)',
    fontSize: '10px',
    fontWeight: '600',
    fontFamily: "'Montserrat', sans-serif",
    cursor: 'pointer',
    padding: 0,
    letterSpacing: '0.3px',
  },
}
