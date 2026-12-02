import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { homeFor } from '../lib/roles'
import AuthShell from '../components/AuthShell'

export default function Login() {
  const navigate = useNavigate()
  const { user, profile, loading } = useAuth()
  const [view, setView] = useState('login') // 'login' | 'forgot'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const [resetEmail, setResetEmail] = useState('')
  const [resetSubmitting, setResetSubmitting] = useState(false)
  const [resetError, setResetError] = useState(null)
  const [resetSent, setResetSent] = useState(false)

  useEffect(() => {
    if (!loading && user && profile) {
      // The agreements screen is turned off for now: everyone goes straight to the dashboard.
      // Past acceptances stay saved in the database, and the /agreements page still exists.
      navigate(homeFor(profile.role), { replace: true })
    }
  }, [user, profile, loading, navigate])

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)

    // Signing in with an account replaces any access-code session in this tab.
    ;['coachrice_access', 'coachrice_access_role', 'coachrice_access_label', 'coachrice_access_code'].forEach((k) => sessionStorage.removeItem(k))

    const { data, error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (signInError) {
      const isBanned = signInError.message?.toLowerCase().includes('banned')
      setError(
        isBanned
          ? 'Your account is currently paused. If you have questions about this, please reach out to CoachRICE@rice.edu.'
          : 'Invalid email or password. Please try again.'
      )
      setSubmitting(false)
      return
    }

    // The effect above sends the person to the right home once their profile loads.
  }

  async function handleForgotPassword(e) {
    e.preventDefault()
    setResetError(null)
    setResetSubmitting(true)

    const { error } = await supabase.auth.resetPasswordForEmail(resetEmail, {
      redirectTo: `${window.location.origin}/set-password`,
    })

    if (error) {
      setResetError(error.message)
      setResetSubmitting(false)
    } else {
      setResetSent(true)
      setResetSubmitting(false)
    }
  }

  if (view === 'forgot') {
    return (
      <AuthShell eyebrow="Account Security" title="Forgot your password? No problem." subtitle="Enter your email address and we'll send you a secure link to reset your password. The link expires after 24 hours.">
        {resetSent ? (
              <>
                <div style={{ ...s.iconBox, background: 'var(--cr-tint-success)' }}>✅</div>
                <div style={s.formTitle}>Check your email</div>
                <div style={s.formSub}>We've sent a password reset link to <strong>{resetEmail}</strong>. The link will expire in 24 hours.</div>
                <div style={s.notice}>
                  <div style={s.noticeTitle}>Didn't receive the email?</div>
                  <div style={s.noticeBody}>Check your spam folder, or <button type="button" onClick={() => { setResetSent(false); setResetEmail(''); }} style={{ background: 'none', border: 'none', color: 'var(--cr-ink)', fontWeight: '700', textDecoration: 'none', cursor: 'pointer', padding: 0, fontFamily: "'Montserrat', sans-serif", fontSize: '10px' }}>click here to resend</button>.</div>
                </div>
                <button
                  onClick={() => {
                    setView('login')
                    setResetSent(false)
                    setResetEmail('')
                  }}
                  style={{ ...s.btnSignin, background: 'none', border: '1px solid var(--cr-border)', color: 'var(--cr-text)', fontSize: '10px', fontFamily: "'Montserrat', sans-serif" }}
                >
                  Back to Sign In
                </button>
              </>
            ) : (
              <form onSubmit={handleForgotPassword}>
                <div style={{ ...s.iconBox, background: 'var(--cr-tint-blue)' }}>🔑</div>
                <div style={s.formTitle}>Reset your password</div>
                <div style={s.formSub}>If this email exists in our system, you will receive a password reset link.</div>

                <div style={s.field}>
                  <label htmlFor="reset-email" style={s.label}>Email address</label>
                  <input
                    id="reset-email"
                    type="email"
                    value={resetEmail}
                    onChange={e => setResetEmail(e.target.value)}
                    required
                    style={s.input}
                    autoComplete="email"
                    placeholder="CoachRICE@rice.edu"
                  />
                </div>

                {resetError && <p style={s.errorMsg}>{resetError}</p>}

                <button type="submit" disabled={resetSubmitting} style={s.btnSignin}>
                  {resetSubmitting ? 'Sending…' : 'Send Reset Link'}
                </button>

                <div style={s.backLink}>
                  Remember your password? <button type="button" onClick={() => setView('login')} style={{ background: 'none', border: 'none', color: 'var(--cr-ink)', fontWeight: '700', textDecoration: 'none', cursor: 'pointer', padding: 0, fontFamily: "'Montserrat', sans-serif", fontSize: '10px' }}>Back to sign in</button>
                </div>
              </form>
            )}
      </AuthShell>
    )
  }

  return (
    <AuthShell title="CoachRICE Coaching Toolkit" subtitle="Practice exams, session review, AI coaching practice, and transcript tools — all in one place.">
      <div style={s.formTitle}>Sign in to CoachRICE Coaching Toolkit</div>

          <form onSubmit={handleSubmit}>
            <div style={s.field}>
              <label htmlFor="email" style={s.label}>Email address</label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                style={s.input}
                autoComplete="email"
                placeholder="CoachRICE@rice.edu"
              />
            </div>

            <div style={s.field}>
              <label htmlFor="password" style={s.label}>Password</label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                style={s.input}
                autoComplete="current-password"
                placeholder="••••••••••"
              />
            </div>

            <div style={s.forgotRow}>
              <button type="button" onClick={() => setView('forgot')} style={s.forgotLink}>
                Forgot password?
              </button>
            </div>

            {error && <p style={s.errorMsg}>{error}</p>}

            <button type="submit" disabled={submitting} style={s.btnSignin}>
              {submitting ? 'Signing in…' : 'Sign In'}
            </button>

            <div style={s.needAccount}>
              <div style={s.needAccountTitle}>Need an account?</div>
              <div style={s.needAccountBody}>
                If you are part of a CoachRICE cohort and need access, please email{' '}
                <a href="mailto:CoachRICE@rice.edu" style={s.accountLink}>
                  CoachRICE@rice.edu
                </a>{' '}
                and an admin will set up your account.
              </div>
            </div>
          </form>
    </AuthShell>
  )
}

const s = {
  container: {
    display: 'flex',
    height: '100vh',
    fontFamily: "'Montserrat', sans-serif",
  },
  brandPanel: {
    width: '45%',
    background: 'var(--cr-ink)',
    display: 'flex',
    flexDirection: 'column',
    padding: '48px 40px',
    position: 'relative',
    overflow: 'hidden',
  },
  brandBlobTop: {
    position: 'absolute',
    top: '-60px',
    right: '-60px',
    width: '200px',
    height: '200px',
    borderRadius: '50%',
    background: 'rgba(105,204,230,0.07)',
  },
  brandBlobBottom: {
    position: 'absolute',
    bottom: '40px',
    left: '-40px',
    width: '160px',
    height: '160px',
    borderRadius: '50%',
    background: 'rgba(255,130,0,0.07)',
  },
  brandLogo: {
    marginBottom: '60px',
  },
  brandBody: {
    flex: '1',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
  },
  brandTitle: {
    fontSize: '26px',
    fontWeight: '800',
    color: 'var(--cr-surface)',
    lineHeight: '1.2',
    marginBottom: '16px',
    letterSpacing: '-0.5px',
    fontFamily: "'Montserrat', sans-serif",
  },
  brandSub: {
    fontSize: '12px',
    color: 'rgba(255,255,255,0.55)',
    lineHeight: '1.7',
    fontFamily: "'Montserrat', sans-serif",
  },
  brandEyebrow: {
    fontSize: '10px',
    fontWeight: '700',
    letterSpacing: '1.6px',
    textTransform: 'uppercase',
    color: 'var(--cr-sky)',
    marginBottom: '14px',
    fontFamily: "'Montserrat', sans-serif",
  },
  brandHelp: {
    background: 'rgba(255,255,255,0.06)',
    borderRadius: '10px',
    padding: '14px 18px',
    marginTop: '24px',
  },
  brandHelpTitle: {
    fontSize: '10px',
    fontWeight: '700',
    color: 'var(--cr-sky)',
    marginBottom: '4px',
    fontFamily: "'Montserrat', sans-serif",
  },
  brandHelpBody: {
    fontSize: '10px',
    color: 'rgba(255,255,255,0.55)',
    lineHeight: '1.6',
    fontFamily: "'Montserrat', sans-serif",
  },
  formPanel: {
    flex: '1',
    background: 'var(--cr-surface)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '60px 48px',
  },
  formInner: {
    width: '100%',
    maxWidth: '420px',
  },
  formTitle: {
    fontSize: '24px',
    fontWeight: '800',
    color: 'var(--cr-ink)',
    marginBottom: '28px',
    letterSpacing: '-0.3px',
    fontFamily: "'Montserrat', sans-serif",
  },
  formSub: {
    fontSize: '11px',
    color: 'var(--cr-muted)',
    marginBottom: '28px',
    lineHeight: '1.6',
    fontFamily: "'Montserrat', sans-serif",
  },
  iconBox: {
    width: '48px',
    height: '48px',
    borderRadius: '12px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '22px',
    marginBottom: '20px',
  },
  field: {
    marginBottom: '18px',
  },
  label: {
    display: 'block',
    fontSize: '9px',
    fontWeight: '700',
    color: 'var(--cr-text)',
    marginBottom: '4px',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    fontFamily: "'Montserrat', sans-serif",
  },
  input: {
    width: '100%',
    height: '44px',
    borderRadius: '7px',
    border: '1px solid var(--cr-border)',
    background: 'var(--cr-soft)',
    padding: '0 14px',
    fontSize: '13px',
    fontFamily: "'Montserrat', sans-serif",
    color: 'var(--cr-text)',
    outline: 'none',
    transition: 'border-color 0.15s',
    boxSizing: 'border-box',
  },
  forgotRow: {
    textAlign: 'right',
    marginBottom: '22px',
  },
  forgotLink: {
    fontSize: '10px',
    color: 'var(--cr-ink)',
    fontWeight: '600',
    textDecoration: 'none',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: 0,
    fontFamily: "'Montserrat', sans-serif",
  },
  btnSignin: {
    width: '100%',
    height: '44px',
    borderRadius: '7px',
    background: 'var(--cr-ink)',
    color: 'var(--cr-surface)',
    border: 'none',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: '700',
    fontFamily: "'Montserrat', sans-serif",
    letterSpacing: '0.3px',
    transition: 'background 0.15s',
    marginBottom: '28px',
  },
  needAccount: {
    background: 'var(--cr-soft)',
    borderRadius: '8px',
    border: '1px solid var(--cr-border)',
    padding: '14px 16px',
  },
  needAccountTitle: {
    fontSize: '10px',
    fontWeight: '700',
    color: 'var(--cr-text)',
    marginBottom: '5px',
    fontFamily: "'Montserrat', sans-serif",
  },
  needAccountBody: {
    fontSize: '10px',
    color: 'var(--cr-muted)',
    lineHeight: '1.7',
    fontFamily: "'Montserrat', sans-serif",
  },
  accountLink: {
    color: 'var(--cr-ink)',
    fontWeight: '600',
    textDecoration: 'none',
    fontFamily: "'Montserrat', sans-serif",
  },
  errorMsg: {
    color: 'var(--cr-ink)',
    fontSize: '10px',
    background: 'var(--cr-tint-orange)',
    border: '1px solid var(--cr-border-orange)',
    borderRadius: '6px',
    padding: '10px 12px',
    marginBottom: '12px',
    fontFamily: "'Montserrat', sans-serif",
  },
  successMsg: {
    color: 'var(--cr-success)',
    fontSize: '10px',
    background: 'var(--cr-tint-success)',
    border: '1px solid var(--cr-border-success)',
    borderRadius: '6px',
    padding: '10px 12px',
    marginBottom: '12px',
    fontFamily: "'Montserrat', sans-serif",
  },
  linkBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--cr-ink)',
    fontSize: '10px',
    cursor: 'pointer',
    textDecoration: 'underline',
    padding: 0,
    fontWeight: '600',
    fontFamily: "'Montserrat', sans-serif",
  },
  notice: {
    background: 'var(--cr-soft)',
    border: '1px solid var(--cr-border)',
    borderRadius: '8px',
    padding: '14px 16px',
    marginBottom: '24px',
  },
  noticeTitle: {
    fontSize: '10px',
    fontWeight: '700',
    color: 'var(--cr-text)',
    marginBottom: '4px',
    fontFamily: "'Montserrat', sans-serif",
  },
  noticeBody: {
    fontSize: '10px',
    color: 'var(--cr-muted)',
    lineHeight: '1.6',
    fontFamily: "'Montserrat', sans-serif",
  },
  backLink: {
    textAlign: 'center',
    fontSize: '10px',
    color: 'var(--cr-muted)',
    fontFamily: "'Montserrat', sans-serif",
  },
}
