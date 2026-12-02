import { appConfirm } from './appConfirm'

// "There are unsaved changes…" when someone leaves an open form.
// An open form registers a guard ({ isDirty, save }). Layout asks before moving to another page or
// signing out, and the form's own Back button asks too. The question is shown by the dialog that
// Layout mounts (UnsavedDialog); without it, a plain browser confirm is used.

const guards = new Set() // the SOF page and the CRF inside it can both register one
let host = null

export function setLeaveGuard(g) {
  guards.add(g)
  return () => { guards.delete(g) }
}
const dirtyGuards = () => [...guards].filter((g) => g.isDirty())

export function registerUnsavedHost(fn) {
  host = fn
  return () => { if (host === fn) host = null }
}

// Resolves to 'save', 'discard' or 'stay'.
export function askUnsaved() {
  if (host) return host()
  return Promise.resolve(window.confirm('There are unsaved changes. Leave without saving?') ? 'discard' : 'stay')
}

// true when it is fine to leave (nothing unsaved, saved now, or the person chose to discard).
export async function canLeave() {
  const dirty = dirtyGuards()
  if (!dirty.length) return true
  const choice = await askUnsaved()
  if (choice === 'stay') return false
  if (choice === 'save') {
    const ok = (await Promise.all(dirty.map((g) => g.save()))).every(Boolean)
    if (!ok) return appConfirm({ title: 'Could not save', message: 'Your changes could not be saved. Leave anyway?', confirmLabel: 'Leave anyway', danger: true })
  }
  return true
}

// Closing or reloading the tab while a form has unsaved changes shows the browser's own warning.
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', (e) => {
    if (dirtyGuards().length) { e.preventDefault(); e.returnValue = '' }
  })
}
