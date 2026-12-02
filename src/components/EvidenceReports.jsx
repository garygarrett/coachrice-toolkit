import { useState, useEffect } from 'react'
import { authFetch } from '../lib/authFetch'
import ObservationViewer from './ObservationViewer'
import LoadingBar from './LoadingBar'

// Admin > History / Data > Evidence reports: AI evidence that mentor coaches marked as inaccurate.
// Each row shows the evidence, the reason, who reported it, and opens the full saved Session Observation Form
// (with its transcript) at the behavior that was reported. Read only.
const C = { navy: 'var(--cr-ink)', border: 'var(--cr-border)', muted: 'var(--cr-muted)', soft: 'var(--cr-soft)', orange: 'var(--cr-orange)' }
const REASONS = {
  not_evidence: 'Does not show this behavior',
  wrong_behavior: 'Fits a different behavior',
  wrong_speaker: 'Wrong speaker',
  quote_inaccurate: 'Quote does not match the transcript',
  other: 'Something else',
}
const fmt = (d) => new Date(d).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })

export default function EvidenceReports() {
  const [rows, setRows] = useState(null)
  const [error, setError] = useState('')
  const [reason, setReason] = useState('all')
  const [record, setRecord] = useState(null) // { data, focusId }
  const [opening, setOpening] = useState('')

  useEffect(() => {
    let live = true
    authFetch('/api/user-actions?action=evidence-report-list', { method: 'POST' })
      .then(async (res) => {
        const j = await res.json()
        if (!res.ok) throw new Error(j.error || 'Could not load the reports')
        if (live) setRows(j.data || [])
      })
      .catch((e) => live && setError(e.message))
    return () => { live = false }
  }, [])

  async function open(r) {
    setOpening(r.id); setError('')
    try {
      const res = await authFetch('/api/user-actions?action=obs-admin-get', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: r.draft_id }),
      })
      const j = await res.json()
      if (!res.ok) throw new Error(j.error || 'Could not open that observation')
      setRecord({ data: j, focusId: r.behavior_id })
    } catch (e) { setError(e.message) }
    setOpening('')
  }

  if (record) return <ObservationViewer record={record.data} focusId={record.focusId} onBack={() => setRecord(null)} />

  const shown = (rows || []).filter((r) => reason === 'all' || r.reason === reason)

  return (
    <div>
      <p style={{ fontSize: 13, color: C.muted, margin: '0 0 12px' }}>
        Evidence the AI found that a mentor coach marked as inaccurate (thumbs-down on the Session Observation Form). Use these to improve the model.
      </p>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 14, flexWrap: 'wrap' }}>
        <select value={reason} onChange={(e) => setReason(e.target.value)} aria-label="Filter by reason"
          style={{ fontFamily: "'Montserrat', sans-serif", fontSize: 13, padding: '8px 10px', border: `1px solid ${C.border}`, borderRadius: 8 }}>
          <option value="all">All reasons</option>
          {Object.entries(REASONS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
        {rows && <span style={{ fontSize: 12.5, color: C.muted }}>{shown.length} report{shown.length === 1 ? '' : 's'}</span>}
      </div>
      {error && <div role="alert" style={{ color: 'var(--cr-error)', fontSize: 13, marginBottom: 8 }}>{error}</div>}
      {rows === null && !error && <LoadingBar />}
      {rows && shown.length === 0 && <div style={{ fontSize: 13, color: C.muted }}>No reports yet.</div>}
      {shown.map((r) => (
        <div key={r.id} style={{ border: `1px solid ${C.border}`, borderRadius: 10, padding: '12px 14px', marginBottom: 10, background: 'var(--cr-surface)' }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', marginBottom: 6 }}>
            <span style={{ fontSize: 11, fontWeight: 800, padding: '3px 10px', borderRadius: 10, background: C.navy, color: 'var(--cr-surface)' }}>{r.behavior_id}</span>
            <span style={{ fontSize: 11, fontWeight: 800, padding: '3px 10px', borderRadius: 10, background: 'var(--cr-tint-orange)', color: 'var(--cr-text-orange)' }}>{REASONS[r.reason] || r.reason}</span>
            <span style={{ fontSize: 11.5, color: C.muted, marginLeft: 'auto' }}>{fmt(r.created_at)}</span>
          </div>
          <div style={{ fontSize: 12, fontWeight: 700, color: C.navy }}>Evidence shown</div>
          <div style={{ fontSize: 13, background: C.soft, borderRadius: 8, padding: '8px 10px', margin: '3px 0 8px', whiteSpace: 'pre-wrap' }}>{r.evidence_text || r.ai_quote || '(not recorded)'}</div>
          {r.note && (
            <>
              <div style={{ fontSize: 12, fontWeight: 700, color: C.navy }}>Mentor coach&rsquo;s note</div>
              <div style={{ fontSize: 13, margin: '3px 0 8px', whiteSpace: 'pre-wrap' }}>{r.note}</div>
            </>
          )}
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ fontSize: 12.5, color: C.navy }}>
              <strong>Mentor coach:</strong> {r.mentor_name || r.mentor_email || 'Unknown'}{r.mentor_name && r.mentor_email ? ` (${r.mentor_email})` : ''}
            </div>
            <div style={{ marginLeft: 'auto' }}>
              {r.draft_available ? (
                <button onClick={() => open(r)} disabled={opening === r.id}
                  style={{ fontFamily: "'Montserrat', sans-serif", fontWeight: 700, fontSize: 12.5, color: C.navy, background: 'var(--cr-surface)', border: `1px solid ${C.navy}`, borderRadius: 8, padding: '7px 14px', cursor: 'pointer' }}>
                  {opening === r.id ? 'Opening…' : 'View full SOF and transcript'}
                </button>
              ) : (
                <span style={{ fontSize: 12, color: C.muted }}>Saved observation no longer available</span>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
