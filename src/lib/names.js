// First and last name of an account. Uses users.first_name / last_name when set
// (migrations/add_user_first_last_name.sql); older rows fall back to splitting full_name at the first space.
export function nameParts(u) {
  if (u?.first_name) return { first: u.first_name, last: u.last_name || '' }
  const parts = (u?.full_name || '').trim().split(/\s+/).filter(Boolean)
  return { first: parts[0] || '', last: parts.slice(1).join(' ') }
}

export const joinName = (first, last) => [String(first || '').trim(), String(last || '').trim()].filter(Boolean).join(' ')
