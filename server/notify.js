// Email an admin when something needs attention (for now: a bug report or feedback from the "?" help menu).
// Uses Resend's HTTP API (https://resend.com), so no new package is needed. It is OFF until these Vercel
// environment variables are set, and a failure here never stops the report from being saved.
//   RESEND_API_KEY        the Resend API key
//   NOTIFY_FROM_EMAIL     a sender Resend has verified, such as "CoachRICE <notifications@yourdomain.edu>"
//   FEEDBACK_NOTIFY_EMAIL who gets the email; one address, or several separated by commas
const oneLine = (v, n) => String(v || '').replace(/[\r\n]+/g, ' ').trim().slice(0, n)

export async function sendAdminEmail({ subject, text }) {
  const key = process.env.RESEND_API_KEY
  const from = process.env.NOTIFY_FROM_EMAIL
  const to = (process.env.FEEDBACK_NOTIFY_EMAIL || '').split(',').map((s) => s.trim()).filter(Boolean)
  if (!key || !from || to.length === 0) return false // not set up: stay quiet
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 5000)
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to, subject: oneLine(subject, 200), text: String(text || '').slice(0, 8000) }),
      signal: controller.signal,
    })
    if (!res.ok) console.error('Admin email was refused:', res.status, (await res.text().catch(() => '')).slice(0, 300))
    return res.ok
  } catch (e) {
    console.error('Admin email failed:', e?.message || e)
    return false
  } finally {
    clearTimeout(timer)
  }
}

// The email for one bug report or piece of feedback. Plain text only, so nothing the sender typed is ever run as HTML.
export function feedbackEmail({ kind, message, pagePath, sender, adminUrl }) {
  const label = kind === 'bug' ? 'Bug report' : 'Feedback'
  const who = sender?.full_name || sender?.email || 'a signed-in user'
  return {
    subject: `[CoachRICE] ${label} from ${oneLine(who, 80)}`,
    text: [
      `${label} sent from the ? help menu.`,
      '',
      `From: ${sender?.full_name || '(no name)'}${sender?.email ? ` <${sender.email}>` : ''}${sender?.role ? ` (${sender.role})` : ''}`,
      `Page: ${pagePath || '(unknown)'}`,
      '',
      message,
      '',
      adminUrl ? `Read all reports: ${adminUrl} (Evidence reports and Feedback tabs live in History / Data)` : '',
    ].join('\n'),
  }
}
