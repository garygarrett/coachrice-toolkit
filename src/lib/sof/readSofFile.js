// Reads a Session Observation Form that a mentor coach filled in OUTSIDE the toolkit, so a full admin can add it
// for a participant (Admin Tools > Participants > a participant > Add SOF #n).
//
// Two kinds of file:
//  - Word (.docx): ICF's own form. It has 151 content controls in a fixed order (the same order fillDocx.js
//    writes), so every box is read exactly: level, self-review, qualifiers, comments, ratings, evidence,
//    strengths and development areas, and the signature lines.
//  - PDF: ICF's form saved as a PDF. Check boxes come through as ☒ (checked) and ☐ (empty) in front of their
//    label, and typed text comes through as lines, so the same answers are read from the text.
// Everything read becomes an ordinary SOF draft (evidence as typed items, no transcript). The admin then checks
// it in the normal form before anyone relies on it.

import JSZip from 'jszip'
import { SDT, behaviorControls } from './fillDocx'
import { BEHAVIORS, RATINGS, LEVELS, COMPETENCIES, emptyForm } from './formSpec'

const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
const W14 = 'http://schemas.microsoft.com/office/word/2010/wordml'
const PLACEHOLDER = /Click or (?:press|tap) (?:enter|here) to enter text\.?/gi
const NO_TIMESTAMPS = /^\s*no timestamps were recorded in the session\.?\s*$/i
const EMPTY_BOX = '☐'
const BOX = '[☐☒☑■▣⊠✓✔]'

const tidy = (s) => String(s || '').replace(PLACEHOLDER, '').replace(/[\u00a0\u2002\u2003\u2007\u2009]/g, ' ').replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim()
const sameQuotes = (s) => s.replace(/[’‘]/g, "'")

// Evidence text from one box: split off the "no timestamps" line the form asks for.
function evidenceFrom(text, i) {
  const lines = tidy(text).split('\n')
  const noTs = lines.some((l) => NO_TIMESTAMPS.test(l))
  const kept = lines.filter((l) => !NO_TIMESTAMPS.test(l)).join('\n').trim()
  return { items: kept ? [{ id: `upload-${i}`, turn: null, text: kept }] : [], noTs }
}

function finish(form, found) {
  // Signing the ICF form is the attestation ("By signing, I attest to the following").
  form.attested = !!form.signature.trim()
  const ratings = BEHAVIORS.filter((b) => form.ratings[b.id]).length
  const evidence = BEHAVIORS.filter((b) => (form.evidence[b.id] || []).length).length
  const notes = [
    `${ratings} of ${BEHAVIORS.length} ratings`,
    `${evidence} of ${BEHAVIORS.length} evidence boxes`,
    `qualifiers ${[form.q.q1, form.q.q2].filter(Boolean).length} of 2`,
    `${form.strengths.filter((x) => x.statement || x.comments).length} strengths and ${form.development.filter((x) => x.statement || x.comments).length} development areas`,
  ]
  const warnings = [...found.warnings]
  if (!ratings && !form.q.q1 && !form.q.q2) warnings.unshift('No ratings or qualifiers were found. Is this a filled-in ICF ACC Session Observation Form?')
  else if (ratings < BEHAVIORS.length) warnings.push(`No rating was found for ${BEHAVIORS.filter((b) => !form.ratings[b.id]).map((b) => b.id).join(', ')}.`)
  return { form, summary: `Read ${notes.join(', ')}.`, warnings }
}

// ---------- Word (.docx) ----------
const first = (el, name, ns = W) => el.getElementsByTagNameNS(ns, name)[0] || null

function boxChecked(sdt) {
  const cb = first(sdt, 'checked', W14)
  const v = cb && (cb.getAttributeNS(W14, 'val') || cb.getAttribute('w14:val'))
  if (v === '1' || v === 'true') return true
  const t = Array.from(sdt.getElementsByTagNameNS(W, 't')).map((x) => x.textContent).join('')
  return /[☒☑■▣⊠✓✔xX]/.test(t)
}

// The text a content control holds ('' while it still shows its placeholder).
function boxText(sdt) {
  const pr = first(sdt, 'sdtPr')
  if (pr && first(pr, 'showingPlcHdr')) return ''
  const content = first(sdt, 'sdtContent')
  if (!content) return ''
  const paras = Array.from(content.getElementsByTagNameNS(W, 'p'))
  const lineOf = (node) => {
    let out = ''
    const walk = (n) => {
      if (n.nodeType !== 1) return
      if (n.namespaceURI === W && n.localName === 't') out += n.textContent
      else if (n.namespaceURI === W && (n.localName === 'br' || n.localName === 'cr')) out += '\n'
      else if (n.namespaceURI === W && n.localName === 'tab') out += ' '
      else Array.from(n.childNodes).forEach(walk)
    }
    walk(node)
    return out
  }
  return tidy(paras.length ? paras.map(lineOf).join('\n') : lineOf(content))
}

const paraText = (p) => Array.from(p.getElementsByTagNameNS(W, 't')).map((t) => t.textContent).join('')
function afterLabel(paragraphs, label) {
  const want = sameQuotes(label).toLowerCase()
  for (const p of paragraphs) {
    const text = sameQuotes(paraText(p)).replace(/[\u00a0\u2002\u2003]/g, ' ')
    const at = text.toLowerCase().indexOf(want)
    if (at >= 0 && text.slice(0, at).trim().length <= 3) return tidy(text.slice(at + want.length))
  }
  return ''
}

export async function readSofDocx(bytes) {
  let zip
  try { zip = await JSZip.loadAsync(bytes) } catch { throw new Error('This file could not be opened as a Word document.') }
  const entry = zip.file('word/document.xml')
  if (!entry) throw new Error('This file could not be opened as a Word document.')
  const doc = new DOMParser().parseFromString(await entry.async('string'), 'application/xml')
  if (doc.getElementsByTagName('parsererror').length) throw new Error('This Word file could not be read.')
  const sdts = Array.from(doc.getElementsByTagNameNS(W, 'sdt'))
  if (sdts.length !== 151) {
    throw new Error(`This Word file is not ICF's ACC Session Observation Form (it has ${sdts.length} form fields, the ICF form has 151). Try a PDF of it, or fill in a blank form.`)
  }
  const paragraphs = Array.from(doc.getElementsByTagNameNS(W, 'p'))
  const form = emptyForm()
  const found = { warnings: [] }

  form.admin = {
    name: afterLabel(paragraphs, 'Mentor Coach Name:'),
    email: afterLabel(paragraphs, 'Mentor Coach Email:'),
    clientName: afterLabel(paragraphs, 'Mentor Coach Client Name:'),
    clientEmail: afterLabel(paragraphs, 'Mentor Coach Client Email:'),
    clientSession: afterLabel(paragraphs, 'Date of Client’s Coaching Session or other Session Identification:'),
    mentorSession: afterLabel(paragraphs, 'Date of Mentor Coaching Session:'),
  }
  const li = [0, 1, 2].find((i) => boxChecked(sdts[SDT.level + i]))
  form.level = li === undefined ? null : LEVELS[li]
  form.selfReview = [0, 1, 2].map((i) => boxChecked(sdts[SDT.selfReview + i]))
  const qual = (o) => (boxChecked(sdts[o]) ? 'observed' : boxChecked(sdts[o + 1]) ? 'not_observed' : null)
  form.q = { q1: qual(SDT.q1), q2: qual(SDT.q1 + 2) }
  form.qComments = boxText(sdts[SDT.comments])

  let noTs = false
  BEHAVIORS.forEach((b, i) => {
    const c = behaviorControls(i)
    let ri = -1
    if (c.rating !== null) {
      ri = [0, 1, 2, 3, 4].find((k) => boxChecked(sdts[c.rating + k])) ?? -1
    } else {
      // A4.3: ICF's file has its five rating symbols as plain text in the paragraph after the behavior.
      const at = paragraphs.findIndex((p) => paraText(p).trim().startsWith(b.id + ' '))
      const glyphs = at >= 0 ? (paraText(paragraphs[at + 1] || paragraphs[at]).match(new RegExp(BOX, 'g')) || []) : []
      if (glyphs.length === 5) ri = glyphs.findIndex((g) => g !== EMPTY_BOX)
      else found.warnings.push(`The ${b.id} rating could not be read. Please choose it on the form.`)
    }
    if (ri >= 0) form.ratings[b.id] = RATINGS[ri].id
    const ev = evidenceFrom(boxText(sdts[c.evidence]), i)
    form.evidence[b.id] = ev.items
    noTs = noTs || ev.noTs
  })
  form.noTimestamps = noTs

  ;[...form.strengths, ...form.development].forEach((f, k) => {
    f.statement = boxText(sdts[SDT.feedback + k * 2])
    f.comments = boxText(sdts[SDT.feedback + k * 2 + 1])
  })

  form.printedName = afterLabel(paragraphs, 'Mentor Coach’s Printed Name:')
  form.signature = afterLabel(paragraphs, 'Mentor Coach’s Signature:')
  form.dateSigned = afterLabel(paragraphs, 'Date Signed:')
  return finish(form, found)
}

// ---------- PDF (text from pdf.js, pages joined) ----------
export function parseSofText(raw) {
  const text = sameQuotes(String(raw || '').replace(/\r/g, ''))
    .replace(/[\u00a0\u2002\u2003]/g, ' ')
    .split('\n')
    .filter((l) => !/^\s*©\s*International Coaching Federation\s*\d*\s*$/i.test(l) && !/^\s*ICF Mentor Coaching Session Observation Form\s*[–-]\s*ACC\s*$/i.test(l))
    .map((l) => l.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
  const form = emptyForm()
  const found = { warnings: [] }
  const line = (re) => { const m = text.match(re); return m ? tidy(m[1]) : '' }
  const checked = (g) => !!g && g !== EMPTY_BOX

  form.admin = {
    name: line(/Mentor Coach Name:[ \t]*([^\n]*)/i),
    email: line(/Mentor Coach Email:[ \t]*([^\n]*)/i),
    clientName: line(/Mentor Coach Client Name:[ \t]*([^\n]*)/i),
    clientEmail: line(/Mentor Coach Client Email:[ \t]*([^\n]*)/i),
    clientSession: line(/Session Identification:[ \t]*([^\n]*)/i),
    mentorSession: line(/Date of Mentor Coaching Session:[ \t]*([^\n]*)/i),
  }
  const lv = text.match(new RegExp(`(${BOX})\\s*ACC\\s*(${BOX})\\s*PCC\\s*(${BOX})\\s*MCC`))
  if (lv) { const i = [1, 2, 3].findIndex((k) => checked(lv[k])); form.level = i >= 0 ? LEVELS[i] : null }
  form.selfReview = [/I hold an active/i, /conflict of interest/i, /agree to follow/i].map((re) => {
    // The box starts the line that holds the statement.
    const ln = text.split('\n').find((l) => re.test(l))
    const m = ln && ln.match(new RegExp(`^(${BOX})`))
    return checked(m && m[1])
  })
  const qual = (label) => {
    const at = text.search(label)
    if (at < 0) return null
    const m = text.slice(at, at + 400).match(new RegExp(`(${BOX})\\s*Observed\\s*(${BOX})\\s*Not Observed`, 'i'))
    return !m ? null : checked(m[1]) ? 'observed' : checked(m[2]) ? 'not_observed' : null
  }
  form.q = { q1: qual(/Q1\.\s*Coach demonstrates alignment/i), q2: qual(/Q2\.\s*Coach is in consistent alignment/i) }
  form.qComments = line(/\nComments:[ \t]*\n?([\s\S]*?)(?=\nCompetency 2:)/i)

  // Each behavior: its rating row, then "Evidence of Behavior:" and the typed evidence up to the next behavior,
  // the next competency heading, or the Observation Feedback section.
  const RATING_ROW = new RegExp(`(${BOX})\\s*Exceeds Standard\\s*(${BOX})\\s*Meets Standard\\s*(${BOX})\\s*Below Standard\\s*(${BOX})\\s*Does Not Meet Standard\\s*(${BOX})\\s*N\\/A`, 'i')
  const starts = BEHAVIORS.map((b) => {
    const m = new RegExp(`(^|\\n)${b.id.replace('.', '\\.')}\\s`).exec(text)
    return m ? m.index + m[1].length : -1
  })
  const feedbackAt = (() => { const i = text.search(/\nObservation Feedback\s*\n/i); return i < 0 ? text.length : i })()
  let noTs = false
  BEHAVIORS.forEach((b, i) => {
    form.evidence[b.id] = []
    if (starts[i] < 0) return
    const later = starts.slice(i + 1).filter((x) => x > starts[i])
    const seg = text.slice(starts[i], later.length ? Math.min(...later) : feedbackAt)
    const row = seg.match(RATING_ROW)
    if (row) {
      const k = [1, 2, 3, 4, 5].findIndex((n) => checked(row[n]))
      if (k >= 0) form.ratings[b.id] = RATINGS[k].id
    }
    const ev = seg.match(/Evidence of Behavior:[ \t]*\n?([\s\S]*)$/i)
    if (ev) {
      const body = ev[1].split(/\n(?:Competency \d+:|Observation Feedback\b)/i)[0]
      const e = evidenceFrom(body, i)
      form.evidence[b.id] = e.items
      noTs = noTs || e.noTs
    }
  })
  form.noTimestamps = noTs

  // Observation feedback: "Competency N: ..." blocks, each with "Statement for Feedback:" and "Feedback Comments:".
  const feedbackBlocks = (from, to) => {
    const a = text.search(from)
    if (a < 0) return {}
    const rest = text.slice(a)
    const b = rest.search(to)
    const part = b < 0 ? rest : rest.slice(0, b)
    const out = {}
    const re = /Competency (\d+):[^\n]*\n([\s\S]*?)(?=\nCompetency \d+:|$)/g
    let m
    while ((m = re.exec(part))) {
      const body = m[2]
      const st = body.match(/Statement for Feedback:[ \t]*([\s\S]*?)(?=\nFeedback Comments:|$)/i)
      const cm = body.match(/Feedback Comments:[ \t]*\n?([\s\S]*)$/i)
      out[+m[1]] = { statement: tidy(st ? st[1] : ''), comments: tidy(cm ? cm[1] : '') }
    }
    return out
  }
  const strengths = feedbackBlocks(/\nAreas of Strengths?:/i, /\nAreas for Development:/i)
  const development = feedbackBlocks(/\nAreas for Development:/i, /\nMentor Coach Signature/i)
  COMPETENCIES.forEach((c, i) => {
    if (strengths[c.n]) Object.assign(form.strengths[i], strengths[c.n])
    if (development[c.n]) Object.assign(form.development[i], development[c.n])
  })

  form.printedName = line(/Mentor Coach'?s Printed Name:[ \t]*([^\n]*)/i)
  form.signature = line(/Mentor Coach'?s Signature:[ \t]*([^\n]*)/i)
  form.dateSigned = line(/Date Signed:[ \t]*([^\n]*)/i)
  return finish(form, found)
}

/** Reads a .docx or .pdf File. Returns { form, summary, warnings, kind }. */
export async function readSofFile(file) {
  const name = (file.name || '').toLowerCase()
  if (name.endsWith('.docx')) return { ...(await readSofDocx(await file.arrayBuffer())), kind: 'docx' }
  if (name.endsWith('.pdf')) {
    const { readPdfText } = await import('../triads/triadSpec')
    const text = await readPdfText(file)
    if (!text.trim()) throw new Error('This PDF has no text to read (it may be a scan). Fill in a blank form instead.')
    return { ...parseSofText(text), kind: 'pdf' }
  }
  throw new Error('Choose a Word (.docx) or PDF file.')
}
