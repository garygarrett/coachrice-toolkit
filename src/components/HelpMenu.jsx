import { useState, useEffect, useRef } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { usePageTourEntry } from '../lib/helpTour'
import FeedbackDialog from './FeedbackDialog'

// A round "?" button fixed to the bottom right of every signed-in page. Clicking it pops out three bubbles:
// Report a bug / give feedback, FAQ, and Tour. Each shows its name on hover or keyboard focus.
// The Tour bubble runs the page's own tour when it has one (see usePageTour in src/lib/helpTour.js);
// otherwise it opens the Session Observation Form tour for the accounts that have one.
const C = { navy: 'var(--cr-ink)', sky: 'var(--cr-sky)', white: 'var(--cr-surface)' }
const font = "'Montserrat', sans-serif"
const TOUR_PATH = '/tools/session-observation'

const Icon = ({ children }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
)
const ICONS = {
  feedback: <Icon><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /><path d="M12 7v4" /><path d="M12 14h.01" /></Icon>,
  faq: <Icon><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" /></Icon>,
  tour: <Icon><circle cx="12" cy="12" r="10" /><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" /></Icon>,
}

export default function HelpMenu({ hasGuide }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { profile } = useAuth()
  const pageTour = usePageTourEntry()
  const [open, setOpen] = useState(false)
  const [tip, setTip] = useState('')
  const [feedback, setFeedback] = useState(false)
  const root = useRef(null)

  const hasTourAccount = ['mentor', 'admin_tools', 'admin'].includes(profile?.role)
  const canTour = !!pageTour || (hasTourAccount && pathname !== TOUR_PATH)

  useEffect(() => {
    if (!open) return undefined
    const onDown = (e) => { if (root.current && !root.current.contains(e.target)) setOpen(false) }
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [open])

  if (!profile || pageTour?.hidden) return null

  const items = [
    { id: 'feedback', label: 'Report a bug / give feedback', onPick: () => setFeedback(true) },
    ...(hasGuide ? [{ id: 'faq', label: 'FAQ', onPick: () => navigate('/guide') }] : []),
    ...(canTour ? [{ id: 'tour', label: 'Tour', onPick: () => (pageTour ? pageTour.run() : navigate(`${TOUR_PATH}?tour=home`)) }] : []),
  ]
  const pick = (item) => { setOpen(false); setTip(''); item.onPick() }

  return (
    <>
      <div ref={root} style={{ position: 'fixed', right: 28, bottom: 24, zIndex: 1500, fontFamily: font }}>
        {items.map((item, i) => {
          const offset = (i + 1) * 58 // bubbles stack upward from the "?" button
          return (
            <div key={item.id} style={{
              position: 'absolute', right: 4, bottom: open ? offset : 0, display: 'flex', alignItems: 'center', gap: 10,
              opacity: open ? 1 : 0, pointerEvents: open ? 'auto' : 'none', transition: 'bottom 180ms ease, opacity 150ms ease',
              transitionDelay: open ? `${i * 40}ms` : '0ms',
            }}>
              {tip === item.id && (
                <span role="tooltip" style={{ background: C.navy, color: C.white, fontSize: 12, fontWeight: 600, padding: '6px 10px', borderRadius: 6, whiteSpace: 'nowrap', boxShadow: '0 2px 8px rgba(0,32,91,0.25)' }}>{item.label}</span>
              )}
              <button type="button" tabIndex={open ? 0 : -1} aria-label={item.label} title={item.label}
                onMouseEnter={() => setTip(item.id)} onMouseLeave={() => setTip('')} onFocus={() => setTip(item.id)} onBlur={() => setTip('')}
                onClick={() => pick(item)}
                style={{
                  width: 44, height: 44, borderRadius: '50%', cursor: 'pointer', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  border: `2px solid ${tip === item.id ? C.sky : C.navy}`, background: tip === item.id ? C.sky : C.white, color: C.navy,
                  boxShadow: '0 3px 10px rgba(0,32,91,0.25)',
                }}>
                {ICONS[item.id]}
              </button>
            </div>
          )
        })}
        <button type="button" data-tour="help-button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="true" aria-label="Help" title="Help"
          style={{
            width: 52, height: 52, borderRadius: '50%', cursor: 'pointer', border: '2px solid var(--cr-surface)', background: C.navy, color: 'var(--cr-surface)',
            fontFamily: font, fontWeight: 800, fontSize: open ? 22 : 24, lineHeight: 1, boxShadow: '0 4px 14px rgba(0,32,91,0.35)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0, position: 'relative',
          }}>
          {open ? '×' : '?'}
        </button>
      </div>
      {feedback && <FeedbackDialog onClose={() => setFeedback(false)} />}
    </>
  )
}
