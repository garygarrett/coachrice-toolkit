import { useEffect, useMemo, useRef, useState } from 'react'
import LoadingBar from './LoadingBar'
import ProgressGrid, { TriadFeedback } from './ProgressGrid'
import { authFetch } from '../lib/authFetch'
import { appConfirm } from '../lib/appConfirm'
import { BEHAVIORS, COMPETENCIES, matchParticipant, parseTriadText, readPdfText, triadNumberFromName } from '../lib/triads/triadSpec'

// Admin Tools > Participants > Observation Triads (full admins).
// Drop in a whole cohort's triad PDFs at once. Each PDF is read in this browser (nothing is uploaded until Save):
// the "Coach:" name picks the participant, the file name picks Triad #1 or #2, and every Observed / Not Observed
// and the assessor's feedback are filled in. The admin checks each row, fixes anything, and saves.
const font = 'Montserrat, sans-serif'
const C = { navy: 'var(--cr-ink)', muted: 'var(--cr-muted)', border: 'var(--cr-border)', soft: 'var(--cr-soft)' }
const card = { background: 'var(--cr-surface)', border: `1px solid ${C.border}`, borderRadius: 10, padding: '18px 20px', marginBottom: 16 }
const input = { padding: '0.45rem 0.6rem', border: '1px solid var(--cr-border-strong)', borderRadius: 6, fontSize: '0.86rem', fontFamily: font, background: 'var(--cr-surface)', color: 'var(--cr-text)' }
const btn = (primary, disabled) => ({
  padding: '0.5rem 1rem', borderRadius: 6, fontSize: '0.86rem', fontWeight: 600, fontFamily: font, cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.5 : 1,
  border: primary ? '1px solid var(--cr-ink)' : '1px solid var(--cr-border-strong)', background: primary ? 'var(--cr-ink)' : 'var(--cr-surface)', color: primary ? 'var(--cr-surface)' : 'var(--cr-text)',
})
const th = { textAlign: 'left', padding: '0.6rem 0.7rem', background: C.soft, color: C.muted, fontWeight: 600, fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.04em', borderBottom: `1px solid ${C.border}` }
const td = { padding: '0.6rem 0.7rem', color: 'var(--cr-text)', verticalAlign: 'top', fontSize: '0.86rem', borderBottom: `1px solid ${C.soft}` }
const az = (a, b) => String(a || '').localeCompare(String(b || ''), undefined, { sensitivity: 'base' })
const ITEMS = [
  { id: 'q1', label: 'Q1. Alignment with the ICF Code of Ethics' },
  { id: 'q2', label: 'Q2. Stays in the role of the coach' },
  { id: 'q3', label: 'Q3. Uses key coaching skills (triad form only)' },
  ...BEHAVIORS.map((b) => ({ id: b.id, label: `${b.id} ${b.text}` })),
]

async function call(action, body) {
  const res = await authFetch(`/api/user-actions?action=${action}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}),
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(json.error || `Something went wrong (status ${res.status})`)
  return json
}

let nextKey = 1

export default function TriadUpload() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [cohortId, setCohortId] = useState('')
  const [rows, setRows] = useState([]) // one per PDF dropped in
  const [openKey, setOpenKey] = useState(null) // the row being checked / edited
  const [saving, setSaving] = useState(false)
  const [viewing, setViewing] = useState(null) // participant id whose saved triads are shown
  // A saved triad being edited, or a new one typed in by hand: { participantId, name, triadNumber, parsed, isNew }
  const [editing, setEditing] = useState(null)
  const [editBusy, setEditBusy] = useState(false)
  const [editError, setEditError] = useState('')
  const editRef = useRef(null)
  const fileRef = useRef(null)

  const load = () => call('cohort-admin-load').then(setData).catch((e) => setError(e.message))
  useEffect(() => { load() }, [])

  const cohorts = useMemo(() => [...(data?.cohorts || [])].sort((a, b) => az(a.name, b.name)), [data])
  const cohortName = useMemo(() => Object.fromEntries(cohorts.map((c) => [c.id, c.name])), [cohorts])
  const people = useMemo(() => [...(data?.participants || [])].sort((a, b) => az(a.full_name, b.full_name)), [data])
  const pool = cohortId ? people.filter((p) => p.cohort_id === cohortId) : people // who PDFs may be matched to
  const saved = data?.triads || []
  const savedSlot = (pid, n) => saved.find((t) => t.participant_id === pid && t.triad_number === n)

  const patch = (key, change) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...change } : r)))

  async function addFiles(fileList) {
    const files = [...(fileList || [])].filter((f) => /\.pdf$/i.test(f.name) || f.type === 'application/pdf')
    if (!files.length) return
    const fresh = files.map((f) => ({ key: nextKey++, file: f, filename: f.name, status: 'reading' }))
    setRows((rs) => [...rs, ...fresh])
    for (const row of fresh) {
      try {
        const parsed = parseTriadText(await readPdfText(row.file))
        const m = matchParticipant(parsed.coachName, pool) || matchParticipant(row.filename.replace(/\.pdf$/i, '').split(/\s+-\s+/).pop(), pool)
        patch(row.key, {
          status: 'ready', parsed,
          participantId: m?.person.id || '', matchHow: m?.how || '',
          triadNumber: triadNumberFromName(row.filename) || 0,
        })
      } catch (e) {
        patch(row.key, { status: 'error', message: `Could not read this PDF: ${e.message}` })
      }
    }
  }

  // Problems that stop a row from being saved, and notes the admin should look at.
  function check(r, all) {
    if (r.status !== 'ready') return { blocked: true, notes: [] }
    const notes = []
    let blocked = false
    if (!r.participantId) { blocked = true; notes.push({ bad: true, text: 'Choose the participant' }) }
    if (!r.triadNumber) { blocked = true; notes.push({ bad: true, text: 'Choose Triad #1 or #2' }) }
    if (r.participantId && r.triadNumber && all.some((o) => o.key !== r.key && o.status === 'ready' && o.participantId === r.participantId && o.triadNumber === r.triadNumber)) {
      blocked = true; notes.push({ bad: true, text: 'Another PDF in this list is the same participant and triad' })
    }
    const missing = ITEMS.filter((i) => !r.parsed.ratings[i.id])
    if (missing.length) notes.push({ bad: false, text: `${missing.length} item${missing.length === 1 ? '' : 's'} not marked on the PDF: ${missing.map((i) => i.id.toUpperCase()).join(', ')}` })
    if (r.matchHow && r.matchHow !== 'name') notes.push({ bad: false, text: `Matched by ${r.matchHow}` })
    if (r.participantId && r.triadNumber && savedSlot(r.participantId, r.triadNumber)) notes.push({ bad: false, text: `Replaces the saved Triad #${r.triadNumber}` })
    return { blocked, notes }
  }

  const ready = rows.filter((r) => r.status === 'ready' && !check(r, rows).blocked)

  async function saveAll() {
    if (!ready.length) return
    const replacing = ready.filter((r) => savedSlot(r.participantId, r.triadNumber)).length
    if (replacing && !(await appConfirm({ title: 'Replace saved triads?', message: `${replacing} of these will replace a triad that is already saved. Continue?`, confirmLabel: 'Save and replace' }))) return
    setSaving(true); setError('')
    for (const r of ready) {
      patch(r.key, { status: 'saving' })
      try {
        const p = r.parsed
        await call('triad-save', {
          participantId: r.participantId, triadNumber: r.triadNumber, replace: true,
          triad: { coachName: p.coachName, assessor: p.assessor, date: p.date, ratings: p.ratings, strengths: p.strengths, suggestions: p.suggestions, ethicalConcerns: p.ethicalConcerns, filename: r.filename },
        })
        patch(r.key, { status: 'saved' })
      } catch (e) {
        patch(r.key, { status: 'ready', message: e.message })
      }
    }
    setSaving(false)
    load()
  }

  // Edit a saved triad, or start a blank one (no PDF) for an empty slot.
  function startEdit(person, n, t) {
    const parsed = t
      ? { coachName: t.coach_name || '', assessor: t.assessor || '', date: t.session_date || '', ratings: { ...(t.ratings || {}) }, strengths: t.strengths || '', suggestions: t.suggestions || '', ethicalConcerns: t.ethical_concerns || '' }
      : { coachName: person.full_name, assessor: '', date: '', ratings: {}, strengths: '', suggestions: '', ethicalConcerns: '' }
    setEditing({ participantId: person.id, name: person.full_name, triadNumber: n, parsed, isNew: !t, filename: t?.source_filename || '' })
    setEditError('')
    setTimeout(() => editRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
  }

  async function saveEdit() {
    if (!editing) return
    setEditBusy(true); setEditError('')
    try {
      const p = editing.parsed
      await call('triad-save', {
        participantId: editing.participantId, triadNumber: editing.triadNumber, replace: true,
        triad: { coachName: p.coachName, assessor: p.assessor, date: p.date, ratings: p.ratings, strengths: p.strengths, suggestions: p.suggestions, ethicalConcerns: p.ethicalConcerns, filename: editing.filename || (editing.isNew ? 'Entered by hand' : '') },
      })
      setEditing(null)
      load()
    } catch (e) { setEditError(e.message) }
    setEditBusy(false)
  }

  async function deleteTriad(t, name) {
    if (!(await appConfirm({ title: 'Delete triad?', message: `Delete Observation Triad #${t.triad_number} for ${name}? This cannot be undone.`, confirmLabel: 'Delete', danger: true }))) return
    try { await call('triad-delete', { id: t.id }); load() } catch (e) { setError(e.message) }
  }

  if (!data && !error) return <LoadingBar />

  const openRow = rows.find((r) => r.key === openKey && r.status === 'ready')
  const shownPeople = pool
  const viewPerson = viewing && people.find((p) => p.id === viewing)

  return (
    <div style={{ fontFamily: font }}>
      {error && <div style={{ background: 'var(--cr-tint-red)', color: 'var(--cr-error)', border: '1px solid var(--cr-border-red)', borderRadius: 8, padding: '10px 14px', fontSize: 13, marginBottom: 12 }}>{error}</div>}

      <div style={card}>
        <h2 style={{ fontSize: 18, fontWeight: 700, color: C.navy, margin: '0 0 6px' }}>Upload Observation Triad PDFs</h2>
        <p style={{ fontSize: 13, color: C.muted, margin: '0 0 14px', lineHeight: 1.6 }}>
          Drop in the filled triad forms (PDF), as many as you like. Each one is read on this computer: the <strong>Coach</strong> name picks the participant,
          a file name with &ldquo;Triad 1&rdquo; or &ldquo;Triad 2&rdquo; picks the triad, and every Observed / Not Observed and the assessor&rsquo;s feedback
          are filled in. Check the list, fix anything, then save. Mentor coaches see the results on each participant&rsquo;s page. Triads are never used by the
          Competency Review Form.
        </p>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', marginBottom: 14 }}>
          <label style={{ fontSize: 13, fontWeight: 600, color: C.navy }} htmlFor="triad-cohort">Match names in</label>
          <select id="triad-cohort" style={{ ...input, minWidth: 240 }} value={cohortId} onChange={(e) => setCohortId(e.target.value)}>
            <option value="">All cohorts</option>
            {cohorts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div
          role="button" tabIndex={0}
          onClick={() => fileRef.current?.click()}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileRef.current?.click() } }}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); addFiles(e.dataTransfer.files) }}
          style={{ border: '2px dashed var(--cr-border-strong)', borderRadius: 10, padding: 26, textAlign: 'center', cursor: 'pointer', background: C.soft }}
        >
          <div style={{ fontWeight: 700, color: C.navy }}>Click to choose triad PDFs, or drop them here</div>
          <div style={{ fontSize: 12, color: C.muted, marginTop: 4 }}>For example: Observation Triad 1 - Alex Duarte.pdf</div>
          <input ref={fileRef} type="file" accept=".pdf,application/pdf" multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = '' }} />
        </div>

        {rows.length > 0 && (
          <>
            <div style={{ overflowX: 'auto', marginTop: 16 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 820 }}>
                <thead>
                  <tr>
                    <th style={th}>PDF</th>
                    <th style={th}>Coach on the form</th>
                    <th style={th}>Participant</th>
                    <th style={th}>Triad</th>
                    <th style={th}>Check</th>
                    <th style={th} />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => {
                    const { notes } = check(r, rows)
                    return (
                      <tr key={r.key} style={r.key === openKey ? { background: 'var(--cr-tint-blue)' } : undefined}>
                        <td style={{ ...td, maxWidth: 220, wordBreak: 'break-word' }}>{r.filename}</td>
                        <td style={td}>
                          {r.status === 'reading' ? <span style={{ color: C.muted }}>Reading…</span>
                            : r.status === 'error' ? <span style={{ color: 'var(--cr-error)' }}>{r.message}</span>
                            : <>
                              <div style={{ fontWeight: 600 }}>{r.parsed.coachName || <span style={{ color: C.muted }}>No name found</span>}</div>
                              <div style={{ fontSize: 11.5, color: C.muted }}>{[r.parsed.assessor, r.parsed.date].filter(Boolean).join(' · ')}</div>
                            </>}
                        </td>
                        <td style={td}>
                          {r.status !== 'reading' && r.status !== 'error' && (
                            <select style={{ ...input, maxWidth: 220 }} value={r.participantId} disabled={r.status !== 'ready'}
                              onChange={(e) => patch(r.key, { participantId: e.target.value, matchHow: e.target.value ? 'name' : '' })} aria-label={`Participant for ${r.filename}`}>
                              <option value="">Choose…</option>
                              {(cohortId ? [{ id: cohortId }] : cohorts).map((c) => (
                                <optgroup key={c.id} label={cohortName[c.id] || 'Cohort'}>
                                  {people.filter((p) => p.cohort_id === c.id).map((p) => <option key={p.id} value={p.id}>{p.full_name}</option>)}
                                </optgroup>
                              ))}
                            </select>
                          )}
                        </td>
                        <td style={td}>
                          {r.status !== 'reading' && r.status !== 'error' && (
                            <select style={input} value={r.triadNumber || ''} disabled={r.status !== 'ready'}
                              onChange={(e) => patch(r.key, { triadNumber: Number(e.target.value) || 0 })} aria-label={`Triad number for ${r.filename}`}>
                              <option value="">—</option>
                              <option value="1">#1</option>
                              <option value="2">#2</option>
                            </select>
                          )}
                        </td>
                        <td style={{ ...td, fontSize: 12.5, minWidth: 200 }}>
                          {r.status === 'saved' && <span style={{ color: 'var(--cr-success)', fontWeight: 700 }}>Saved</span>}
                          {r.status === 'saving' && <span style={{ color: C.muted }}>Saving…</span>}
                          {r.status === 'ready' && (
                            <>
                              {notes.length === 0 && <span style={{ color: 'var(--cr-success)', fontWeight: 700 }}>All 23 items read</span>}
                              {notes.map((n) => <div key={n.text} style={{ color: n.bad ? 'var(--cr-error)' : 'var(--cr-text-orange)' }}>{n.text}</div>)}
                              {r.message && <div style={{ color: 'var(--cr-error)' }}>{r.message}</div>}
                            </>
                          )}
                        </td>
                        <td style={{ ...td, whiteSpace: 'nowrap' }}>
                          {r.status === 'ready' && <button style={{ ...btn(false), padding: '0.3rem 0.7rem' }} onClick={() => setOpenKey(openKey === r.key ? null : r.key)}>{openKey === r.key ? 'Close' : 'Check'}</button>}{' '}
                          {r.status !== 'saving' && <button style={{ ...btn(false), padding: '0.3rem 0.7rem' }} onClick={() => { setRows((rs) => rs.filter((x) => x.key !== r.key)); if (openKey === r.key) setOpenKey(null) }}>Remove</button>}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginTop: 14, flexWrap: 'wrap' }}>
              <button style={btn(true, !ready.length || saving)} disabled={!ready.length || saving} onClick={saveAll}>
                {saving ? 'Saving…' : `Save ${ready.length} triad${ready.length === 1 ? '' : 's'}`}
              </button>
              <button style={btn(false, saving)} disabled={saving} onClick={() => { setRows((rs) => rs.filter((r) => r.status !== 'saved')); setOpenKey(null) }}>Clear saved rows</button>
            </div>
          </>
        )}
      </div>

      {openRow && <TriadEditor row={openRow} onChange={(parsed) => patch(openRow.key, { parsed })} onClose={() => setOpenKey(null)} />}

      {/* What is saved */}
      <div style={card}>
        <h2 style={{ fontSize: 18, fontWeight: 700, color: C.navy, margin: '0 0 12px' }}>Saved Observation Triads{cohortId ? ` · ${cohortName[cohortId]}` : ''}</h2>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 640 }}>
            <thead><tr><th style={th}>Participant</th>{!cohortId && <th style={th}>Cohort</th>}<th style={th}>Triad #1</th><th style={th}>Triad #2</th></tr></thead>
            <tbody>
              {shownPeople.map((p) => (
                <tr key={p.id}>
                  <td style={{ ...td, fontWeight: 600 }}>
                    {[1, 2].some((n) => savedSlot(p.id, n))
                      ? <button type="button" style={{ background: 'none', border: 'none', padding: 0, font: 'inherit', fontWeight: 700, color: C.navy, textDecoration: 'underline', textUnderlineOffset: 3, cursor: 'pointer' }} onClick={() => setViewing(viewing === p.id ? null : p.id)}>{p.full_name}</button>
                      : p.full_name}
                  </td>
                  {!cohortId && <td style={td}>{cohortName[p.cohort_id] || ''}</td>}
                  {[1, 2].map((n) => {
                    const t = savedSlot(p.id, n)
                    return (
                      <td key={n} style={td}>
                        {t ? (
                          <span style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                            <span style={{ color: 'var(--cr-success)', fontWeight: 700 }}>Saved</span>
                            <span style={{ fontSize: 12, color: C.muted }}>{[t.session_date, t.assessor].filter(Boolean).join(' · ')}</span>
                            <button style={{ ...btn(false), padding: '0.2rem 0.55rem', fontSize: 12 }} onClick={() => startEdit(p, n, t)} aria-label={`Edit Triad #${n} for ${p.full_name}`}>Edit</button>
                            <button style={{ ...btn(false), padding: '0.2rem 0.55rem', fontSize: 12, color: 'var(--cr-danger)' }} onClick={() => deleteTriad(t, p.full_name)} aria-label={`Delete Triad #${n} for ${p.full_name}`}>Delete</button>
                          </span>
                        ) : (
                          <span style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                            <span style={{ color: C.muted }}>Not uploaded</span>
                            <button style={{ ...btn(false), padding: '0.2rem 0.55rem', fontSize: 12 }} onClick={() => startEdit(p, n, null)} aria-label={`Enter Triad #${n} for ${p.full_name} by hand`}>Enter manually</button>
                          </span>
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))}
              {shownPeople.length === 0 && <tr><td colSpan={4} style={{ ...td, textAlign: 'center', color: C.muted }}>No participants yet. Add them in Users / Access Codes &gt; Cohorts.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {editing && (
        <div ref={editRef}>
          <TriadEditor
            row={{ parsed: editing.parsed }}
            title={`${editing.isNew ? 'Enter' : 'Edit'} Observation Triad #${editing.triadNumber} for ${editing.name}`}
            onChange={(parsed) => setEditing((e) => ({ ...e, parsed }))}
            actions={(
              <span style={{ display: 'flex', gap: 8 }}>
                <button style={btn(false, editBusy)} disabled={editBusy} onClick={() => setEditing(null)}>Cancel</button>
                <button style={btn(true, editBusy)} disabled={editBusy} onClick={saveEdit}>{editBusy ? 'Saving…' : 'Save'}</button>
              </span>
            )}
            footer={editError && <div style={{ color: 'var(--cr-error)', fontSize: 13, marginTop: 10 }}>{editError}</div>}
          />
        </div>
      )}

      {viewPerson && (
        <div style={card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 12 }}>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: C.navy, margin: 0 }}>{viewPerson.full_name}: triads and SOFs</h2>
            <button style={btn(false)} onClick={() => setViewing(null)}>Close</button>
          </div>
          <ProgressGrid triads={saved.filter((t) => t.participant_id === viewPerson.id)} observations={(data?.observations || []).filter((o) => o.participant_id === viewPerson.id)} />
          <div style={{ marginTop: 16 }}><TriadFeedback triads={saved.filter((t) => t.participant_id === viewPerson.id)} /></div>
        </div>
      )}
    </div>
  )
}

// Check and fix what was read from one PDF before saving, edit a saved triad, or type one in by hand.
function TriadEditor({ row, onChange, onClose, title, actions, footer }) {
  const p = row.parsed
  const set = (change) => onChange({ ...p, ...change })
  const setRating = (id, v) => {
    const ratings = { ...p.ratings }
    if (v) ratings[id] = v; else delete ratings[id]
    set({ ratings })
  }
  const groups = [
    { label: 'Competency 1. Demonstrates Ethical Practice', items: ITEMS.slice(0, 3) },
    ...COMPETENCIES.map((c) => ({ label: `Competency ${c.n}. ${c.name}`, items: ITEMS.filter((i) => i.id.startsWith(`A${c.n}.`)) })),
  ]
  const box = { ...input, width: '100%', boxSizing: 'border-box' }
  return (
    <div style={{ ...card, borderColor: 'var(--cr-ink)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center', marginBottom: 10 }}>
        <h2 style={{ fontSize: 16, fontWeight: 800, color: C.navy, margin: 0 }}>{title || `Check: ${row.filename}`}</h2>
        {actions || <button style={btn(false)} onClick={onClose}>Done</button>}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10, marginBottom: 14 }}>
        <label style={{ fontSize: 12, fontWeight: 600, color: C.muted }}>Coach (as on the form)<input style={box} value={p.coachName} onChange={(e) => set({ coachName: e.target.value })} /></label>
        <label style={{ fontSize: 12, fontWeight: 600, color: C.muted }}>Assessor<input style={box} value={p.assessor} onChange={(e) => set({ assessor: e.target.value })} /></label>
        <label style={{ fontSize: 12, fontWeight: 600, color: C.muted }}>Date<input style={box} value={p.date} onChange={(e) => set({ date: e.target.value })} /></label>
      </div>
      {groups.map((g) => (
        <div key={g.label} style={{ marginBottom: 10 }}>
          <div style={{ fontSize: 12.5, fontWeight: 700, color: C.navy, background: 'var(--cr-tint-blue)', padding: '6px 10px', borderRadius: 6 }}>{g.label}</div>
          {g.items.map((i) => {
            const v = p.ratings[i.id] || ''
            return (
              <div key={i.id} style={{ display: 'flex', gap: 12, alignItems: 'center', justifyContent: 'space-between', padding: '6px 10px', borderBottom: `1px solid ${C.soft}`, fontSize: 13 }}>
                <span style={{ color: v ? 'var(--cr-text)' : 'var(--cr-text-orange)' }}>{i.label}</span>
                <span role="radiogroup" aria-label={i.label} style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                  {[['observed', 'Observed'], ['not_observed', 'Not observed']].map(([id, label]) => (
                    <button key={id} type="button" role="radio" aria-checked={v === id} onClick={() => setRating(i.id, v === id ? '' : id)}
                      style={{ ...btn(false), padding: '0.25rem 0.6rem', fontSize: 12, ...(v === id ? (id === 'observed'
                        ? { background: 'var(--cr-tint-success)', color: 'var(--cr-success)', borderColor: 'var(--cr-success)' }
                        : { background: 'var(--cr-tint-orange)', color: 'var(--cr-text-orange)', borderColor: 'var(--cr-text-orange)' }) : {}) }}>
                      {label}
                    </button>
                  ))}
                </span>
              </div>
            )
          })}
        </div>
      ))}
      {[['strengths', 'Coaching competency strengths'], ['suggestions', 'Suggestions for competency development'], ['ethicalConcerns', 'Ethical concerns (if any)']].map(([key, label]) => (
        <label key={key} style={{ display: 'block', fontSize: 12, fontWeight: 600, color: C.muted, marginTop: 10 }}>
          {label}
          <textarea style={{ ...box, minHeight: 70, resize: 'vertical', marginTop: 4 }} value={p[key]} onChange={(e) => set({ [key]: e.target.value })} />
        </label>
      ))}
      {footer}
      {actions && <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>{actions}</div>}
    </div>
  )
}
