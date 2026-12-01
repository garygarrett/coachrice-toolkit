import { useNavigate } from 'react-router-dom'
import Layout from '../components/Layout'
import { useAuth } from '../context/AuthContext'
import { useMentorParticipants, STEP_LABELS, STATUS_TEXT, initials, avatarColor } from '../lib/useMentorParticipants'

// Mentor coach Home (Workbench redesign, Dec 2026): a greeting, a note on how to start, the
// participant cards with their four forms, and "How it works". Picking a participant opens the
// Session Observation Form page with that participant chosen under "By participant".

const C = { navy: '#00205B', teal: '#69cce6', blue: '#78b3e0', orange: '#ff8200', border: '#E3E8F0', muted: '#5B5D5E', white: '#FFFFFF' }
const CHIP = {
  done: { bg: '#E6EEFA', bar: C.navy },
  prog: { bg: '#FFF1E0', bar: C.orange },
  other: { bg: '#F3F6FA', bar: '#9AA3B5' },
  none: { bg: '#F3F6FA', bar: '#9AA3B5' },
}
const STEPS = [
  { title: 'Select a participant', desc: 'Choose a name from the sidebar.' },
  { title: 'Start a Session Observation Form', desc: 'Add the transcript and name who is who.' },
  { title: 'Rate each behavior', desc: 'Edit the evidence and choose every rating.' },
  { title: 'Finish with the Competency Review Form', desc: 'It sums up the three observations.' },
]

function greetingWord() {
  const h = new Date().getHours()
  return h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening'
}

export default function MentorHome() {
  const navigate = useNavigate()
  const { profile } = useAuth()
  const { people, loaded, error } = useMentorParticipants(true)
  const first = (profile?.full_name || '').trim().split(/\s+/)[0]
  const open = (id) => navigate(`/tools/session-observation?person=${id}`)

  return (
    <Layout active="home" pageTitle="Home">
      <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 24 }}>
        <section style={s.hero}>
          <svg style={{ position: 'absolute', right: -20, top: -30 }} width="340" height="340" viewBox="0 0 340 340" aria-hidden="true">
            <path d="M250 20l12 78 78 12-78 12-12 78-12-78-78-12 78-12z" fill={C.teal} opacity="0.28" />
            <path d="M110 190l7 40 40 7-40 7-7 40-7-40-40-7 40-7z" fill={C.blue} opacity="0.30" />
            <path d="M300 230l5 26 26 5-26 5-5 26-5-26-26-5 26-5z" fill={C.white} opacity="0.22" />
          </svg>
          <div style={{ position: 'relative', maxWidth: 640 }}>
            <div style={{ fontSize: 12, fontWeight: 600, letterSpacing: 2, color: C.teal }}>COACHRICE TOOLKIT</div>
            <h2 style={s.heroTitle}>Good {greetingWord()}{first ? `, ${first}` : ''}!</h2>
            <p style={s.heroText}>
              Select a participant on the sidebar to complete a form for. If you want to test the system, select the test participant.
            </p>
          </div>
        </section>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'flex-start' }}>
          <section style={{ ...s.card, flex: '999 1 460px', minWidth: 0 }}>
            <h2 style={s.h2}>Your participants</h2>
            <p style={s.sub}>Each participant has three Session Observation Forms and one Competency Review Form.</p>
            {error && <p style={{ ...s.sub, color: '#b42318' }}>{error}</p>}
            {!loaded && !error && <p style={s.sub}>Loading…</p>}
            {loaded && people.length === 0 && (
              <p style={s.sub}>No participants are assigned to you yet. Email CoachRICE@rice.edu to be assigned.</p>
            )}
            <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
              {people.map((p) => (
                <button key={p.id} type="button" className="mh-card" onClick={() => open(p.id)} style={s.personCard}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span style={{ ...s.avatar, background: avatarColor(p.id) }} aria-hidden="true">{initials(p.name)}</span>
                    <span style={{ display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
                      <span style={{ fontSize: 15, fontWeight: 700, color: C.navy }}>{p.name}</span>
                      <span style={{ fontSize: 12, color: C.muted }}>{p.cohortName}</span>
                    </span>
                  </span>
                  <span style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                    {p.steps.map((st, i) => (
                      <span key={i} style={{ ...s.chip, background: CHIP[st].bg, borderLeft: `4px solid ${CHIP[st].bar}` }}>
                        <span style={{ display: 'block', fontSize: 12, fontWeight: 700, color: C.navy }}>{STEP_LABELS[i]}</span>
                        <span style={{ display: 'block', fontSize: 12, color: C.muted, marginTop: 2 }}>{STATUS_TEXT[st]}</span>
                      </span>
                    ))}
                  </span>
                </button>
              ))}
            </div>
          </section>

          <section style={{ ...s.card, flex: '1 1 300px', minWidth: 0 }}>
            <h2 style={s.h2}>How it works</h2>
            <ol style={{ listStyle: 'none', margin: '18px 0 0', padding: 0 }}>
              {STEPS.map((st, i) => (
                <li key={i} style={{ display: 'flex', gap: 14 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    <span style={{ ...s.stepNum, background: i === 0 ? C.teal : C.border }}>{i + 1}</span>
                    {i < STEPS.length - 1 && <span style={{ width: 2, flex: '1 1 20px', minHeight: 20, background: '#D5DCE8' }} />}
                  </div>
                  <div style={{ paddingBottom: 18 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, lineHeight: '30px', color: C.navy }}>{st.title}</div>
                    <div style={{ fontSize: 13, lineHeight: 1.5, color: C.muted }}>{st.desc}</div>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
      <style>{`.mh-card:hover { box-shadow: 0 6px 20px rgba(0,32,91,0.12); } .mh-card:focus-visible { outline: 3px solid ${C.teal}; outline-offset: 2px; }`}</style>
    </Layout>
  )
}

const s = {
  hero: { position: 'relative', overflow: 'hidden', borderRadius: 24, background: C.navy, padding: '40px 40px 44px', color: C.white },
  heroTitle: { margin: '10px 0 0', fontSize: 38, lineHeight: 1.15, fontWeight: 700, letterSpacing: '-0.5px', color: C.white },
  heroText: { margin: '16px 0 0', fontSize: 16, lineHeight: 1.6, fontWeight: 500, color: '#E3EAF7' },
  card: { background: C.white, border: `1px solid ${C.border}`, borderRadius: 20, padding: '22px 24px' },
  h2: { margin: 0, fontSize: 18, fontWeight: 700, color: C.navy },
  sub: { margin: '6px 0 0', fontSize: 13, lineHeight: 1.5, color: C.muted },
  personCard: {
    display: 'flex', flexDirection: 'column', gap: 12, width: '100%', border: `1px solid ${C.border}`, borderRadius: 16,
    padding: 16, background: C.white, cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left',
  },
  avatar: { width: 40, height: 40, flexShrink: 0, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700, color: C.navy },
  chip: { flex: '1 1 110px', boxSizing: 'border-box', borderRadius: 12, padding: '10px 12px' },
  stepNum: { width: 30, height: 30, flexShrink: 0, borderRadius: '50%', fontSize: 13, fontWeight: 700, color: C.navy, display: 'flex', alignItems: 'center', justifyContent: 'center' },
}
