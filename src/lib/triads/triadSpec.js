// Observation Triads (#1 and #2): the CoachRICE Level 1 "Associate Certified Coach (ACC) Observation Form" each
// participant gets before mentor coaching. Every qualifier and behavior is Observed or Not Observed, plus the
// assessor's Strengths, Suggestions, and Ethical Concerns. Admins upload the filled PDFs; this file reads them.
// Triads are shown next to the SOFs and in Trends. They are NEVER used by the Competency Review Form.
import { BEHAVIORS, COMPETENCIES, QUALIFIERS } from '../sof/formSpec'

export { BEHAVIORS, COMPETENCIES, QUALIFIERS }

// The five columns of a participant's progress table, oldest first.
export const STAGES = [
  { id: 't1', short: 'Triad #1', long: 'Observation Triad #1' },
  { id: 't2', short: 'Triad #2', long: 'Observation Triad #2' },
  { id: 's1', short: 'SOF #1', long: 'Session Observation Form #1' },
  { id: 's2', short: 'SOF #2', long: 'Session Observation Form #2' },
  { id: 's3', short: 'SOF #3', long: 'Session Observation Form #3' },
]

// Rows of the table: the two qualifiers the triad and the SOF share, then the 20 behaviors.
// (The triad's 3rd qualifier, "uses key coaching skills", is stored but not shown: the SOF has no match for it.)
export const ITEM_IDS = ['q1', 'q2', ...BEHAVIORS.map((b) => b.id)]

// ---------- The shared 2-level scale ----------
// 'yes' = demonstrated (Observed, Exceeds, Meets), 'no' = not yet (Not Observed, Below, Does Not Meet),
// 'na' = SOF N/A (shown, not counted), null = no answer. Same rule as server/progressStats.js.
export function triadValue(ratings, id) {
  const v = ratings?.[id]
  return v === 'observed' ? 'yes' : v === 'not_observed' ? 'no' : null
}

export function sofValue(form, id) {
  if (id === 'q1' || id === 'q2') {
    const v = form?.q?.[id]
    return v === 'observed' ? 'yes' : v === 'not_observed' ? 'no' : null
  }
  const v = form?.ratings?.[id]
  if (v === 'exceeds' || v === 'meets') return 'yes'
  if (v === 'below' || v === 'does_not_meet') return 'no'
  if (v === 'na') return 'na'
  return null
}

// The label shown in a cell: the form's own wording.
export function cellLabel(stageId, raw) {
  if (!raw) return ''
  if (stageId === 't1' || stageId === 't2' || raw === 'observed' || raw === 'not_observed') {
    return raw === 'observed' ? 'Observed' : raw === 'not_observed' ? 'Not observed' : ''
  }
  return { exceeds: 'Exceeds', meets: 'Meets', below: 'Below', does_not_meet: 'Does not meet', na: 'N/A' }[raw] || raw
}

/**
 * The five columns for one participant: triads ([{ triad_number, ratings, ... }]) and SOFs
 * ([{ form_number, form: { ratings, q } }]). Returns { stages: [{ id, present, record }], cells: { itemId: [{ value, raw }] } }.
 */
export function buildProgress(triads, observations) {
  const t = Object.fromEntries((triads || []).map((x) => [x.triad_number, x]))
  const s = Object.fromEntries((observations || []).filter((o) => o.form_number).map((o) => [o.form_number, o]))
  const records = [t[1], t[2], s[1], s[2], s[3]]
  const stages = STAGES.map((st, i) => ({ ...st, present: !!records[i], record: records[i] || null }))
  const cells = {}
  ITEM_IDS.forEach((id) => {
    cells[id] = records.map((r, i) => {
      if (!r) return { value: null, raw: null }
      if (i < 2) return { value: triadValue(r.ratings, id), raw: r.ratings?.[id] || null }
      const raw = id === 'q1' || id === 'q2' ? r.form?.q?.[id] : r.form?.ratings?.[id]
      return { value: sofValue(r.form, id), raw: raw || null }
    })
  })
  return { stages, cells }
}

// Did this row get better from the first answer to the latest one? 'up' (not yet -> demonstrated), 'down',
// 'steady' (demonstrated both times), 'still' (not yet both times), or null (fewer than two answers).
export function rowTrend(row) {
  const answered = row.filter((c) => c.value === 'yes' || c.value === 'no')
  if (answered.length < 2) return null
  const first = answered[0].value, last = answered[answered.length - 1].value
  if (first === last) return last === 'yes' ? 'steady' : 'still'
  return last === 'yes' ? 'up' : 'down'
}

// ---------- Reading the PDF ----------

// pdf.js splits the "fi" / "fl" ligatures into separate pieces ("re fl ect", "  fi nal"). Put the words back together.
export function fixLigatures(s) {
  return s
    .replace(/([A-Za-z])[ \t]+(ffi|ffl|fi|fl|ff)[ \t]+(?=[a-z])/g, '$1$2')
    .replace(/([A-Za-z])[ \t]+(ffi|ffl|fi|fl|ff)(?=[ \t]*[.,;:)]|\s*$)/gm, '$1$2')
    .replace(/(^|[ \t(])[ \t]*(ffi|ffl|fi|fl|ff)[ \t]+(?=[a-z])/gm, '$1$2')
}

const clean = (s) => s.replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').trim()
// A paragraph as one block: lines that end mid-sentence are joined; real breaks after . ! ? stay.
const paragraph = (s) => clean(s).replace(/([^.!?:'’"\n])\n(?=\S)/g, '$1 ').replace(/\n{2,}/g, '\n')

function answerIn(segment) {
  const s = segment.replace(/Observed\s*\/\s*Not\s+Observed/gi, ' ')
  if (/\bNot\s+Observed\b/i.test(s)) return 'not_observed'
  if (/\bObserved\b/i.test(s)) return 'observed'
  return null
}

/**
 * Reads the text of one filled triad PDF (pages joined, as pdf.js gives it).
 * Returns { coachName, assessor, date, ratings, strengths, suggestions, ethicalConcerns, missing: [ids not found] }.
 */
export function parseTriadText(rawText) {
  const text = fixLigatures(rawText.replace(/\r/g, ''))
  const out = { coachName: '', assessor: '', date: '', ratings: {}, strengths: '', suggestions: '', ethicalConcerns: '', missing: [] }

  const head = text.match(/Coach:\s*(.*?)\s+Assessor:\s*(.*?)\s+Date:\s*([^\n]*)/i)
  if (head) {
    out.coachName = clean(head[1])
    out.assessor = clean(head[2])
    out.date = clean(head[3])
  } else {
    const coach = text.match(/Coach:\s*([^\n]+)/i)
    if (coach) out.coachName = clean(coach[1].split(/Assessor:|Date:/i)[0])
  }

  // Where each item starts. Each item's answer is the Observed / Not Observed that follows it, before the next item.
  const marks = [
    { id: 'q1', re: /\b1\.\s+Coach demonstrates/i },
    { id: 'q2', re: /\b2\.\s+Coach consistently/i },
    { id: 'q3', re: /\b3\.\s+Use key coaching/i },
    { id: '_c2', re: /\b2\.\s+Embodies a Coaching Mindset/i },
    ...BEHAVIORS.map((b) => ({ id: b.id, re: new RegExp(`\\b${b.id.replace('.', '\\.')}\\s`) })),
    { id: '_end', re: /Evaluation Evidence|Evaluation Summary/i },
  ]
    .map((m) => ({ ...m, at: text.search(m.re) }))
    .filter((m) => m.at >= 0)
    .sort((a, b) => a.at - b.at)

  marks.forEach((m, i) => {
    if (m.id.startsWith('_')) return
    const next = marks[i + 1]
    const v = answerIn(text.slice(m.at, next ? next.at : undefined))
    if (v) out.ratings[m.id] = v
  })
  out.missing = ['q1', 'q2', 'q3', ...BEHAVIORS.map((b) => b.id)].filter((id) => !out.ratings[id])

  // Evaluation Summary: the text after each label, up to the next label.
  const sumAt = text.search(/Evaluation Summary/i)
  if (sumAt >= 0) {
    const sum = text.slice(sumAt).replace(/Aligned to ICF Minimum Skills Requirements[^\n]*\n?\s*\d*\s*/gi, '\n')
    const labels = [
      { key: 'strengths', re: /Coaching\s+Competency\s+Strengths/i },
      { key: 'suggestions', re: /Suggestions\s+for\s+Competency\s+Development/i },
      { key: 'ethicalConcerns', re: /Ethical\s+Concerns\s*\(if any\)/i },
    ]
      .map((l) => { const m = sum.match(l.re); return m ? { ...l, at: m.index, end: m.index + m[0].length } : null })
      .filter(Boolean)
      .sort((a, b) => a.at - b.at)
    labels.forEach((l, i) => {
      const next = labels[i + 1]
      out[l.key] = paragraph(sum.slice(l.end, next ? next.at : undefined).replace(/CoachRICE: Level 1[\s\S]*?Observation Form/gi, ''))
    })
  }
  return out
}

// "Observation Triad 1 - Alex Duarte.pdf" -> 1. Null when the file name does not say.
export function triadNumberFromName(filename = '') {
  const m = filename.match(/triad\s*[#_-]?\s*([12])\b/i)
  return m ? Number(m[1]) : null
}

// ---------- Matching the "Coach:" name to a participant ----------
const norm = (s = '') => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
const tokens = (s = '') => {
  const parts = s.includes(',') ? s.split(',').map((x) => x.trim()).reverse().join(' ') : s
  return norm(parts).replace(/[^a-z0-9\s'-]/g, ' ').split(/\s+/).filter(Boolean)
}

/**
 * The participant whose name matches. Exact (ignoring order, capitals, commas, accents) wins; then
 * first + last name; then a single unique last-name match. Returns { person, how } or null.
 */
export function matchParticipant(name, people) {
  const want = tokens(name)
  if (!want.length) return null
  const key = (t) => [...t].sort().join(' ')
  const exact = people.filter((p) => key(tokens(p.full_name)) === key(want))
  if (exact.length === 1) return { person: exact[0], how: 'name' }
  const first = want[0], last = want[want.length - 1]
  const fl = people.filter((p) => { const t = tokens(p.full_name); return t[0] === first && t[t.length - 1] === last })
  if (fl.length === 1) return { person: fl[0], how: 'first and last name' }
  const lastOnly = people.filter((p) => { const t = tokens(p.full_name); return t[t.length - 1] === last })
  if (lastOnly.length === 1 && want.length > 1) return { person: lastOnly[0], how: 'last name only, please check' }
  return null
}

// Browser only: the text of a PDF file, using the same pdf.js the Session Observation Form loads.
export async function readPdfText(file) {
  if (!window.pdfjsLib) {
    await new Promise((resolve, reject) => {
      const s = document.createElement('script')
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js'
      s.onload = resolve
      s.onerror = () => reject(new Error('Could not load the PDF reader'))
      document.head.appendChild(s)
    })
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'
  }
  const pdf = await window.pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise
  let text = ''
  for (let i = 1; i <= pdf.numPages; i++) {
    const content = await (await pdf.getPage(i)).getTextContent()
    text += content.items.map((it) => it.str + (it.hasEOL ? '\n' : ' ')).join('') + '\n'
  }
  return text
}
