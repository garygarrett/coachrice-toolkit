// "Would this participant pass a Competency Review Form right now?"
// Uses the SAME rule the Competency Review Form uses to pre-fill itself (prefillFromObservations),
// so the answer here always matches what a mentor coach would see when they open the review.
import { BEHAVIORS, COMPETENCIES, NEEDED, emptyReview, prefillFromObservations } from './crfSpec'
import { emptyForm, missingItems } from '../sof/formSpec'

/**
 * observations: the participant's saved SOFs, as cohort-admin-load returns them
 *   ({ id, user_id, form_number, updated_at, form }).
 * Returns everything the Participants page shows for one person.
 */
export function participantProgress(observations) {
  const sofs = (observations || [])
    .filter((o) => o && o.form_number)
    .map((o) => {
      const form = { ...emptyForm(), ...(o.form || {}) }
      return { formNumber: o.form_number, form, complete: missingItems(form).length === 0, record: o }
    })
    .sort((a, b) => a.formNumber - b.formNumber)

  const projected = prefillFromObservations(emptyReview(), sofs)

  const competencies = COMPETENCIES.map((c) => {
    const items = BEHAVIORS.filter((b) => b.comp === c.n)
    const demonstrated = items.filter((b) => projected.statements[b.id] === 'demonstrated').length
    const notYet = items.filter((b) => projected.statements[b.id] === 'not_yet').length
    const unrated = items.length - demonstrated - notYet
    return { ...c, total: items.length, needed: NEEDED[c.n], demonstrated, notYet, unrated, met: demonstrated >= NEEDED[c.n] }
  })

  const c1 = projected.c1 // 'yes' | 'no' | null (no SOF has answered both qualifiers)
  const evaluated = BEHAVIORS.filter((b) => projected.statements[b.id]).length
  const metCount = competencies.filter((c) => c.met).length

  const reasons = []
  if (sofs.length) {
    if (c1 === 'no') reasons.push('Competency 1: a qualifier was marked Not Observed on at least one SOF')
    if (!c1) reasons.push('Competency 1: the qualifiers have not been answered yet')
    competencies.filter((c) => !c.met).forEach((c) => {
      reasons.push(`Competency ${c.n}: ${c.demonstrated} of ${c.needed} needed demonstrated${c.unrated ? ` (${c.unrated} not rated yet)` : ''}`)
    })
  }

  const verdict = !sofs.length ? 'none' : c1 === 'yes' && metCount === competencies.length ? 'pass' : 'not_yet'

  return {
    sofs,
    statements: projected.statements,
    c1,
    competencies,
    evaluated,
    behaviorTotal: BEHAVIORS.length,
    metCount,
    completeCount: sofs.filter((s) => s.complete).length,
    inProgressCount: sofs.filter((s) => !s.complete).length,
    verdict,
    reasons,
  }
}

export const VERDICT = {
  pass: { label: 'On track to pass', color: 'var(--cr-success)', tint: 'var(--cr-tint-success)', border: 'var(--cr-border-success)' },
  not_yet: { label: 'Not passing yet', color: 'var(--cr-text-orange)', tint: 'var(--cr-tint-orange)', border: 'var(--cr-border-orange)' },
  none: { label: 'No SOFs yet', color: 'var(--cr-muted)', tint: 'var(--cr-soft)', border: 'var(--cr-border)' },
}
