import { useEffect, useState } from 'react'
import { authFetch } from './authFetch'
import { emptyForm, missingItems } from './sof/formSpec'
import { emptyReview, missingReviewItems } from './crf/crfSpec'

// The signed-in account's participants (from cohort-mine) with the status of each of their four forms:
// SOF #1, SOF #2, SOF #3, and the Competency Review Form. Used by the Workbench sidebar and the mentor Home page.
// Status per step: 'done' (Complete), 'prog' (In progress), 'other' (saved by another mentor coach), 'none' (Not started).
// Complete uses the same rule as the rest of the app: missingItems / missingReviewItems is empty.

export const STEP_LABELS = ['SOF #1', 'SOF #2', 'SOF #3', 'CRF']
export const STATUS_TEXT = { done: 'Complete', prog: 'In progress', other: 'Saved by another mentor coach', none: 'Not started' }
export const CHANGED_EVENT = 'coachrice:participants-changed'

// Pages that save forms call this so the sidebar refreshes without a page reload.
export function announceParticipantsChanged() {
  try { window.dispatchEvent(new Event(CHANGED_EVENT)) } catch { /* ignore */ }
}

let cache = null // { cohorts, people } kept between page changes so the sidebar does not flicker

async function load() {
  const post = (action) => authFetch(`/api/user-actions?action=${action}`, { method: 'POST' })
  const [cRes, oRes, rRes] = await Promise.all([post('cohort-mine'), post('obs-list'), post('crf-list')])
  if (!cRes.ok) throw new Error('Could not load participants')
  const cohorts = (await cRes.json()).cohorts || []
  const drafts = oRes.ok ? (await oRes.json()).data || [] : []
  const reviews = rRes.ok ? (await rRes.json()).data || [] : []

  const people = []
  cohorts.forEach((c) => {
    c.participants.forEach((p) => {
      const steps = [1, 2, 3].map((n) => {
        const mine = drafts.find((d) => d.participant_id === p.id && d.form_number === n)
        if (mine) return missingItems({ ...emptyForm(), ...(mine.form || {}) }).length === 0 ? 'done' : 'prog'
        const added = p.forms.find((f) => f.formNumber === n && f.byAdmin)
        if (added) return missingItems({ ...emptyForm(), ...(added.form || {}) }).length === 0 ? 'done' : 'prog'
        return p.forms.some((f) => f.formNumber === n) ? 'other' : 'none'
      })
      const myReview = reviews.find((r) => r.participant_id === p.id)
      steps.push(myReview
        ? (missingReviewItems({ ...emptyReview(), ...(myReview.review || {}) }).length === 0 ? 'done' : 'prog')
        : p.review ? 'other' : 'none')
      people.push({ id: p.id, name: p.name, cohortId: c.id, cohortName: c.name, steps })
    })
  })
  people.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }))
  return { cohorts: cohorts.map((c) => ({ id: c.id, name: c.name })), people }
}

export function useMentorParticipants(enabled = true) {
  const [data, setData] = useState(cache)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!enabled) return undefined
    let live = true
    const refresh = () => load()
      .then((d) => { cache = d; if (live) { setData(d); setError('') } })
      .catch((e) => live && setError(e.message))
    refresh()
    window.addEventListener(CHANGED_EVENT, refresh)
    return () => { live = false; window.removeEventListener(CHANGED_EVENT, refresh) }
  }, [enabled])

  return { cohorts: data?.cohorts || [], people: data?.people || [], loaded: !!data, error }
}

// Initials for the round avatar: "Jane Smith" → "JS", "Smith, Jane" → "JS".
export function initials(name = '') {
  const parts = name.includes(',') ? name.split(',').map((s) => s.trim()).reverse() : name.trim().split(/\s+/)
  return ((parts[0]?.[0] || '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase() || '?'
}

const AVATAR_COLORS = ['#78b3e0', '#69cce6', '#c9d647', '#ffb366', '#a9c7ea']
export function avatarColor(id = '') {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0
  return AVATAR_COLORS[h % AVATAR_COLORS.length]
}

// "Test Participant" (any name containing the word "test") is the practice participant.
export const isTestParticipant = (name = '') => /\btest\b/i.test(name)
