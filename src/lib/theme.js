// Light / dark mode for this browser (saved in localStorage). Dark mode is a whole-page color
// inversion (see index.css): every page darkens at once, and photos and recordings are flipped
// back so they look normal. Brand colors keep their hue but turn lighter.
const KEY = 'coachrice-theme'

export function getTheme() {
  try { return localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light' } catch { return 'light' }
}

export function applyTheme(theme = getTheme()) {
  document.documentElement.classList.toggle('dark', theme === 'dark')
}

export function setTheme(theme) {
  try { localStorage.setItem(KEY, theme) } catch { /* ignore */ }
  applyTheme(theme)
  window.dispatchEvent(new Event('coachrice:theme'))
}
