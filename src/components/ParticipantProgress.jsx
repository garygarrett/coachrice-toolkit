import { useMemo } from 'react'
import { BEHAVIORS, COMPETENCIES, QUALIFIERS, RATINGS } from '../lib/sof/formSpec'
import { emptyReview, missingReviewItems } from '../lib/crf/crfSpec'
import { participantProgress, VERDICT } from '../lib/crf/readiness'

// Admin > Participants > one participant: how many SOFs their mentor coach has done, every behavior's
// rating on each SOF, and whether a Competency Review Form would pass with what is saved today.
const font = 'Montserrat, sans-serif'
const C = { navy: 'var(--cr-ink)', muted: 'var(--cr-muted)', border: 'var(--cr-border)', soft: 'var(--cr-soft)' }
const card = { background: 'var(--cr-surface)', border: `1px solid ${C.border}`, borderRadius: 10, padding: '16px 18px', marginBottom: 16 }
const ghost = { background: 'var(--cr-surface)', border: '1px solid var(--cr-border-strong)', borderRadius: 6, padding: '0.45rem 0.9rem', fontSize: '0.85rem', cursor: 'pointer', color: 'var(--cr-text)', fontFamily: font }
const th = { whiteSpace: 'nowrap', textAlign: 'left', padding: '0.55rem 0.7rem', background: C.soft, color: C.muted, fontWeight: 600, fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.04em', borderBottom: `1px solid ${C.border}` }
const td = { padding: '0.55rem 0.7rem', color: 'var(--cr-text)', fontSize: '0.84rem', borderBottom: `1px solid ${C.soft}`, verticalAlign: 'top' }
const fmt = (d) => (d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '')

const RATING_STYLE = {
  exceeds: { bg: 'var(--cr-tint-success)', fg: 'var(--cr-success)' },
  meets: { bg: 'var(--cr-tint-success)', fg: 'var(--cr-success)' },
  below: { bg: 'var(--cr-tint-orange)', fg: 'var(--cr-text-orange)' },
  does_not_meet: { bg: 'var(--cr-tint-red)', fg: 'var(--cr-text-red)' },
  na: { bg: C.soft, fg: C.muted },
}
const SHORT = { exceeds: 'Exceeds', meets: 'Meets', below: 'Below', does_not_meet: 'Does not meet', na: 'N/A' }
const RATING_HINT = Object.fromEntries(RATINGS.map((r) => [r.id, r.label]))

function Chip({ bg, fg, children, title }) {
  return <span title={title} style={{ display: 'inline-block', background: bg, color: fg, borderRadius: 999, padding: '2px 9px', fontSize: 11.5, fontWeight: 700, whiteSpace: 'nowrap' }}>{children}</span>
}

function RatingCell({ value }) {
  if (!value) return <span style={{ color: 'var(--cr-faint)' }}>—</span>
  const s = RATING_STYLE[value] || RATING_STYLE.na
  return <Chip bg={s.bg} fg={s.fg} title={RATING_HINT[value]}>{SHORT[value] || value}</Chip>
}

function ResultCell({ value }) {
  if (value === 'demonstrated') return <Chip bg="var(--cr-tint-success)" fg="var(--cr-success)">Demonstrated</Chip>
  if (value === 'not_yet') return <Chip bg="var(--cr-tint-orange)" fg="var(--cr-text-orange)">Not yet</Chip>
  return <Chip bg={C.soft} fg={C.muted}>Not rated</Chip>
}

export default function ParticipantProgress({ person, cohortName, mentorLabel, observations, review, mentorName, onBack, onOpenObservation, onOpenReview, busy }) {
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
                  <div style={{ fontSize: 12, color: C.muted }}>{mentorName[s.record.user_id] || 'Unknown mentor'} · {fmt(s.record.updated_at)}</div>
                  <button style={{ ...ghost, marginTop: 10, padding: '0.3rem 0.7rem' }} disabled={busy === `open-${s.record.id}`} onClick={() => onOpenObservation(s.record.id)}>Open</button>
                </>
              ) : <div style={{ margin: '6px 0', fontSize: 13, color: C.muted }}>Not started</div>}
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

      {/* Every behavior, every SOF */}
      <div style={card}>
        <h3 style={{ fontSize: '1rem', fontWeight: 700, color: C.navy, margin: '0 0 6px' }}>Skills evaluated</h3>
        <p style={{ fontSize: 12.5, color: C.muted, margin: '0 0 12px', lineHeight: 1.6 }}>
          A behavior counts as <strong>Demonstrated</strong> when any SOF rated it Meets or Exceeds, the same rule the Competency Review Form uses
          to fill itself in. Below, Does not meet, and N/A count as <strong>Not yet</strong>. In-progress SOFs are included.
        </p>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 720 }}>
            <thead>
              <tr>
                <th style={th}>Behavior</th>
                <th style={th}>SOF #1</th>
                <th style={th}>SOF #2</th>
                <th style={th}>SOF #3</th>
                <th style={th}>For the CRF</th>
              </tr>
            </thead>
            <tbody>
              <tr><td colSpan={5} style={{ ...td, background: 'var(--cr-tint-blue)', fontWeight: 700, color: C.navy }}>
                Competency 1. Demonstrates Ethical Practice
                <span style={{ float: 'right' }}>{p.c1 === 'yes' ? <Chip bg="var(--cr-tint-success)" fg="var(--cr-success)">Met</Chip> : p.c1 === 'no' ? <Chip bg="var(--cr-tint-red)" fg="var(--cr-text-red)">Not met</Chip> : <Chip bg={C.soft} fg={C.muted}>Not answered</Chip>}</span>
              </td></tr>
              {QUALIFIERS.map((q) => (
                <tr key={q.id}>
                  <td style={td}>{q.text}</td>
                  {[1, 2, 3].map((n) => {
                    const val = bySlot[n]?.form.q?.[q.id]
                    return <td key={n} style={td}>{val === 'observed' ? <Chip bg="var(--cr-tint-success)" fg="var(--cr-success)">Observed</Chip> : val === 'not_observed' ? <Chip bg="var(--cr-tint-red)" fg="var(--cr-text-red)">Not observed</Chip> : <span style={{ color: 'var(--cr-faint)' }}>—</span>}</td>
                  })}
                  <td style={td}></td>
                </tr>
              ))}
              {COMPETENCIES.map((c) => {
                const sum = p.competencies.find((x) => x.n === c.n)
                return [
                  <tr key={`h${c.n}`}><td colSpan={5} style={{ ...td, background: 'var(--cr-tint-blue)', fontWeight: 700, color: C.navy }}>
                    Competency {c.n}. {c.name}
                    <span style={{ float: 'right', display: 'flex', gap: 8, alignItems: 'center', fontWeight: 600, fontSize: 12, color: 'var(--cr-text)' }}>
                      {sum.demonstrated} demonstrated · {sum.needed} needed
                      {sum.met ? <Chip bg="var(--cr-tint-success)" fg="var(--cr-success)">Met</Chip> : <Chip bg="var(--cr-tint-orange)" fg="var(--cr-text-orange)">Not yet</Chip>}
                    </span>
                  </td></tr>,
                  ...BEHAVIORS.filter((b) => b.comp === c.n).map((b) => (
                    <tr key={b.id}>
                      <td style={td}><strong style={{ color: C.navy }}>{b.id}</strong> {b.text}</td>
                      {[1, 2, 3].map((n) => <td key={n} style={td}><RatingCell value={bySlot[n]?.form.ratings?.[b.id]} /></td>)}
                      <td style={td}><ResultCell value={p.statements[b.id]} /></td>
                    </tr>
                  )),
                ]
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
