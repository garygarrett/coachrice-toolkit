// Cohort trends for the Trends page: for each qualifier and behavior, how many participants were rated
// "demonstrated" vs "not yet" at each of the five stages (Observation Triad #1, #2, SOF #1, #2, #3).
// Same 2-level rule as the browser (src/lib/triads/triadSpec.js):
//   Triad:  Observed -> yes, Not Observed -> no
//   SOF:    Exceeds / Meets -> yes, Below / Does Not Meet -> no, N/A or blank -> not counted
//   SOF qualifiers: Observed -> yes, Not Observed -> no
// Only counts leave the server, never names or form content.

export const STAGES = ['t1', 't2', 's1', 's2', 's3']
export const ITEMS = [
  'q1', 'q2',
  'A3.1', 'A3.2', 'A3.3', 'A3.4',
  'A4.1', 'A4.2', 'A4.3',
  'A5.1', 'A5.2', 'A5.3', 'A5.4',
  'A6.1', 'A6.2', 'A6.3',
  'A7.1', 'A7.2', 'A7.3',
  'A8.1', 'A8.2', 'A8.3',
]

const YES_SOF = ['exceeds', 'meets']
const NO_SOF = ['below', 'does_not_meet']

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
  return YES_SOF.includes(v) ? 'yes' : NO_SOF.includes(v) ? 'no' : null
}

const emptyCounts = () => Object.fromEntries(ITEMS.map((id) => [id, STAGES.map(() => ({ yes: 0, no: 0 }))]))

/**
 * participants: [{ id }] in the comparison set; triads: rows with participant_id, triad_number, ratings;
 * drafts: rows with participant_id, form_number, form. Returns counts per item per stage, plus how many
 * participants have each form.
 */
export function tally(participants, triads, drafts) {
  const ids = new Set(participants.map((p) => p.id))
  const items = emptyCounts()
  const forms = STAGES.map(() => 0)
  const add = (stageIndex, value, id) => {
    if (value === 'yes') items[id][stageIndex].yes += 1
    else if (value === 'no') items[id][stageIndex].no += 1
  }
  ;(triads || []).forEach((t) => {
    if (!ids.has(t.participant_id)) return
    const s = t.triad_number - 1
    if (s < 0 || s > 1) return
    forms[s] += 1
    ITEMS.forEach((id) => add(s, triadValue(t.ratings, id), id))
  })
  ;(drafts || []).forEach((d) => {
    if (!ids.has(d.participant_id)) return
    const s = d.form_number + 1 // SOF #1 -> index 2
    if (s < 2 || s > 4) return
    forms[s] += 1
    ITEMS.forEach((id) => add(s, sofValue(d.form, id), id))
  })
  return { participants: ids.size, forms, items }
}
