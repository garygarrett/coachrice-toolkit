import { useEffect, useState } from 'react'
import ProgressGrid, { TriadFeedback } from './ProgressGrid'
import { authFetch } from '../lib/authFetch'

// Mentor coach's participant page (/tools/session-observation?person=<id>), under the four form cards:
// the participant's Observation Triads #1-#2 and SOFs #1-#3 side by side, then the triad assessors' feedback.
// Data: participant-progress (only for a participant assigned to this account; full admins: any).
const font = 'Montserrat, sans-serif'
const C = { navy: 'var(--cr-ink)', muted: 'var(--cr-muted)', border: 'var(--cr-border)' }
const card = { background: 'var(--cr-surface)', border: `1px solid ${C.border}`, borderRadius: 12, padding: 22, marginBottom: 18 }

export default function ParticipantSkills({ participantId, refreshKey }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let live = true
    setError('')
    authFetch('/api/user-actions?action=participant-progress', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ participantId }),
    })
      .then(async (res) => {
        const json = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(json.error || 'Could not load this participant’s progress')
        if (live) setData(json)
      })
      .catch((e) => live && setError(e.message))
    return () => { live = false }
  }, [participantId, refreshKey])

  return (
    <div style={{ fontFamily: font }}>
      <div style={card} data-tour="person-skills">
        <h2 style={{ fontSize: 16, color: C.navy, margin: '0 0 6px', fontWeight: 800 }}>Skills over time</h2>
        <p style={{ fontSize: 12.5, color: C.muted, margin: '0 0 14px', lineHeight: 1.6 }}>
          Every qualifier and behavior across the two Observation Triads (before mentor coaching) and SOF #1 to #3, including SOFs that are still in progress.
          The triads are here for reference only: the Competency Review Form does not use them. &ldquo;Change&rdquo; compares the first rating with the latest one.
        </p>
        {error && <div style={{ color: 'var(--cr-error)', fontSize: 13 }}>{error}</div>}
        {!data && !error && <div style={{ fontSize: 13, color: C.muted }}>Loading…</div>}
        {data && <ProgressGrid triads={data.triads} observations={data.observations} />}
        {data && !data.triads.length && (
          <p style={{ fontSize: 12.5, color: C.muted, margin: '12px 0 0' }}>No Observation Triads have been uploaded for this participant yet. CoachRICE staff add them.</p>
        )}
      </div>
      {data?.triads.length > 0 && (
        <div style={card} data-tour="person-triad-feedback">
          <h2 style={{ fontSize: 16, color: C.navy, margin: '0 0 12px', fontWeight: 800 }}>Observation Triad feedback</h2>
          <TriadFeedback triads={data.triads} />
        </div>
      )}
    </div>
  )
}
