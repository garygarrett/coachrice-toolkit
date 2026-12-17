import { useEffect, useMemo, useState } from 'react'
import Layout from '../components/Layout'
import LoadingBar from '../components/LoadingBar'
import CompetencyByCode from '../components/CompetencyByCode'
import ParticipantProgress from '../components/ParticipantProgress'
import ObservationViewer from '../components/ObservationViewer'
import ReviewViewer from '../components/ReviewViewer'
import TriadUpload from '../components/TriadUpload'
import { authFetch } from '../lib/authFetch'
import { useAuth } from '../context/AuthContext'
import { participantProgress, VERDICT } from '../lib/crf/readiness'

// Admin Tools > Participants (full admins). Three tabs:
//  - Cohort participants: every cohort participant with their SOF count, behaviors rated, and whether a
//    Competency Review Form would pass today. Click a name for the full picture (ParticipantProgress).
//  - Observation Triads: upload the triad PDFs (TriadUpload), several at once.
//  - Student access codes: the competency bars per student code (moved here from History / Data).
// Admin > Users / Access Codes > Cohorts stays as the high-level setup view. No new API action: this
// reads cohort-admin-load and list-analyses, which already exist.
const font = 'Montserrat, sans-serif'
const C = { navy: 'var(--cr-ink)', muted: 'var(--cr-muted)', border: 'var(--cr-border)', soft: 'var(--cr-soft)' }
const card = { background: 'var(--cr-surface)', border: `1px solid ${C.border}`, borderRadius: 10, padding: '18px 20px', marginBottom: 16 }
const input = { padding: '0.55rem 0.75rem', border: '1px solid var(--cr-border-strong)', borderRadius: 6, fontSize: '0.9rem', fontFamily: font, background: 'var(--cr-surface)', color: 'var(--cr-text)' }
const th = { textAlign: 'left', padding: '0.7rem 0.9rem', background: C.soft, color: C.muted, fontWeight: 600, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.04em', borderBottom: `1px solid ${C.border}` }
const td = { padding: '0.7rem 0.9rem', color: 'var(--cr-text)', verticalAlign: 'middle', fontSize: '0.88rem', borderBottom: `1px solid ${C.soft}` }
const tabBar = { display: 'flex', gap: 0, background: 'var(--cr-surface)', borderRadius: 10, marginBottom: 20, padding: 4 }
const tabBtn = { padding: '0.85rem 1.25rem', border: 'none', background: 'none', borderRadius: 8, fontSize: '0.9rem', fontWeight: 500, cursor: 'pointer', color: C.muted, fontFamily: font }
const tabOn = { background: 'var(--cr-tint-blue)', color: C.navy, fontWeight: 600 }
const az = (a, b) => String(a || '').localeCompare(String(b || ''), undefined, { sensitivity: 'base' })
const COHORT_KEY = 'coachrice-admin-participants-cohort'

async function call(action, body) {
  const res = await authFetch(`/api/user-actions?action=${action}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}),
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(json.error || `Something went wrong (status ${res.status})`)
  return json
}

export default function AdminParticipants() {
  const [tab, setTab] = useState('cohort')
  return (
    <Layout themed active="admin-participants" pageTitle="Participants">
      <div style={{ fontFamily: font }}>
        <div style={tabBar}>
          {[['cohort', 'Cohort participants'], ['triads', 'Observation Triads'], ['codes', 'Student access codes']].map(([id, label]) => (
            <button key={id} onClick={() => setTab(id)} style={{ ...tabBtn, ...(tab === id ? tabOn : {}) }}>{label}</button>
          ))}
        </div>
        {tab === 'cohort' ? <CohortParticipants /> : tab === 'triads' ? <TriadUpload /> : <StudentCodes />}
      </div>
    </Layout>
  )
}

function StudentCodes() {
  const [analyses, setAnalyses] = useState([])
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    (async () => {
      try {
        const res = await authFetch('/api/access-codes?action=list-analyses')
        const data = await res.json()
        setAnalyses(data.analyses || [])
      } catch (err) {
        console.error('Error loading student analyses:', err)
      } finally {
        setLoading(false)
      }
    })()
  }, [])
  return (
    <div style={card}>
      <h2 style={{ fontSize: 18, fontWeight: 700, color: C.navy, margin: '0 0 16px' }}>Competency by student access code</h2>
      <CompetencyByCode analyses={analyses} loading={loading} />
    </div>
  )
}

function CohortParticipants() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [cohortId, setCohortId] = useState(() => { try { return sessionStorage.getItem(COHORT_KEY) || '' } catch { return '' } })
  const [search, setSearch] = useState('')
  // ?person=<id> (coming back from an SOF an admin added) opens that participant.
  const [personId, setPersonId] = useState(() => new URLSearchParams(window.location.search).get('person') || null)
  const { profile } = useAuth()
  const [record, setRecord] = useState(null)
  const [reviewRecord, setReviewRecord] = useState(null)
  const [busy, setBusy] = useState('')

  useEffect(() => {
    call('cohort-admin-load').then(setData).catch((e) => setError(e.message))
  }, [])

  const cohorts = useMemo(() => [...(data?.cohorts || [])].sort((a, b) => az(a.name, b.name)), [data])
  const cohortName = useMemo(() => Object.fromEntries(cohorts.map((c) => [c.id, c.name])), [cohorts])
  const mentorName = useMemo(() => Object.fromEntries((data?.mentors || []).map((m) => [m.id, m.full_name || m.email])), [data])
  const codeName = useMemo(() => Object.fromEntries((data?.pendingCodes || []).map((c) => [c.id, `${c.label} (not signed up yet)`])), [data])
  const mentorLabel = (p) => (p.mentor_id ? mentorName[p.mentor_id] || 'Unknown' : p.mentor_code_id ? codeName[p.mentor_code_id] || 'Not signed up yet' : 'Unassigned')

  // Each participant's saved SOFs and CRF, and their progress worked out once.
  const rows = useMemo(() => {
    if (!data) return []
    const obsBy = {}
    ;(data.observations || []).forEach((o) => { (obsBy[o.participant_id] ||= []).push(o) })
    const reviewBy = Object.fromEntries((data.reviews || []).map((r) => [r.participant_id, r]))
    return (data.participants || []).map((p) => ({
      person: p,
      observations: obsBy[p.id] || [],
      review: reviewBy[p.id] || null,
      triads: (data.triads || []).filter((t) => t.participant_id === p.id),
      progress: participantProgress(obsBy[p.id] || []),
    }))
  }, [data])

  const pickCohort = (id) => { setCohortId(id); try { sessionStorage.setItem(COHORT_KEY, id) } catch { /* ignore */ } }
  const cohortOk = !cohortId || cohorts.some((c) => c.id === cohortId)
  const shown = rows
    .filter((r) => (!cohortId || !cohortOk || r.person.cohort_id === cohortId))
    .filter((r) => !search.trim() || r.person.full_name.toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a, b) => az(a.person.full_name, b.person.full_name))

  async function open(kind, id) {
    setBusy(`open-${id}`); setError('')
    try {
      if (kind === 'obs') setRecord(await call('obs-admin-get', { id }))
      else setReviewRecord(await call('crf-admin-get', { id }))
    } catch (e) { setError(e.message) }
    setBusy('')
  }

  if (record) return <ObservationViewer record={record} onBack={() => setRecord(null)} />
  if (reviewRecord) return <ReviewViewer record={reviewRecord} onBack={() => setReviewRecord(null)} />

  const current = personId && rows.find((r) => r.person.id === personId)
  if (current) {
    return (
      <>
        {error && <ErrorBox text={error} />}
        <ParticipantProgress
          person={current.person}
          cohortName={cohortName[current.person.cohort_id] || 'No cohort'}
          mentorLabel={mentorLabel(current.person)}
          observations={current.observations}
          triads={current.triads}
          review={current.review}
          mentorName={mentorName}
          mentor={(() => { const m = (data?.mentors || []).find((x) => x.id === current.person.mentor_id); return m ? { name: m.full_name || '', email: m.email || '' } : null })()}
          myId={profile?.id}
          busy={busy}
          onBack={() => { setPersonId(null); if (window.location.search) window.history.replaceState(null, '', window.location.pathname) }}
          onOpenObservation={(id) => open('obs', id)}
          onOpenReview={(id) => open('crf', id)}
        />
      </>
    )
  }

  const counts = { pass: 0, not_yet: 0, none: 0 }
  shown.forEach((r) => { counts[r.progress.verdict] += 1 })

  return (
    <>
      {error && <ErrorBox text={error} />}
      {!data && !error && <LoadingBar />}
      {data && (
        <>
          <div style={card}>
            <p style={{ fontSize: 13, color: C.muted, margin: '0 0 12px', lineHeight: 1.6 }}>
              Click a participant to see every SOF their mentor coach has saved, which behaviors have been rated, and whether they
              would pass a Competency Review Form with what is saved today. To add participants or change mentor coaches, use
              Users / Access Codes &gt; Cohorts.
            </p>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
              <select style={{ ...input, minWidth: 240 }} value={cohortOk ? cohortId : ''} onChange={(e) => pickCohort(e.target.value)} aria-label="Cohort">
                <option value="">All cohorts</option>
                {cohorts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <input style={{ ...input, flex: '1 1 200px', maxWidth: 300 }} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name" aria-label="Search participants" />
              <span style={{ fontSize: 13, color: C.muted }}>
                {shown.length} participant{shown.length === 1 ? '' : 's'} · <span style={{ color: VERDICT.pass.color, fontWeight: 700 }}>{counts.pass} on track</span> ·{' '}
                <span style={{ color: VERDICT.not_yet.color, fontWeight: 700 }}>{counts.not_yet} not yet</span> · {counts.none} with no SOFs
              </span>
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', background: 'var(--cr-surface)', borderRadius: 10, overflow: 'hidden', border: `1px solid ${C.border}`, minWidth: 820 }}>
              <thead>
                <tr>
                  <th style={th}>Participant</th>
                  {!cohortId && <th style={th}>Cohort</th>}
                  <th style={th}>Mentor coach</th>
                  <th style={th}>SOFs</th>
                  <th style={th}>Behaviors rated</th>
                  <th style={th}>Competencies 3–8 met</th>
                  <th style={th}>CRF readiness</th>
                </tr>
              </thead>
              <tbody>
                {shown.map(({ person, progress: pr }) => {
                  const v = VERDICT[pr.verdict]
                  return (
                    <tr key={person.id} className="wb-person" style={{ cursor: 'pointer' }} onClick={() => setPersonId(person.id)}
                      tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setPersonId(person.id) } }}>
                      <td style={{ ...td, fontWeight: 700, color: C.navy, textDecoration: 'underline', textUnderlineOffset: 3 }}>{person.full_name}</td>
                      {!cohortId && <td style={td}>{cohortName[person.cohort_id] || ''}</td>}
                      <td style={td}>{mentorLabel(person)}</td>
                      <td style={td}>
                        {pr.sofs.length ? (
                          <>{pr.completeCount} complete{pr.inProgressCount ? <span style={{ color: 'var(--cr-text-orange)' }}> · {pr.inProgressCount} in progress</span> : ''}</>
                        ) : <span style={{ color: C.muted }}>None yet</span>}
                      </td>
                      <td style={td}>{pr.sofs.length ? `${pr.evaluated} of ${pr.behaviorTotal}` : '—'}</td>
                      <td style={td}>{pr.sofs.length ? `${pr.metCount} of ${pr.competencies.length}` : '—'}</td>
                      <td style={td}>
                        <span style={{ display: 'inline-block', background: v.tint, color: v.color, border: `1px solid ${v.border}`, borderRadius: 999, padding: '2px 10px', fontSize: 12, fontWeight: 700 }}>{v.label}</span>
                      </td>
                    </tr>
                  )
                })}
                {shown.length === 0 && (
                  <tr><td colSpan={7} style={{ ...td, textAlign: 'center', color: C.muted }}>
                    {rows.length ? 'No participants match.' : 'No cohort participants yet. Add them in Users / Access Codes > Cohorts.'}
                  </td></tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  )
}

function ErrorBox({ text }) {
  return <div style={{ background: 'var(--cr-tint-red)', color: 'var(--cr-error)', border: '1px solid var(--cr-border-red)', borderRadius: 8, padding: '10px 14px', fontSize: 13, marginBottom: 12 }}>{text}</div>
}
