import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { authFetch } from '../lib/authFetch'
import { emptyForm, missingItems, BEHAVIORS } from '../lib/sof/formSpec'
import { readSofFile } from '../lib/sof/readSofFile'

// Admin Tools > Participants > a participant: "Add SOF #n" on an empty form slot, for when the mentor coach did the
// observation outside the toolkit. Three ways in:
//  - Upload Word (.docx): ICF's form, read box by box (src/lib/sof/readSofFile.js)
//  - Upload PDF: ICF's form saved as a PDF, read from its text
//  - Fill in a blank form: an empty SOF with the mentor coach's name and email and the participant filled in
// It is saved as an ordinary SOF linked to the participant and form number, owned by this admin, and marked
// data.addedByAdmin, so the assigned mentor coach can open it read only and the Competency Review Form counts it.
// Then the normal Session Observation Form opens (?open=<id>) so the admin checks every answer.
const font = 'Montserrat, sans-serif'
const btn = (primary) => ({
  border: primary ? 'none' : '1px solid var(--cr-border-strong)', background: primary ? 'var(--cr-ink)' : 'var(--cr-surface)',
  color: primary ? 'var(--cr-surface)' : 'var(--cr-text)', borderRadius: 6, padding: '0.35rem 0.75rem', fontSize: '0.8rem',
  fontWeight: 600, cursor: 'pointer', fontFamily: font, textAlign: 'left',
})

export default function AdminSofAdd({ person, formNumber, mentor }) {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const fileRef = useRef(null)

  // The mentor coach's name and email go on the form (it is their observation), and the participant is the client.
  function prefill(form) {
    const a = { ...form.admin }
    if (!a.name.trim() && mentor?.name) a.name = mentor.name
    if (!a.email.trim() && mentor?.email) a.email = mentor.email
    if (!a.clientName.trim()) a.clientName = person.full_name
    return { ...form, admin: a }
  }

  async function create(form, addedByAdmin, note) {
    const complete = missingItems(form).length === 0
    const res = await authFetch('/api/user-actions?action=obs-save', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: `${person.full_name} - SOF #${formNumber} (${complete ? 'Complete' : 'Incomplete'})`,
        data: { form, turns: [], roles: {}, ai: null, active: 'A3.1', addedByAdmin },
        link: { participantId: person.id, formNumber },
      }),
    })
    const body = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(body.error || `Could not save it (status ${res.status})`)
    if (note) { try { sessionStorage.setItem('sofReadNote', JSON.stringify({ id: body.id, ...note })) } catch { /* ignore */ } }
    navigate(`/tools/session-observation?open=${encodeURIComponent(body.id)}`)
  }

  function pickFile(accept) {
    if (fileRef.current) { fileRef.current.accept = accept; fileRef.current.value = ''; fileRef.current.click() }
  }

  async function onFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setError(''); setBusy('read')
    try {
      const read = await readSofFile(file)
      const nothing = !BEHAVIORS.some((b) => read.form.ratings[b.id]) && !read.form.q.q1 && !read.form.q.q2
      if (nothing) throw new Error(read.warnings[0] || 'Nothing could be read from this file.')
      setBusy('save')
      await create(prefill(read.form), { kind: read.kind, file: file.name, at: new Date().toISOString() }, { summary: read.summary, warnings: read.warnings })
    } catch (err) {
      setError(err.message || 'This file could not be read.')
      setBusy('')
    }
  }

  async function blank() {
    setError(''); setBusy('save')
    try {
      const form = prefill(emptyForm())
      form.evidence = Object.fromEntries(BEHAVIORS.map((b) => [b.id, []]))
      await create(form, { kind: 'blank', file: '', at: new Date().toISOString() }, null)
    } catch (err) {
      setError(err.message)
      setBusy('')
    }
  }

  return (
    <div style={{ marginTop: 8, fontFamily: font }}>
      <input ref={fileRef} type="file" hidden onChange={onFile} accept=".docx" aria-label={`Upload SOF #${formNumber} for ${person.full_name}`} />
      {!open ? (
        <button style={btn(false)} onClick={() => setOpen(true)}>+ Add SOF #{formNumber}</button>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'stretch' }}>
          <button style={btn(true)} disabled={!!busy} onClick={() => pickFile('.docx')}>Upload Word (.docx)</button>
          <button style={btn(true)} disabled={!!busy} onClick={() => pickFile('.pdf')}>Upload PDF</button>
          <button style={btn(false)} disabled={!!busy} onClick={blank}>Fill in a blank form</button>
          <button style={{ ...btn(false), border: 'none', color: 'var(--cr-muted)' }} disabled={!!busy} onClick={() => { setOpen(false); setError('') }}>Cancel</button>
          {busy && <div style={{ fontSize: 12, color: 'var(--cr-muted)' }}>{busy === 'read' ? 'Reading the file…' : 'Saving…'}</div>}
        </div>
      )}
      {error && <div role="alert" style={{ marginTop: 6, fontSize: 12, color: 'var(--cr-error)', lineHeight: 1.45 }}>{error}</div>}
    </div>
  )
}
