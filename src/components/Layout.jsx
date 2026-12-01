import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useVisibility } from '../context/VisibilityContext'
import { isToolOnlyRole } from '../lib/roles'
import { useGuideAvailable } from '../lib/guideAvailability'
import HelpMenu from './HelpMenu'
import logo from '../CoachRICE_Navy.png'
import { canLeave, registerUnsavedHost } from '../lib/leaveGuard'
import { getTheme, setTheme } from '../lib/theme'
import { registerConfirmHost } from '../lib/appConfirm'
import { useMentorParticipants, STEP_LABELS, STATUS_TEXT, initials, avatarColor } from '../lib/useMentorParticipants'

const COLORS = {
  navy: 'var(--cr-ink)',
  teal: 'var(--cr-sky)',
  gray: 'var(--cr-muted)',
  'gray-light': 'var(--cr-soft)',
  'gray-border': 'var(--cr-border)',
  white: 'var(--cr-surface)',
  orange: 'var(--cr-orange)',
  page: 'var(--cr-page)',
  canvas: 'var(--cr-canvas)',
  border: 'var(--cr-border)',
  selected: 'var(--cr-selected)',
  muted: 'var(--cr-muted)',
  'text-main': 'var(--cr-text)',
  'text-muted': 'var(--cr-muted)',
}

function ToolIcon({ id, size = 16, color = 'currentColor' }) {
  const s = { fill: 'none', stroke: color, color, strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' }
  const icons = {
    dashboard: (
      <svg width={size} height={size} viewBox="0 0 16 16" style={s}>
        <rect x="1" y="1" width="6" height="6" rx="1" />
        <rect x="9" y="1" width="6" height="6" rx="1" />
        <rect x="1" y="9" width="6" height="6" rx="1" />
        <rect x="9" y="9" width="6" height="6" rx="1" />
      </svg>
    ),
    history: (
      <svg width={size} height={size} viewBox="0 0 16 16" style={s}>
        <circle cx="8" cy="8" r="6.5" />
        <polyline points="8,4.5 8,8 10.5,9.5" />
      </svg>
    ),
    exam: (
      <svg width={size} height={size} viewBox="0 0 16 16" style={s}>
        <path d="M11 2 L14 5 L5 14 L2 14 L2 11 Z" />
        <line x1="9" y1="4" x2="12" y2="7" />
      </svg>
    ),
    transcript: (
      <svg width={size} height={size} viewBox="0 0 16 16" style={s}>
        <rect x="2.5" y="1" width="11" height="14" rx="1.5" />
        <line x1="5" y1="5" x2="11" y2="5" />
        <line x1="5" y1="8" x2="11" y2="8" />
        <line x1="5" y1="11" x2="9" y2="11" />
      </svg>
    ),
    ai: (
      <svg width={size} height={size} viewBox="0 0 16 16" style={s}>
        <rect x="2.5" y="5.5" width="11" height="8" rx="2" />
        <circle cx="5.5" cy="9.5" r="1" />
        <circle cx="10.5" cy="9.5" r="1" />
        <line x1="8" y1="3" x2="8" y2="5.5" />
        <circle cx="8" cy="2" r="1" />
      </svg>
    ),
    users: (
      <svg width={size} height={size} viewBox="0 0 16 16" style={s}>
        <circle cx="6" cy="5" r="2.5" />
        <path d="M1.5 14 C1.5 10.8 3.5 9.5 6 9.5 C8.5 9.5 10.5 10.8 10.5 14" />
        <circle cx="11.5" cy="5.5" r="2" />
        <path d="M11.5 9.5 C13.5 9.5 14.5 10.8 14.5 13" />
      </svg>
    ),
    settings: (
      <svg width={size} height={size} viewBox="0 0 16 16" style={s}>
        <line x1="2" y1="4" x2="14" y2="4" />
        <line x1="2" y1="8" x2="14" y2="8" />
        <line x1="2" y1="12" x2="14" y2="12" />
        <circle cx="5" cy="4" r="1.5" fill="currentColor" />
        <circle cx="10.5" cy="8" r="1.5" fill="currentColor" />
        <circle cx="6.5" cy="12" r="1.5" fill="currentColor" />
      </svg>
    ),
    help: (
      <svg width={size} height={size} viewBox="0 0 16 16" style={s}>
        <circle cx="8" cy="8" r="6.2" />
        <path d="M6.2 6.2 C6.2 5 7 4.4 8 4.4 C9 4.4 9.8 5 9.8 6 C9.8 7.3 8 7.3 8 8.8" />
        <circle cx="8" cy="11.3" r="0.5" fill={color} />
      </svg>
    ),
    analytics: (
      <svg width={size} height={size} viewBox="0 0 16 16" style={s}>
        <rect x="2" y="10" width="2" height="4" rx="0.5" />
        <rect x="6" y="6" width="2" height="8" rx="0.5" />
        <rect x="10" y="2" width="2" height="12" rx="0.5" />
      </svg>
    ),
  }
  return icons[id] || null
}

// Workbench layout (Dec 2026 redesign preview): a white rounded shell on a soft blue-gray page.
// Left: a white sidebar. Mentor coaches and tool admins see their participants there, each with a
// four-step timeline (SOF #1, #2, #3, CRF). Right: a title bar with the signed-in person, then the page.
const STEP_COLOR = { done: COLORS.navy, prog: COLORS.orange, other: 'var(--cr-faint)', none: 'var(--cr-faint)' }
const COHORT_KEY = 'coachrice-sidebar-cohort'

function StepDots({ steps }) {
  return (
    <span style={{ display: 'flex', alignItems: 'center' }} aria-label={steps.map((s, i) => `${STEP_LABELS[i]}: ${STATUS_TEXT[s]}`).join(', ')}>
      {steps.map((s, i) => (
        <span key={i} style={{ display: 'flex', alignItems: 'center' }}>
          {i > 0 && <span style={{ width: 12, height: 2, background: steps[i - 1] === 'done' ? COLORS.navy : 'var(--cr-border-strong)' }} />}
          <span
            title={`${STEP_LABELS[i]}: ${STATUS_TEXT[s]}`}
            style={{
              width: 10, height: 10, borderRadius: '50%', boxSizing: 'border-box', flexShrink: 0,
              border: `2px solid ${STEP_COLOR[s]}`,
              background: s === 'none' ? COLORS.white : s === 'other' ? 'var(--cr-border-strong)' : STEP_COLOR[s],
            }}
          />
        </span>
      ))}
    </span>
  )
}

function NavLink({ item, active, onGo }) {
  const on = active === item.id
  return (
    <button
      type="button"
      className="wb-nav"
      onClick={() => onGo(item.path)}
      aria-current={on ? 'page' : undefined}
      style={{ ...styles.navItem, ...(on ? styles.navItemActive : {}) }}
    >
      {item.icon && <ToolIcon id={item.icon} size={16} color={COLORS.navy} />}
      <span>{item.label}</span>
    </button>
  )
}

// The "There are unsaved changes" question (see src/lib/leaveGuard.js).
function UnsavedDialog() {
  const [ask, setAsk] = useState(null) // the resolve function while the dialog is open
  useEffect(() => registerUnsavedHost(() => new Promise((resolve) => setAsk(() => resolve))), [])
  useEffect(() => {
    if (!ask) return undefined
    const onKey = (e) => { if (e.key === 'Escape') { ask('stay'); setAsk(null) } }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [ask])
  if (!ask) return null
  const pick = (choice) => { ask(choice); setAsk(null) }
  return (
    <div style={styles.dialogBackdrop}>
      <div role="alertdialog" aria-modal="true" aria-labelledby="unsaved-title" aria-describedby="unsaved-text" style={styles.dialog}>
        <h2 id="unsaved-title" style={{ margin: 0, fontSize: 18, fontWeight: 700, color: COLORS.navy }}>There are unsaved changes</h2>
        <p id="unsaved-text" style={{ margin: '10px 0 20px', fontSize: 14, lineHeight: 1.6, color: COLORS.muted }}>
          Do you want to save this form before you leave?
        </p>
        {/* One row: the risky choice on the left, Stay and Save on the right (wraps only on narrow screens). */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between', alignItems: 'center' }}>
          <button type="button" onClick={() => pick('discard')} style={{ ...styles.dialogBtn, color: 'var(--cr-danger)' }}>Leave without saving</button>
          <span style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <button type="button" autoFocus onClick={() => pick('stay')} style={styles.dialogBtn}>Stay on this form</button>
            <button type="button" onClick={() => pick('save')} style={{ ...styles.dialogBtn, background: COLORS.navy, color: COLORS.white, borderColor: COLORS.navy }}>Save and leave</button>
          </span>
        </div>
      </div>
    </div>
  )
}

// In-app "Are you sure?" box for appConfirm() (src/lib/appConfirm.js), used instead of the browser's confirm.
function ConfirmDialog() {
  const [req, setReq] = useState(null) // { title, message, confirmLabel, danger, resolve }
  useEffect(() => registerConfirmHost((o) => new Promise((resolve) => setReq({ ...o, resolve }))), [])
  useEffect(() => {
    if (!req) return undefined
    const onKey = (e) => { if (e.key === 'Escape') { req.resolve(false); setReq(null) } }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [req])
  if (!req) return null
  const done = (v) => { req.resolve(v); setReq(null) }
  return (
    <div style={styles.dialogBackdrop} onClick={(e) => { if (e.target === e.currentTarget) done(false) }}>
      <div role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-text" style={styles.dialog}>
        <h2 id="confirm-title" style={{ margin: 0, fontSize: 18, fontWeight: 700, color: COLORS.navy }}>{req.title}</h2>
        <p id="confirm-text" style={{ margin: '10px 0 20px', fontSize: 14, lineHeight: 1.6, color: COLORS.muted, whiteSpace: 'pre-line' }}>{req.message}</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'flex-end' }}>
          <button type="button" autoFocus onClick={() => done(false)} style={styles.dialogBtn}>Cancel</button>
          <button type="button" onClick={() => done(true)}
            style={{ ...styles.dialogBtn, background: req.danger ? 'var(--cr-danger)' : COLORS.navy, borderColor: req.danger ? 'var(--cr-danger)' : COLORS.navy, color: COLORS.white }}>
            {req.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

// themed: the page uses the theme colors (var(--cr-…)), so it follows dark mode. Other pages stay light
// inside a .cr-light-island until their fixed colors are converted.
export default function Layout({ children, active = 'dashboard', pageTitle = 'Dashboard', themed = false }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { profile, signOut } = useAuth()
  const visibility = useVisibility() ?? { exam: true, transcript: true, ai: true }
  const hasGuide = useGuideAvailable(profile) // the FAQ / Guide link shows only when this account has a section to read

  const role = profile?.role
  const isAdmin = role === 'admin'
  const isCode = isToolOnlyRole(role) // mentor or admin_tools
  const showPeople = isCode
  const { cohorts, people, loaded } = useMentorParticipants(showPeople)
  const [cohortFilter, setCohortFilter] = useState(() => { try { return sessionStorage.getItem(COHORT_KEY) || '' } catch { return '' } })
  const shownPeople = cohortFilter ? people.filter((p) => p.cohortId === cohortFilter) : people
  const currentPerson = location.pathname === '/tools/session-observation' ? new URLSearchParams(location.search).get('person') : null

  const [theme, setThemeState] = useState(getTheme)
  useEffect(() => {
    const sync = () => setThemeState(getTheme())
    window.addEventListener('coachrice:theme', sync)
    return () => window.removeEventListener('coachrice:theme', sync)
  }, [])
  // Every move to another page (and Sign out) first checks for an open form with unsaved changes.
  const go = async (path) => { if (await canLeave()) navigate(path) }
  const leaveAndSignOut = async () => { if (await canLeave()) signOut() }
  const pickCohort = (id) => { setCohortFilter(id); try { sessionStorage.setItem(COHORT_KEY, id) } catch { /* ignore */ } }

  const participantNav = [
    { id: 'dashboard', label: 'Dashboard', path: '/dashboard', icon: 'dashboard' },
    { id: 'history', label: 'History', path: '/history', icon: 'history' },
  ]
  const participantTools = [
    { id: 'exam', label: 'ACC Practice Exam', path: '/tools/exam', icon: 'exam' },
    { id: 'transcript', label: 'Transcript Reviewer', path: '/tools/transcript', icon: 'transcript' },
    { id: 'ai', label: 'AI Client', path: '/tools/ai', icon: 'ai' },
  ].filter((t) => visibility[t.id])

  const codeTools = [
    { id: 'home', label: 'Home', path: '/home', icon: 'dashboard' },
    ...(role === 'admin_tools' ? [
      { id: 'assessor', label: 'Internal Assessor', path: '/tools/assessor', icon: 'transcript' },
      { id: 'audio', label: 'Audio to Transcript', path: '/tools/audio', icon: 'transcript' },
    ] : []),
    { id: 'observation', label: 'All SOF/CRF forms', path: '/tools/session-observation', icon: 'transcript' },
  ]

  // Full admins see every tool, grouped by who it is for, then the Admin Tools pages.
  const adminGroups = [
    { label: 'Student', items: [{ id: 'transcript', label: 'Transcript Reviewer', path: '/tools/transcript', icon: 'transcript' }] },
    { label: 'Mentor Coach', items: [{ id: 'observation', label: 'SOF/CRF', path: '/tools/session-observation', icon: 'transcript' }] },
    { label: 'Admin', items: [
      { id: 'assessor', label: 'Internal Assessor', path: '/tools/assessor', icon: 'transcript' },
      { id: 'audio', label: 'Audio to Transcript', path: '/tools/audio', icon: 'transcript' },
    ] },
    { label: 'In progress', items: [
      { id: 'exam', label: 'ACC Practice Exam', path: '/tools/exam', icon: 'exam' },
      { id: 'ai', label: 'AI Client', path: '/tools/ai', icon: 'ai' },
    ] },
    { label: 'Admin Tools', items: [
      { id: 'admin-users', label: 'Users / Access Codes', path: '/admin', icon: 'users' },
      { id: 'admin-history', label: 'History / Data', path: '/admin/history', icon: 'history' },
      { id: 'admin-config', label: 'Tool Configuration', path: '/admin/config', icon: 'settings' },
      { id: 'guide', label: 'FAQ / Guide', path: '/guide', icon: 'help' },
    ] },
  ]

  const roleLabel = { admin: 'Full admin', admin_tools: 'Admin (tools)', mentor: 'Mentor Coach', coach: 'Participant' }[role] || ''
  const displayName = profile?.full_name || profile?.email || 'Account'

  return (
    <div className="cr-shell" style={styles.page}>
      <style>{`
        .wb-nav:hover, .wb-person:hover { background: ${COLORS.selected}; }
        .wb-nav:focus-visible, .wb-person:focus-visible, .wb-signout:focus-visible { outline: 3px solid ${COLORS.teal}; outline-offset: 2px; }
      `}</style>
      <div style={styles.shell}>
        <nav style={styles.sidebar} aria-label="Main">
          <div style={styles.brand}>
            <img src={logo} alt="CoachRICE" className="theme-invert" style={styles.brandLogo} />
            <span style={styles.brandText}>Toolkit</span>
          </div>

          <div style={styles.navScroll}>
            {isAdmin && adminGroups.map((g) => (
              <div key={g.label}>
                <div style={styles.navLabel}>{g.label}</div>
                {g.items.map((n) => <NavLink key={n.id} item={n} active={active} onGo={go} />)}
              </div>
            ))}

            {!isAdmin && !isCode && (
              <>
                <div style={styles.navLabel}>General</div>
                {participantNav.map((n) => <NavLink key={n.id} item={n} active={active} onGo={go} />)}
                <div style={styles.navLabel}>Toolkit</div>
                {participantTools.map((n) => <NavLink key={n.id} item={n} active={active} onGo={go} />)}
              </>
            )}

            {isCode && (
              <>
                {codeTools.map((n) => <NavLink key={n.id} item={n} active={active} onGo={go} />)}
                {cohorts.length > 1 && (
                  <label style={styles.cohortLabel}>
                    Cohort
                    <select value={cohortFilter} onChange={(e) => pickCohort(e.target.value)} style={styles.cohortSelect}>
                      <option value="">All cohorts</option>
                      {cohorts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </label>
                )}
                <div style={styles.navLabel}>Participants</div>
                {!loaded && <div style={styles.hint}>Loading…</div>}
                {loaded && shownPeople.length === 0 && (
                  <div style={styles.hint}>No participants are assigned to you yet. Email CoachRICE@rice.edu to be assigned.</div>
                )}
                {shownPeople.map((p) => {
                  const on = currentPerson === p.id
                  return (
                    <button
                      key={p.id}
                      type="button"
                      className="wb-person"
                      aria-current={on ? 'page' : undefined}
                      onClick={() => go(`/tools/session-observation?person=${p.id}`)}
                      style={{ ...styles.person, ...(on ? styles.personActive : {}) }}
                    >
                      <span style={{ ...styles.avatar, background: avatarColor(p.id) }} aria-hidden="true">{initials(p.name)}</span>
                      <span style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0, textAlign: 'left' }}>
                        <span style={styles.personName}>{p.name}</span>
                        <StepDots steps={p.steps} />
                      </span>
                    </button>
                  )
                })}
                {loaded && shownPeople.length > 0 && (
                  <div style={styles.legend}>
                    <span style={styles.legendItem}><span style={{ ...styles.legendDot, background: COLORS.navy }} />Complete</span>
                    <span style={styles.legendItem}><span style={{ ...styles.legendDot, background: COLORS.orange }} />In progress</span>
                    <span style={styles.legendItem}><span style={{ ...styles.legendDot, border: '2px solid var(--cr-faint)', background: COLORS.white }} />Not started</span>
                  </div>
                )}
              </>
            )}

            {!isAdmin && hasGuide && (
              <>
                <div style={styles.navLabel}>Help</div>
                <NavLink item={{ id: 'guide', label: 'FAQ / Guide', path: '/guide', icon: 'help' }} active={active} onGo={go} />
              </>
            )}
          </div>

          <button type="button" className="wb-signout" onClick={leaveAndSignOut} style={styles.signOut}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 21H5V3h4M16 17l5-5-5-5M21 12H9" /></svg>
            Sign out
          </button>
        </nav>

        <div style={styles.main}>
          <header style={styles.topbar}>
            <h1 style={styles.pageTitle}>{pageTitle}</h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <button
                type="button"
                className="wb-nav"
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
                style={styles.iconBtn}
              >
                {theme === 'dark'
                  ? <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" style={{ color: COLORS.navy }} strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
                  : <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" style={{ color: COLORS.navy }} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></svg>}
              </button>
              <button type="button" className="wb-nav" onClick={() => go('/settings')} title="Settings" aria-label={`Settings for ${displayName}`} style={{ ...styles.userChip, ...(active === 'settings' ? { borderColor: COLORS.navy } : {}), cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left' }}>
                <span style={styles.userAvatar} aria-hidden="true">{initials(displayName)}</span>
                <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                  <span style={styles.userName}>{displayName}</span>
                  <span style={styles.userRole}>{roleLabel ? `${roleLabel} · Settings` : 'Settings'}</span>
                </span>
              </button>
            </div>
          </header>
          {/* The scrolling box has no padding of its own: sticky bars (SOF/CRF toolbars) stick to its top
              edge, so padding there would leave a strip where the page shows above them. */}
          <main className={themed ? undefined : 'cr-light-island'} style={styles.content}>
            <div style={styles.contentInner}>{children}</div>
          </main>
        </div>
      </div>
      <HelpMenu hasGuide={hasGuide} />
      <UnsavedDialog />
      <ConfirmDialog />
    </div>
  )
}

const styles = {
  page: {
    height: '100vh', width: '100vw', padding: 16, display: 'flex',
    fontFamily: 'Montserrat, sans-serif', background: COLORS.page, overflow: 'hidden', color: COLORS.navy,
  },
  shell: {
    flex: 1, display: 'flex', minWidth: 0, background: COLORS.white, borderRadius: 24,
    overflow: 'hidden', boxShadow: '0 10px 40px rgba(0,32,91,0.10)',
  },
  sidebar: {
    width: 264, flexShrink: 0, display: 'flex', flexDirection: 'column', background: COLORS.white,
    borderRight: `1px solid ${COLORS.border}`, padding: '22px 14px 14px',
  },
  brand: { display: 'flex', alignItems: 'center', gap: 12, padding: '0 8px 16px' },
  brandLogo: { height: 52, width: 'auto', flexShrink: 0, display: 'block' },
  brandText: { fontSize: 20, fontWeight: 700, letterSpacing: '-0.2px', color: COLORS.navy },
  navScroll: { flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 3, paddingRight: 2 },
  navLabel: { fontSize: 11, fontWeight: 600, letterSpacing: '1.2px', textTransform: 'uppercase', color: COLORS.muted, padding: '16px 10px 6px' },
  navItem: {
    display: 'flex', alignItems: 'center', gap: 12, width: '100%', padding: '10px 12px', border: 'none', borderRadius: 12,
    background: 'transparent', color: COLORS.navy, fontFamily: 'inherit', fontSize: 14, fontWeight: 500, cursor: 'pointer', textAlign: 'left',
  },
  navItemActive: { background: COLORS.selected, fontWeight: 700 },
  cohortLabel: { display: 'flex', flexDirection: 'column', gap: 6, padding: '14px 10px 0', fontSize: 11, fontWeight: 600, letterSpacing: '1.2px', textTransform: 'uppercase', color: COLORS.muted },
  cohortSelect: { height: 40, borderRadius: 10, border: '1px solid var(--cr-border-strong)', background: COLORS.white, padding: '0 10px', fontFamily: 'inherit', fontSize: 13, fontWeight: 500, color: COLORS.navy, textTransform: 'none', letterSpacing: 0 },
  hint: { fontSize: 12, lineHeight: 1.5, color: COLORS.muted, padding: '4px 10px' },
  person: {
    display: 'flex', alignItems: 'center', gap: 12, width: '100%', padding: '9px 10px', borderRadius: 12,
    border: '2px solid transparent', background: 'transparent', fontFamily: 'inherit', cursor: 'pointer',
  },
  personActive: { border: `2px solid ${COLORS.navy}`, background: COLORS.selected }, // full border, not borderColor: React clearing a longhand leaves a stale currentColor border
  avatar: { width: 36, height: 36, flexShrink: 0, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: 'var(--cr-on-accent)' },
  personName: { fontSize: 14, fontWeight: 600, color: COLORS.navy, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  legend: { display: 'flex', flexWrap: 'wrap', gap: '8px 12px', padding: '8px 10px 0', fontSize: 11, color: COLORS.muted },
  legendItem: { display: 'flex', alignItems: 'center', gap: 5 },
  legendDot: { width: 9, height: 9, borderRadius: '50%', boxSizing: 'border-box', display: 'inline-block' },
  signOut: {
    display: 'flex', alignItems: 'center', gap: 12, marginTop: 10, padding: '11px 12px', border: 'none', borderRadius: 12,
    background: 'transparent', color: 'var(--cr-danger)', fontFamily: 'inherit', fontSize: 14, fontWeight: 600, cursor: 'pointer', textAlign: 'left',
  },
  main: { flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', background: COLORS.canvas },
  topbar: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap',
    padding: '16px 32px', borderBottom: `1px solid ${COLORS.border}`, background: COLORS.white, flexShrink: 0,
  },
  pageTitle: { margin: 0, fontSize: 18, fontWeight: 700, color: COLORS.navy },
  userChip: { display: 'flex', alignItems: 'center', gap: 10, border: '1px solid var(--cr-border-strong)', borderRadius: 24, padding: '4px 16px 4px 4px', background: COLORS.white },
  userAvatar: { width: 36, height: 36, borderRadius: '50%', background: COLORS.navy, color: COLORS.white, fontSize: 13, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  userName: { fontSize: 13, fontWeight: 600, color: COLORS.navy, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 220 },
  userRole: { fontSize: 11, color: COLORS.muted },
  iconBtn: { width: 44, height: 44, borderRadius: '50%', border: '1px solid var(--cr-border-strong)', background: COLORS.white, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 0 },
  dialogBackdrop: { position: 'fixed', inset: 0, background: 'rgba(0,32,91,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 16 },
  dialog: { width: '100%', maxWidth: 580, background: COLORS.white, borderRadius: 18, padding: 24, boxShadow: '0 20px 60px rgba(0,32,91,0.25)', fontFamily: 'Montserrat, sans-serif' },
  dialogBtn: { whiteSpace: 'nowrap', padding: '10px 16px', borderRadius: 10, border: '1px solid var(--cr-border-strong)', background: COLORS.white, color: COLORS.navy, fontFamily: 'inherit', fontSize: 13, fontWeight: 700, cursor: 'pointer' },
  content: { flex: 1, overflowY: 'auto', padding: 0, background: COLORS.canvas },
  contentInner: { padding: '28px 32px' },
}
