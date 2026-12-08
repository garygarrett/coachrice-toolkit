import { useMemo } from 'react'
import { BEHAVIORS, COMPETENCIES, QUALIFIERS, STAGES, buildProgress, cellLabel, rowTrend } from '../lib/triads/triadSpec'

// One participant's skills across five forms: Observation Triad #1, #2 (before mentor coaching) and SOF #1, #2, #3.
// Each cell shows the form's own rating, colored on one shared scale: green = demonstrated (Observed, Exceeds, Meets),
// orange = not yet (Not Observed, Below, Does Not Meet), gray = N/A. The last column says whether the behavior
// improved from its first rating to its latest. Used by the mentor coach's participant page and Admin > Participants.
// Triads are for reference only: the Competency Review Form never uses them.
const font = 'Montserrat, sans-serif'
const C = { navy: 'var(--cr-ink)', muted: 'var(--cr-muted)', border: 'var(--cr-border)', soft: 'var(--cr-soft)' }
const TONE = {
  yes: { bg: 'var(--cr-tint-success)', fg: 'var(--cr-success)' },
  no: { bg: 'var(--cr-tint-orange)', fg: 'var(--cr-text-orange)' },
  na: { bg: C.soft, fg: C.muted },
}
const th = { whiteSpace: 'nowrap', textAlign: 'center', padding: '0.55rem 0.5rem', background: C.soft, color: C.muted, fontWeight: 700, fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.04em', borderBottom: `1px solid ${C.border}` }
const td = { padding: '0.5rem 0.5rem', color: 'var(--cr-text)', fontSize: '0.84rem', borderBottom: `1px solid ${C.soft}`, verticalAlign: 'middle', textAlign: 'center' }
const split = { borderLeft: '2px solid var(--cr-border-strong)' } // between the triads and the SOFs

function Pill({ tone, children, title }) {
  const t = TONE[tone] || TONE.na
  return <span title={title} style={{ display: 'inline-block', background: t.bg, color: t.fg, borderRadius: 999, padding: '2px 9px', fontSize: 11.5, fontWeight: 700, whiteSpace: 'nowrap' }}>{children}</span>
}

function Cell({ stage, cell, present }) {
  if (!present) return <span style={{ color: 'var(--cr-faint)' }} aria-label="Form not done yet">—</span>
  if (!cell.value) return <span style={{ color: C.muted, fontSize: 11.5 }}>Not rated</span>
  return <Pill tone={cell.value}>{cellLabel(stage, cell.raw)}</Pill>
}

const TREND = {
  up: { text: '↑ Improved', fg: 'var(--cr-success)' },
  down: { text: '↓ Slipped', fg: 'var(--cr-text-orange)' },
  steady: { text: 'Steady', fg: 'var(--cr-muted)' },
  still: { text: 'Still not yet', fg: 'var(--cr-text-orange)' },
}

// "3 of 4" demonstrated, out of the items that were answered Yes or No.
function countFor(ids, cells, i) {
  let yes = 0, answered = 0
  ids.forEach((id) => { const v = cells[id][i].value; if (v === 'yes' || v === 'no') { answered += 1; if (v === 'yes') yes += 1 } })
  return { yes, answered }
}

/**
 * triads: [{ triad_number, ratings, ... }]; observations: [{ form_number, form: { ratings, q } }].
 * extraColumn (optional): { label, render(itemId) } for one more column at the end (Admin: "For the CRF").
 */
export default function ProgressGrid({ triads, observations, extraColumn }) {
  const { stages, cells } = useMemo(() => buildProgress(triads, observations), [triads, observations])
  const cols = 1 + stages.length + 1 + (extraColumn ? 1 : 0)
  const behaviorIds = BEHAVIORS.map((b) => b.id)

  const groupRow = (label, ids, key) => (
    <tr key={key}>
      <td style={{ ...td, textAlign: 'left', background: 'var(--cr-tint-blue)', fontWeight: 700, color: C.navy }}>{label}</td>
      {stages.map((s, i) => {
        const { yes, answered } = countFor(ids, cells, i)
        return (
          <td key={s.id} style={{ ...td, background: 'var(--cr-tint-blue)', fontSize: 11.5, fontWeight: 700, color: C.navy, ...(i === 2 ? split : {}) }}>
            {s.present && answered ? `${yes} of ${answered}` : ''}
          </td>
        )
      })}
      <td style={{ ...td, background: 'var(--cr-tint-blue)' }} />
      {extraColumn && <td style={{ ...td, background: 'var(--cr-tint-blue)' }} />}
    </tr>
  )

  const itemRow = (id, label) => {
    const row = cells[id]
    const trend = TREND[rowTrend(row)]
    return (
      <tr key={id}>
        <td style={{ ...td, textAlign: 'left', minWidth: 260 }}>{label}</td>
        {stages.map((s, i) => (
          <td key={s.id} style={{ ...td, ...(i === 2 ? split : {}) }}><Cell stage={s.id} cell={row[i]} present={s.present} /></td>
        ))}
        <td style={{ ...td, whiteSpace: 'nowrap', fontSize: 12, fontWeight: 700, color: trend?.fg }}>{trend?.text || ''}</td>
        {extraColumn && <td style={td}>{extraColumn.render(id)}</td>}
      </tr>
    )
  }

  return (
    <div style={{ fontFamily: font }}>
      <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center', fontSize: 12, color: C.muted, margin: '0 0 12px' }}>
        <span><Pill tone="yes">Demonstrated</Pill> Observed, Exceeds, or Meets</span>
        <span><Pill tone="no">Not yet</Pill> Not observed, Below, or Does not meet</span>
        <span><Pill tone="na">N/A</Pill> not counted</span>
        <span>— form not done yet</span>
      </div>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 820 }}>
          <thead>
            <tr>
              <th style={{ ...th, background: 'transparent', borderBottom: 'none' }} />
              <th colSpan={2} style={{ ...th, background: 'transparent', borderBottom: 'none', color: C.navy, textTransform: 'none', letterSpacing: 0 }}>Before mentor coaching</th>
              <th colSpan={3} style={{ ...th, background: 'transparent', borderBottom: 'none', color: C.navy, textTransform: 'none', letterSpacing: 0, ...split }}>Mentor coaching</th>
              <th colSpan={cols - 6} style={{ ...th, background: 'transparent', borderBottom: 'none' }} />
            </tr>
            <tr>
              <th style={{ ...th, textAlign: 'left' }}>Behavior</th>
              {stages.map((s, i) => (
                <th key={s.id} style={{ ...th, ...(i === 2 ? split : {}) }} title={s.long}>
                  {s.short}
                  {!s.present && <div style={{ fontWeight: 500, textTransform: 'none', letterSpacing: 0, fontSize: 10.5 }}>not done</div>}
                </th>
              ))}
              <th style={th}>Change</th>
              {extraColumn && <th style={th}>{extraColumn.label}</th>}
            </tr>
          </thead>
          <tbody>
            {/* How many items were demonstrated on each form */}
            <tr>
              <td style={{ ...td, textAlign: 'left', fontWeight: 800, color: C.navy }}>All 20 behaviors</td>
              {stages.map((s, i) => {
                const { yes, answered } = countFor(behaviorIds, cells, i)
                const pct = answered ? Math.round((yes / answered) * 100) : null
                return (
                  <td key={s.id} style={{ ...td, ...(i === 2 ? split : {}) }}>
                    {s.present && pct !== null ? (
                      <div title={`${yes} of ${answered} rated behaviors demonstrated`}>
                        <div style={{ fontWeight: 800, color: C.navy }}>{pct}%</div>
                        <div style={{ height: 5, borderRadius: 3, background: 'var(--cr-soft)', margin: '3px auto 0', maxWidth: 70 }}>
                          <div style={{ width: `${pct}%`, height: '100%', borderRadius: 3, background: 'var(--cr-success)' }} />
                        </div>
                        <div style={{ fontSize: 10.5, color: C.muted, marginTop: 2 }}>{yes} of {answered}</div>
                      </div>
                    ) : <span style={{ color: 'var(--cr-faint)' }}>—</span>}
                  </td>
                )
              })}
              <td style={td} />
              {extraColumn && <td style={td} />}
            </tr>
            {groupRow('Competency 1. Demonstrates Ethical Practice', ['q1', 'q2'], 'g1')}
            {QUALIFIERS.map((q) => itemRow(q.id, q.text))}
            {COMPETENCIES.flatMap((c) => {
              const items = BEHAVIORS.filter((b) => b.comp === c.n)
              return [
                groupRow(`Competency ${c.n}. ${c.name}`, items.map((b) => b.id), `g${c.n}`),
                ...items.map((b) => itemRow(b.id, <><strong style={{ color: C.navy }}>{b.id}</strong> {b.text}</>)),
              ]
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// The assessor's written feedback from each triad (Strengths, Suggestions, Ethical Concerns).
export function TriadFeedback({ triads }) {
  const list = [...(triads || [])].sort((a, b) => a.triad_number - b.triad_number)
  if (!list.length) return null
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 12, fontFamily: font }}>
      {list.map((t) => (
        <div key={t.id || t.triad_number} style={{ border: `1px solid ${C.border}`, borderRadius: 10, padding: '14px 16px', background: 'var(--cr-surface)' }}>
          <div style={{ fontWeight: 800, color: C.navy }}>Observation Triad #{t.triad_number}</div>
          <div style={{ fontSize: 12, color: C.muted, margin: '2px 0 10px' }}>
            {/* The assessor's name reaches the browser only for full admins (participant-progress removes it for everyone else). */}
            {[t.assessor && `Assessor: ${t.assessor}`, t.session_date && `Date: ${t.session_date}`].filter(Boolean).join(' · ') || 'No date on the form'}
          </div>
          {[['Strengths', t.strengths], ['Suggestions for development', t.suggestions], ['Ethical concerns', t.ethical_concerns]].map(([label, text]) => (
            <div key={label} style={{ marginBottom: 10 }}>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 0.6, textTransform: 'uppercase', color: C.muted }}>{label}</div>
              <div style={{ fontSize: 13, color: 'var(--cr-text)', lineHeight: 1.55, whiteSpace: 'pre-wrap' }}>{text?.trim() || <span style={{ color: C.muted }}>Nothing written</span>}</div>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}
