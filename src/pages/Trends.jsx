import { useEffect, useMemo, useState } from 'react'
import Layout from '../components/Layout'
import GuidedTour from '../components/GuidedTour'
import { useAuth } from '../context/AuthContext'
import { authFetch } from '../lib/authFetch'
import { usePageTour } from '../lib/helpTour'
import { TRENDS_TOUR } from '../lib/tourSteps'
import { BEHAVIORS, COMPETENCIES, QUALIFIERS, STAGES } from '../lib/triads/triadSpec'

// Trends (/trends): how often each qualifier and behavior was demonstrated at each stage (Observation Triad #1,
// #2, SOF #1, #2, #3), for the signed-in mentor coach's participants compared with the whole cohort.
// Counts only come from the server (action trends): no names, no form content. Full admins pick any cohort and
// may pick a mentor coach to compare; with none picked they see the cohort alone.
// Same 2-level rule as the participant table: Observed / Exceeds / Meets = demonstrated; N/A is not counted.
const font = 'Montserrat, sans-serif'
const C = { navy: 'var(--cr-ink)', muted: 'var(--cr-muted)', border: 'var(--cr-border)', soft: 'var(--cr-soft)' }
const card = { background: 'var(--cr-surface)', border: `1px solid ${C.border}`, borderRadius: 12, padding: 22, marginBottom: 18 }
const input = { padding: '0.5rem 0.7rem', border: '1px solid var(--cr-border-strong)', borderRadius: 6, fontSize: '0.88rem', fontFamily: font, background: 'var(--cr-surface)', color: 'var(--cr-text)' }
const th = { whiteSpace: 'nowrap', textAlign: 'center', padding: '0.55rem 0.5rem', background: C.soft, color: C.muted, fontWeight: 700, fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.04em', borderBottom: `1px solid ${C.border}` }
const td = { padding: '0.5rem 0.5rem', color: 'var(--cr-text)', fontSize: '0.84rem', borderBottom: `1px solid ${C.soft}`, verticalAlign: 'middle', textAlign: 'center' }
const split = { borderLeft: '2px solid var(--cr-border-strong)' }
const MINE = 'var(--cr-chart-mine)'
const COHORT = 'var(--cr-chart-cohort)'
const SCOPES = [
  { id: 'all', label: 'All 20 behaviors', ids: BEHAVIORS.map((b) => b.id) },
  { id: 'c1', label: 'Competency 1 (qualifiers)', ids: ['q1', 'q2'] },
  ...COMPETENCIES.map((c) => ({ id: `c${c.n}`, label: `Competency ${c.n}. ${c.name}`, ids: BEHAVIORS.filter((b) => b.comp === c.n).map((b) => b.id) })),
]

// Percent demonstrated for a set of items at one stage, or null when nothing was rated.
function pct(t, ids, i) {
  if (!t) return null
  let yes = 0, all = 0
  ids.forEach((id) => { const c = t.items[id]?.[i]; if (c) { yes += c.yes; all += c.yes + c.no } })
  return all ? { pct: Math.round((yes / all) * 100), yes, all } : null
}

async function call(action, body) {
  const res = await authFetch(`/api/user-actions?action=${action}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}),
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(json.error || `Something went wrong (status ${res.status})`)
  return json
}

export default function Trends() {
  const { profile } = useAuth()
  const isFull = profile?.role === 'admin'
  const [cohortId, setCohortId] = useState(() => { try { return sessionStorage.getItem('coachrice-trends-cohort') || '' } catch { return '' } })
  const [mentorId, setMentorId] = useState('')
  const [scope, setScope] = useState('all')
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [tour, setTour] = useState(false)
  usePageTour(() => setTour(true), tour)

  useEffect(() => {
    let live = true
    setError('')
    call('trends', { cohortId: cohortId || undefined, mentorId: mentorId || undefined })
      .then((d) => live && setData(d))
      .catch((e) => {
        if (!live) return
        // A remembered cohort the account no longer has: fall back to all cohorts.
        if (cohortId && /cohort/i.test(e.message)) { setCohortId(''); return }
        setError(e.message)
      })
    return () => { live = false }
  }, [cohortId, mentorId])

  const pickCohort = (id) => { setCohortId(id); setMentorId(''); try { sessionStorage.setItem('coachrice-trends-cohort', id) } catch { /* ignore */ } }
  const mine = data?.mine || null
  const cohort = data?.cohort || null
  const scopeIds = SCOPES.find((s) => s.id === scope)?.ids || SCOPES[0].ids
  const mineLabel = isFull ? (data?.mentors?.find((m) => m.id === mentorId)?.name ? `${data.mentors.find((m) => m.id === mentorId).name}’s participants` : '') : 'My participants'
  const cohortLabel = cohortId ? 'Whole cohort' : (data?.cohorts?.length || 0) > 1 ? (isFull ? 'All cohorts' : 'All my cohorts') : 'Whole cohort'

  return (
    <Layout themed active="trends" pageTitle="Trends">
      {tour && <GuidedTour steps={TRENDS_TOUR} onClose={() => setTour(false)} font={font} />}
      <div style={{ fontFamily: font, maxWidth: 1100, margin: '0 auto', padding: 32 }}>
        <div style={card} data-tour="trends-controls">
          <h2 style={{ fontSize: 18, fontWeight: 800, color: C.navy, margin: '0 0 6px' }}>{isFull ? 'How a group compares with the cohort' : 'How your participants are progressing'}</h2>
          <p style={{ fontSize: 13, color: C.muted, margin: '0 0 14px', lineHeight: 1.6 }}>
            Percent of ratings that were <strong>demonstrated</strong> (Observed on a triad, Meets or Exceeds on an SOF) at each step, from the two
            Observation Triads before mentor coaching through SOF #3. N/A is not counted. In-progress SOFs are included.
            {isFull
              ? ' The cohort numbers include every participant in it, and no one is shown by name.'
              : ' The cohort comparison covers the two Observation Triads only, and no one is shown by name. For SOF #1 to #3 you see your own participants only, so each SOF reflects your own judgment.'}
          </p>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
            {(data?.cohorts?.length || 0) > 1 && (
              <select style={{ ...input, minWidth: 220 }} value={cohortId} onChange={(e) => pickCohort(e.target.value)} aria-label="Cohort">
                <option value="">{isFull ? 'All cohorts' : 'All my cohorts'}</option>
                {data.cohorts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            )}
            {isFull && (
              <select style={{ ...input, minWidth: 220 }} value={mentorId} onChange={(e) => setMentorId(e.target.value)} aria-label="Mentor coach to compare">
                <option value="">Compare a mentor coach…</option>
                {(data?.mentors || []).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            )}
            <select style={{ ...input, minWidth: 260 }} value={scope} onChange={(e) => setScope(e.target.value)} aria-label="Which behaviors the chart shows" data-tour="trends-scope">
              {SCOPES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </div>
        </div>

        {error && <div style={{ ...card, color: 'var(--cr-error)', fontSize: 13 }}>{error}</div>}
        {!data && !error && <div style={{ ...card, fontSize: 13, color: C.muted }}>Loading…</div>}
        {data && !cohort && (
          <div style={{ ...card, fontSize: 13, color: C.muted }}>
            {isFull ? 'There are no cohorts yet.' : 'No participants are assigned to you yet. Email CoachRICE@rice.edu to be assigned.'}
          </div>
        )}

        {cohort && (
          <>
            <div style={card} data-tour="trends-chart">
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'baseline', marginBottom: 6 }}>
                <h3 style={{ fontSize: 16, fontWeight: 800, color: C.navy, margin: 0 }}>{SCOPES.find((s) => s.id === scope)?.label}: percent demonstrated</h3>
                <Legend mine={mine && { label: mineLabel, n: mine.participants }} cohort={{ label: cohortLabel, n: cohort.participants }} />
              </div>
              <LineChart mine={mine} cohort={cohort} ids={scopeIds} mineLabel={mineLabel} cohortLabel={cohortLabel} sofHidden={!!data.cohortSofHidden} />
              <FormCounts mine={mine} cohort={cohort} mineLabel={mineLabel} cohortLabel={cohortLabel} />
            </div>

            <div style={card} data-tour="trends-table">
              <h3 style={{ fontSize: 16, fontWeight: 800, color: C.navy, margin: '0 0 6px' }}>Every qualifier and behavior</h3>
              <p style={{ fontSize: 12.5, color: C.muted, margin: '0 0 12px', lineHeight: 1.6 }}>
                Each cell shows {mine ? <><span style={{ color: MINE, fontWeight: 800 }}>■</span> {mineLabel.toLowerCase()} above <span style={{ color: COHORT, fontWeight: 800 }}>■</span> {cohortLabel.toLowerCase()}</> : `the percent for ${cohortLabel === 'Whole cohort' ? 'the whole cohort' : cohortLabel.toLowerCase()}`}.
                {data.cohortSofHidden && ' The cohort is shown for the Observation Triads only.'}
                {mine && ` The last column compares them at the latest ${data.cohortSofHidden ? 'triad' : 'step'} both have ratings for: 15 points or more below the cohort is marked in orange.`}
                {' '}Hover a cell for the counts.
              </p>
              <ItemTable mine={mine} cohort={cohort} mineLabel={mineLabel} cohortLabel={cohortLabel} sofHidden={!!data.cohortSofHidden} />
            </div>
          </>
        )}
      </div>
    </Layout>
  )
}

function Legend({ mine, cohort }) {
  const item = (color, dashed, label, n) => (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, color: 'var(--cr-text)' }}>
      <svg width="26" height="10" aria-hidden="true"><line x1="1" y1="5" x2="25" y2="5" style={{ stroke: color, strokeWidth: 2, strokeDasharray: dashed ? '5 3' : undefined }} /></svg>
      {label} <span style={{ color: C.muted }}>({n} participant{n === 1 ? '' : 's'})</span>
    </span>
  )
  return (
    <span style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
      {mine && item(MINE, false, mine.label, mine.n)}
      {item(COHORT, true, cohort.label, cohort.n)}
    </span>
  )
}

// Two lines, one y-axis (0-100%). Mine: solid with circles. Cohort: dashed with squares. Labels at the line ends.
function LineChart({ mine, cohort, ids, mineLabel, cohortLabel, sofHidden }) {
  const [hover, setHover] = useState(null)
  const W = 760, H = 280, L = 44, R = 150, T = 16, B = 46
  const x = (i) => L + (i * (W - L - R)) / (STAGES.length - 1)
  const y = (v) => T + ((100 - v) * (H - T - B)) / 100
  const series = [
    mine && { key: 'mine', label: mineLabel, color: MINE, dashed: false, points: STAGES.map((_, i) => pct(mine, ids, i)) },
    { key: 'cohort', label: cohortLabel, color: COHORT, dashed: true, points: STAGES.map((_, i) => pct(cohort, ids, i)) },
  ].filter(Boolean)

  // Break the line where a step has no ratings.
  const path = (pts) => {
    let d = '', pen = false
    pts.forEach((p, i) => { if (!p) { pen = false; return } d += `${pen ? 'L' : 'M'}${x(i)},${y(p.pct)} `; pen = true })
    return d
  }
  // End labels: at each line's last point, nudged apart when they would overlap.
  const ends = series.map((s) => {
    const last = s.points.map((p, i) => (p ? i : -1)).filter((i) => i >= 0).pop()
    return last === undefined ? null : { s, i: last, y: y(s.points[last].pct) }
  }).filter(Boolean)
  if (ends.length === 2 && Math.abs(ends[0].y - ends[1].y) < 16) {
    const [a, b] = ends[0].y <= ends[1].y ? [ends[0], ends[1]] : [ends[1], ends[0]]
    const mid = (a.y + b.y) / 2
    a.y = mid - 8; b.y = mid + 8
  }
  const empty = series.every((s) => s.points.every((p) => !p))

  return (
    <div style={{ position: 'relative' }}>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', fontFamily: font }} role="img"
        aria-label={`Percent demonstrated at each step. ${series.map((s) => `${s.label}: ${s.points.map((p, i) => `${STAGES[i].short} ${p ? `${p.pct}%` : 'no ratings'}`).join(', ')}`).join('. ')}`}
        onMouseLeave={() => setHover(null)}>
        {[0, 25, 50, 75, 100].map((v) => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} style={{ stroke: 'var(--cr-border)', strokeWidth: 1 }} />
            <text x={L - 8} y={y(v) + 4} textAnchor="end" style={{ fill: 'var(--cr-muted)', fontSize: 11 }}>{v}%</text>
          </g>
        ))}
        {/* Before / during mentor coaching */}
        <line x1={(x(1) + x(2)) / 2} x2={(x(1) + x(2)) / 2} y1={T} y2={H - B} style={{ stroke: 'var(--cr-border-strong)', strokeWidth: 1, strokeDasharray: '2 3' }} />
        <text x={(x(0) + x(1)) / 2} y={H - 6} textAnchor="middle" style={{ fill: 'var(--cr-muted)', fontSize: 10.5 }}>Before mentor coaching</text>
        <text x={x(3)} y={H - 6} textAnchor="middle" style={{ fill: 'var(--cr-muted)', fontSize: 10.5 }}>Mentor coaching</text>
        {STAGES.map((s, i) => (
          <text key={s.id} x={x(i)} y={H - B + 18} textAnchor="middle" style={{ fill: 'var(--cr-text)', fontSize: 12, fontWeight: 600 }}>{s.short}</text>
        ))}
        {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={T} y2={H - B} style={{ stroke: 'var(--cr-faint)', strokeWidth: 1 }} />}
        {series.map((s) => (
          <g key={s.key}>
            <path d={path(s.points)} style={{ fill: 'none', stroke: s.color, strokeWidth: 2, strokeDasharray: s.dashed ? '6 4' : undefined, strokeLinejoin: 'round' }} />
            {s.points.map((p, i) => p && (s.dashed
              ? <rect key={i} x={x(i) - 4.5} y={y(p.pct) - 4.5} width={9} height={9} rx={1.5} style={{ fill: s.color, stroke: 'var(--cr-surface)', strokeWidth: 2 }} />
              : <circle key={i} cx={x(i)} cy={y(p.pct)} r={5} style={{ fill: s.color, stroke: 'var(--cr-surface)', strokeWidth: 2 }} />))}
          </g>
        ))}
        {ends.map((e) => (
          <text key={e.s.key} x={x(e.i) + 12} y={e.y + 4} style={{ fill: 'var(--cr-text)', fontSize: 12, fontWeight: 700 }}>
            {e.s.points[e.i].pct}% <tspan style={{ fill: 'var(--cr-muted)', fontWeight: 500 }}>{e.s.key === 'mine' ? 'mine' : 'cohort'}</tspan>
          </text>
        ))}
        {/* Hover targets: one wide column per step */}
        {STAGES.map((s, i) => (
          <rect key={s.id} x={x(i) - (W - L - R) / 8} y={T} width={(W - L - R) / 4} height={H - T - B} style={{ fill: 'transparent' }}
            onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} tabIndex={0} aria-label={STAGES[i].long} />
        ))}
        {empty && <text x={(L + W - R) / 2} y={(T + H - B) / 2} textAnchor="middle" style={{ fill: 'var(--cr-muted)', fontSize: 13 }}>No ratings saved yet for this cohort.</text>}
      </svg>
      {hover !== null && (
        <div role="status" style={{
          position: 'absolute', top: 8, left: `${(x(hover) / W) * 100}%`, transform: hover > 2 ? 'translateX(calc(-100% - 12px))' : 'translateX(12px)',
          background: 'var(--cr-surface)', border: `1px solid ${C.border}`, borderRadius: 8, padding: '8px 12px', fontSize: 12.5, boxShadow: '0 6px 18px var(--cr-shadow)', pointerEvents: 'none', whiteSpace: 'nowrap', zIndex: 2,
        }}>
          <div style={{ fontWeight: 800, color: C.navy, marginBottom: 4 }}>{STAGES[hover].long}</div>
          {series.map((s) => {
            const p = s.points[hover]
            return (
              <div key={s.key} style={{ display: 'flex', gap: 8, alignItems: 'center', color: 'var(--cr-text)' }}>
                <span aria-hidden="true" style={{ width: 9, height: 9, borderRadius: s.dashed ? 2 : 5, background: s.color }} />
                {s.label}: <strong>{p ? `${p.pct}%` : sofHidden && s.key === 'cohort' && hover >= 2 ? 'not shown for SOFs' : 'no ratings'}</strong>{p && <span style={{ color: C.muted }}>({p.yes} of {p.all} ratings)</span>}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

// How many triads / SOFs each group has at each step, so small numbers are easy to spot.
function FormCounts({ mine, cohort, mineLabel, cohortLabel }) {
  const rows = [mine && { label: mineLabel, t: mine }, { label: cohortLabel, t: cohort }].filter(Boolean)
  return (
    <div style={{ overflowX: 'auto', marginTop: 10 }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 560, fontSize: 12 }}>
        <thead><tr><th style={{ ...th, textAlign: 'left' }}>Forms saved</th>{STAGES.map((s, i) => <th key={s.id} style={{ ...th, ...(i === 2 ? split : {}) }}>{s.short}</th>)}</tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label}>
              <td style={{ ...td, textAlign: 'left' }}>{r.label} <span style={{ color: C.muted }}>({r.t.participants})</span></td>
              {r.t.forms.map((n, i) => <td key={i} style={{ ...td, ...(i === 2 ? split : {}), color: n ? 'var(--cr-text)' : 'var(--cr-faint)' }}>{n === null ? '—' : n}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Bar({ value, color }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'center' }}>
      <div style={{ width: 44, height: 6, borderRadius: 3, background: 'var(--cr-soft)', overflow: 'hidden' }}>
        {value && <div style={{ width: `${value.pct}%`, height: '100%', background: color, borderRadius: 3 }} />}
      </div>
      <span style={{ minWidth: 30, textAlign: 'right', fontSize: 12, fontWeight: 700, color: value ? 'var(--cr-text)' : 'var(--cr-faint)' }}>{value ? `${value.pct}%` : '—'}</span>
    </div>
  )
}

function ItemTable({ mine, cohort, mineLabel, cohortLabel, sofHidden }) {
  const rows = useMemo(() => [
    { group: 'Competency 1. Demonstrates Ethical Practice', items: QUALIFIERS.map((q) => ({ id: q.id, label: q.text })) },
    ...COMPETENCIES.map((c) => ({ group: `Competency ${c.n}. ${c.name}`, items: BEHAVIORS.filter((b) => b.comp === c.n).map((b) => ({ id: b.id, label: <><strong style={{ color: C.navy }}>{b.id}</strong> {b.text}</> })) })),
  ], [])
  const cols = 1 + STAGES.length + (mine ? 1 : 0)

  // Mine minus cohort at the latest step both have ratings for.
  const gap = (id) => {
    for (let i = STAGES.length - 1; i >= 0; i--) {
      const a = pct(mine, [id], i), b = pct(cohort, [id], i)
      if (a && b) return { diff: a.pct - b.pct, stage: STAGES[i].short }
    }
    return null
  }

  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 900 }}>
        <thead>
          <tr>
            <th style={{ ...th, textAlign: 'left' }}>Behavior</th>
            {STAGES.map((s, i) => <th key={s.id} style={{ ...th, ...(i === 2 ? split : {}) }} title={s.long}>{s.short}</th>)}
            {mine && <th style={th}>vs cohort</th>}
          </tr>
        </thead>
        <tbody>
          {rows.flatMap((g) => [
            <tr key={g.group}><td colSpan={cols} style={{ ...td, textAlign: 'left', background: 'var(--cr-tint-blue)', fontWeight: 700, color: C.navy }}>{g.group}</td></tr>,
            ...g.items.map((it) => {
              const d = mine ? gap(it.id) : null
              return (
                <tr key={it.id}>
                  <td style={{ ...td, textAlign: 'left', minWidth: 240 }}>{it.label}</td>
                  {STAGES.map((s, i) => {
                    const a = mine ? pct(mine, [it.id], i) : null
                    const b = pct(cohort, [it.id], i)
                    const tip = [mine && `${mineLabel}: ${a ? `${a.yes} of ${a.all}` : 'no ratings'}`, !(sofHidden && i >= 2) && `${cohortLabel}: ${b ? `${b.yes} of ${b.all}` : 'no ratings'}`].filter(Boolean).join('\n')
                    return (
                      <td key={s.id} style={{ ...td, ...(i === 2 ? split : {}) }} title={tip}>
                        {mine && <Bar value={a} color={MINE} />}
                        {!(sofHidden && i >= 2) && <div style={{ marginTop: mine ? 3 : 0 }}><Bar value={b} color={COHORT} /></div>}
                      </td>
                    )
                  })}
                  {mine && (
                    <td style={{ ...td, whiteSpace: 'nowrap', fontSize: 12, fontWeight: 700, color: d && d.diff <= -15 ? 'var(--cr-text-orange)' : d && d.diff >= 15 ? 'var(--cr-success)' : 'var(--cr-muted)' }} title={d ? `At ${d.stage}` : ''}>
                      {d ? `${d.diff > 0 ? '+' : ''}${d.diff} pts` : '—'}
                    </td>
                  )}
                </tr>
              )
            }),
          ])}
        </tbody>
      </table>
    </div>
  )
}
