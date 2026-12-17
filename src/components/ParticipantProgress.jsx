import { useMemo } from 'react'
import { emptyReview, missingReviewItems } from '../lib/crf/crfSpec'
import { participantProgress, VERDICT } from '../lib/crf/readiness'
import ProgressGrid, { TriadFeedback } from './ProgressGrid'
import { useNavigate } from 'react-router-dom'
import AdminSofAdd from './AdminSofAdd'

// Admin > Participants > one participant: how many SOFs their mentor coach has done, every behavior's
// rating on each SOF, and whether a Competency Review Form would pass with what is saved today.
const font = 'Montserrat, sans-serif'
const C = { navy: 'var(--cr-ink)', muted: 'var(--cr-muted)', border: 'var(--cr-border)', soft: 'var(--cr-soft)' }
const card = { background: 'var(--cr-surface)', border: `1px solid ${C.border}`, borderRadius: 10, padding: '16px 18px', marginBottom: 16 }
const ghost = { background: 'var(--cr-surface)', border: '1px solid var(--cr-border-strong)', borderRadius: 6, padding: '0.45rem 0.9rem', fontSize: '0.85rem', cursor: 'pointer', color: 'var(--cr-text)', fontFamily: font }
const fmt = (d) => (d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '')

function Chip({ bg, fg, children, title }) {
  return <span title={title} style={{ display: 'inline-block', background: bg, color: fg, borderRadius: 999, padding: '2px 9px', fontSize: 11.5, fontWeight: 700, whiteSpace: 'nowrap' }}>{children}</span>
}

function ResultCell({ value }) {
  if (value === 'demonstrated') return <Chip bg="var(--cr-tint-success)" fg="var(--cr-success)">Demonstrated</Chip>
  if (value === 'not_yet') return <Chip bg="var(--cr-tint-orange)" fg="var(--cr-text-orange)">Not yet</Chip>
  return <Chip bg={C.soft} fg={C.muted}>Not rated</Chip>
}

// mentor: { name, email } of the assigned mentor coach (goes on SOFs an admin adds). myId: the signed-in admin, who can
// edit the SOFs they added.
export default function ParticipantProgress({ person, cohortName, mentorLabel, observations, triads, review, mentorName, onBack, onOpenObservation, onOpenReview, busy, mentor, myId }) {
  const navigate = useNavigate()
  const p = useMemo(() => participantProgress(observations), [observations])
  const bySlot = Object.fromEntries(p.sofs.map((s) => [s.formNumber, s]))
  const v = VERDICT[p.verdict]
  const reviewDone = review ? missingReviewItems({ ...emptyReview(), ...(review.review || {}) }).length === 0 : false
  const reviewOverall = review?.review?.overall

  const basis = [p.completeCount && `${p.completeCount} complete`, p.inProgressCount && `${p.inProgressCount} in progress`].filter(Boolean).join(', ')

  return (
    <div style={{ fontFamily: font }}>
      <button style={{ ...ghost, marginBottom: 14 }} onClick={onBack}>← Back to participants</button>

      <div style={card}>
        <h2 style={{ fontSize: '1.4rem', fontWeight: 700, color: C.navy, margin: 0 }}>{person.full_name}</h2>
        <p style={{ fontSize: 13, color: C.muted, margin: '6px 0 0' }}>{cohortName} · Mentor coach: {mentorLabel}</p>
      </div>

      {/* Would they pass a CRF today? */}
      <div style={{ ...card, background: v.tint, borderColor: v.border }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
          <span style={{ fontSize: '1.15rem', fontWeight: 800, color: v.color }}>{v.label}</span>
          <span style={{ fontSize: 13, color: 'var(--cr-text)' }}>
            {p.verdict === 'none'
              ? 'Their mentor coach has not saved a Session Observation Form for them yet.'
              : `Based on ${p.sofs.length} saved SOF${p.sofs.length === 1 ? '' : 's'} (${basis}).`}
          </span>
        </div>
        {p.verdict !== 'none' && (
          <>
            <div style={{ display: 'flex', gap: 22, flexWrap: 'wrap', marginTop: 12, fontSize: 13, color: 'var(--cr-text)' }}>
              <span><strong>{p.metCount} of {p.competencies.length}</strong> competencies (3–8) met</span>
              <span>Competency 1: <strong>{p.c1 === 'yes' ? 'Yes' : p.c1 === 'no' ? 'No' : 'Not answered yet'}</strong></span>
              <span><strong>{p.evaluated} of {p.behaviorTotal}</strong> behaviors rated</span>
            </div>
            {p.reasons.length > 0 && (
              <ul style={{ margin: '10px 0 0', paddingLeft: 20, fontSize: 13, color: 'var(--cr-text)', lineHeight: 1.6 }}>
                {p.reasons.map((r) => <li key={r}>{r}</li>)}
              </ul>
            )}
          </>
        )}
      </div>

      {/* The four forms */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 12, marginBottom: 16 }}>
        {[1, 2, 3].map((n) => {
          const s = bySlot[n]
          return (
            <div key={n} style={{ ...card, marginBottom: 0 }}>
              <div style={{ fontWeight: 800, color: C.navy }}>SOF #{n}</div>
              {s ? (
                <>
                  <div style={{ margin: '6px 0' }}>{s.complete ? <Chip bg="var(--cr-tint-success)" fg="var(--cr-success)">Complete</Chip> : <Chip bg="var(--cr-tint-orange)" fg="var(--cr-text-orange)">In progress</Chip>}</div>
                  <div style={{ fontSize: 12, color: C.muted }}>
                    {s.record.added ? `Added by ${mentorName[s.record.user_id] || 'an admin'}${s.record.added.kind === 'blank' ? '' : ` from ${s.record.added.kind === 'pdf' ? 'a PDF' : 'a Word file'}`}` : mentorName[s.record.user_id] || 'Unknown mentor'} · {fmt(s.record.updated_at)}
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
                    <button style={{ ...ghost, padding: '0.3rem 0.7rem' }} disabled={busy === `open-${s.record.id}`} onClick={() => onOpenObservation(s.record.id)}>Open</button>
                    {s.record.added && s.record.user_id === myId && (
                      <button style={{ ...ghost, padding: '0.3rem 0.7rem' }} onClick={() => navigate(`/tools/session-observation?open=${encodeURIComponent(s.record.id)}`)}>Edit</button>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <div style={{ margin: '6px 0', fontSize: 13, color: C.muted }}>Not started</div>
                  <AdminSofAdd person={person} formNumber={n} mentor={mentor} />
                </>
              )}
            </div>
          )
        })}
        <div style={{ ...card, marginBottom: 0 }}>
          <div style={{ fontWeight: 800, color: C.navy }}>Competency Review</div>
          {review ? (
            <>
              <div style={{ margin: '6px 0', display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {reviewDone ? <Chip bg="var(--cr-tint-success)" fg="var(--cr-success)">Complete</Chip> : <Chip bg="var(--cr-tint-orange)" fg="var(--cr-text-orange)">In progress</Chip>}
                {reviewOverall && <Chip bg={C.soft} fg={C.navy}>{reviewOverall === 'demonstrated' ? 'Overall: Demonstrated' : 'Overall: Not yet'}</Chip>}
              </div>
              <div style={{ fontSize: 12, color: C.muted }}>{mentorName[review.user_id] || 'Unknown mentor'} · {fmt(review.updated_at)}</div>
              <button style={{ ...ghost, marginTop: 10, padding: '0.3rem 0.7rem' }} disabled={busy === `open-${review.id}`} onClick={() => onOpenReview(review.id)}>Open</button>
            </>
          ) : <div style={{ margin: '6px 0', fontSize: 13, color: C.muted }}>Not started</div>}
        </div>
      </div>

      {/* Every behavior: Observation Triads #1-#2, then SOF #1-#3 */}
      <div style={card}>
        <h3 style={{ fontSize: '1rem', fontWeight: 700, color: C.navy, margin: '0 0 6px' }}>Skills over time</h3>
        <p style={{ fontSize: 12.5, color: C.muted, margin: '0 0 12px', lineHeight: 1.6 }}>
          The two Observation Triads come before mentor coaching and are shown for reference only: the Competency Review Form never uses them.
          For the CRF column, a behavior is <strong>Demonstrated</strong> when any SOF rated it Meets or Exceeds (the rule the review uses to fill
          itself in); Below, Does not meet, and N/A count as <strong>Not yet</strong>. In-progress SOFs are included.
        </p>
        <ProgressGrid
          triads={triads}
          observations={p.sofs.map((s) => ({ form_number: s.formNumber, form: s.form }))}
          extraColumn={{ label: 'For the CRF', render: (id) => (id === 'q1' || id === 'q2' ? null : <ResultCell value={p.statements[id]} />) }}
        />
      </div>

      {triads?.length > 0 && (
        <div style={card}>
          <h3 style={{ fontSize: '1rem', fontWeight: 700, color: C.navy, margin: '0 0 12px' }}>Observation Triad feedback</h3>
          <TriadFeedback triads={triads} />
        </div>
      )}
    </div>
  )
}
