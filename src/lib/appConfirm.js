// In-app replacement for window.confirm: `if (!(await appConfirm('Delete this?'))) return`.
// The dialog is drawn by ConfirmDialog in Layout.jsx. Pages without Layout fall back to the browser box.
let host = null

export function registerConfirmHost(fn) {
  host = fn
  return () => { if (host === fn) host = null }
}

// message: string, or { title, message, confirmLabel, danger }
export function appConfirm(opts) {
  const o = typeof opts === 'string' ? { message: opts } : opts
  const danger = o.danger ?? /^\s*(delete|remove)/i.test(o.message || '')
  const full = { title: o.title || (danger ? 'Are you sure?' : 'Please confirm'), message: o.message || '', confirmLabel: o.confirmLabel || (danger ? 'Delete' : 'Continue'), danger }
  if (host) return host(full)
  return Promise.resolve(window.confirm(full.message))
}
