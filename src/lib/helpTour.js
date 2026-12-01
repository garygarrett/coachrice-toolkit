import { useEffect, useRef, useState } from 'react'

// The "?" help menu (src/components/HelpMenu.jsx) lives in Layout, so every signed-in page has it.
// A page that has its own guided tour tells the menu how to start it with usePageTour().
// A page with no tour registers nothing; the menu then opens the Session Observation Form tour for accounts that have it.
let current = null // { run, hidden } or null
const listeners = new Set()
const notify = () => listeners.forEach((fn) => fn())

// run: function that starts this page's tour (or null when the page has no tour right now).
// hidden: true while a tour is open, so the menu steps out of the way.
export function usePageTour(run, hidden = false) {
  const ref = useRef(run)
  ref.current = run
  const has = !!run
  useEffect(() => {
    if (!has) return undefined
    const entry = { run: () => ref.current && ref.current(), hidden }
    current = entry
    notify()
    return () => { if (current === entry) { current = null; notify() } }
  }, [has, hidden])
}

export function usePageTourEntry() {
  const [, bump] = useState(0)
  useEffect(() => {
    const fn = () => bump((n) => n + 1)
    listeners.add(fn)
    return () => { listeners.delete(fn) }
  }, [])
  return current
}
