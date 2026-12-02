import { useState, useEffect } from 'react'
import { authFetch } from '../lib/authFetch'
import LoadingBar from './LoadingBar'

// Admin > History / Data > Feedback: bug reports and feedback sent from the "?" help menu. Read only.
const C = { navy: 'var(--cr-ink)', border: 'var(--cr-border)', muted: 'var(--cr-muted)', soft: 'var(--cr-soft)' }
const KIND = { bug: 'Bug', feedback: 'Feedback' }
const ROLE = { admin: 'Admin', admin_tools: 'Admin (tools)', mentor: 'Mentor coach', coach: 'Participant' }
const fmt = (d) => new Date(d).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })

export default function FeedbackReports() {
  const [rows, setRows] = useState(null)
  const [error, setError] = useState('')
  const [kind, setKind] = useState('all')

  useEffect(() => {
    let live = true
    authFetch('/api/user-actions?action=feedback-list', { method: 'POST' })
      .then(async (res) => {
        const j = await res.json()
        if (!res.ok) throw new Error(j.error || 'Could not load the feedback')
        if (live) setRows(j.data || [])
      })
      .catch((e) => live && setError(e.message))
    return () => { live = false }
  }, [])

  const shown = (rows || []).filter((r) => kind === 'all' || r.kind === kind)

  return (
    <div>
      <p style={{ fontSize: 13, color: C.muted, margin: '0 0 12px' }}>
        Bug reports and feedback sent from the ? button at the bottom right of every page.
      </p>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 14, flexWrap: 'wrap' }}>
        <select value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Filter by type"
          style={{ fontFamily: "'Montserrat', sans-serif", fontSize: 13, padding: '8px 10px', border: `1px solid ${C.border}`, borderRadius: 8 }}>
          <option value="all">Bugs and feedback</option>
          <option value="bug">Bugs only</option>
          <option value="feedback">Feedback only</option>
        </select>
        {rows && <span style={{ fontSize: 12.5, color: C.muted }}>{shown.length} message{shown.length === 1 ? '' : 's'}</span>}
      </div>
      {error && <div role="alert" style={{ color: 'var(--cr-error)', fontSize: 13, marginBottom: 8 }}>{error}</div>}
      {rows === null && !error && <LoadingBar />}
      {rows && shown.length === 0 && <div style={{ fontSize: 13, color: C.muted }}>Nothing here yet.</div>}
      {shown.map((r) => (
        <div key={r.id} style={{ border: `1px solid ${C.border}`, borderRadius: 10, padding: '12px 14px', marginBottom: 10, background: 'var(--cr-surface)' }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', marginBottom: 6 }}>
            <span style={{ fontSize: 11, fontWeight: 800, padding: '3px 10px', borderRadius: 10, background: r.kind === 'bug' ? 'var(--cr-tint-orange)' : 'var(--cr-tint-blue)', color: r.kind === 'bug' ? 'var(--cr-text-orange)' : 'var(--cr-text-blue)' }}>{KIND[r.kind] || r.kind}</span>
            {r.page_path && <span style={{ fontSize: 11.5, color: C.muted }}>Page: {r.page_path}</span>}
            <span style={{ fontSize: 11.5, color: C.muted, marginLeft: 'auto' }}>{fmt(r.created_at)}</span>
          </div>
          <div style={{ fontSize: 13, whiteSpace: 'pre-wrap', margin: '4px 0 8px' }}>{r.message}</div>
          <div style={{ fontSize: 12.5, color: C.navy }}>
            <strong>From:</strong> {r.name || r.email || 'Unknown'}{r.name && r.email ? ` (${r.email})` : ''}{r.role ? ` · ${ROLE[r.role] || r.role}` : ''}
          </div>
          {r.user_agent && <div style={{ fontSize: 11, color: C.muted, marginTop: 4 }}>{r.user_agent}</div>}
        </div>
      ))}
    </div>
  )
}
