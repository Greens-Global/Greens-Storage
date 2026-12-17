// Reads the hours a facility is written with ("Mon – Sat", "8:30 AM – 5:30 PM") into numbers,
// so a page can say "Open now" and search engines get the hours in their own format.
// Plain JavaScript, unit-tested. All times are the facility's local time.

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const dayIndex = (name) => DAYS.findIndex((d) => d.toLowerCase().startsWith(name.trim().toLowerCase().slice(0, 3)))

// "8:30 AM" → 510 (minutes after midnight), or null when it is not a time.
export function parseTime(text) {
  const m = /^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)$/i.exec(String(text).trim())
  if (!m) return null
  const hour = (Number(m[1]) % 12) + (m[3].toUpperCase() === 'PM' ? 12 : 0)
  return hour * 60 + Number(m[2] ?? 0)
}

// "8:30 AM – 5:30 PM" → [510, 1050]; "Closed" or anything else → null.
export function parseRange(text) {
  const [from, to] = String(text).split(/\s*[–-]\s*/)
  const open = parseTime(from)
  const close = parseTime(to ?? '')
  return open == null || close == null ? null : [open, close]
}

// "Mon – Sat" → [1, 2, 3, 4, 5, 6]; "Sunday" → [0]; "Daily" → all seven.
export function parseDays(text) {
  const t = String(text).trim()
  if (/^(daily|every day)$/i.test(t)) return [0, 1, 2, 3, 4, 5, 6]
  const [from, to] = t.split(/\s*[–-]\s*/).map(dayIndex)
  if (from == null || from < 0) return []
  if (to == null || to < 0) return [from]
  const days = []
  for (let d = from; ; d = (d + 1) % 7) {
    days.push(d)
    if (d === to) break
  }
  return days
}

// [[days, hours], ...] → seven entries, Sunday first: [open, close] or null when closed.
export function weekOf(pairs) {
  const week = Array(7).fill(null)
  for (const [days, hours] of pairs) {
    const range = parseRange(hours)
    for (const d of parseDays(days)) week[d] = range
  }
  return week
}

// "Daily 6:00 AM – 10:00 PM" → the same seven-day shape.
export const gateWeek = (access) => weekOf([['Daily', String(access).replace(/^daily\s*/i, '')]])

// 510 → "8:30 AM"
export function formatTime(minutes) {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`
}

// 510 → "08:30", the form schema.org wants.
export const isoTime = (minutes) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`

// Whether a week is open at a moment, and when that changes. `day` is 0 for Sunday and
// `minutes` is minutes after midnight, both in the facility's own time zone.
//   → { open: true, until: 1320 }                       open now, closes 10:00 PM
//   → { open: false, opens: 510, inDays: 1, day: 1 }    closed, opens Monday 8:30 AM
export function statusAt(week, day, minutes) {
  const today = week[day]
  if (today && minutes >= today[0] && minutes < today[1]) return { open: true, until: today[1] }
  for (let ahead = 0; ahead < 8; ahead++) {
    const d = (day + ahead) % 7
    const range = week[d]
    if (range && (ahead > 0 || minutes < range[0])) return { open: false, opens: range[0], inDays: ahead, day: d }
  }
  return { open: false, opens: null, inDays: null, day: null }
}

// The sentence for a status: "Open now until 10:00 PM", "Closed now. Opens Monday at 8:30 AM".
export function statusText(status) {
  if (status.open) return `Open now until ${formatTime(status.until)}`
  if (status.opens == null) return 'Closed'
  const when = status.inDays === 0 ? 'today' : status.inDays === 1 ? 'tomorrow' : DAYS[status.day]
  return `Closed now. Opens ${when} at ${formatTime(status.opens)}`
}

// The word beside "Today's hours" at the top of a facility's page: "Open now" while the
// office is open, "Gate open now" while only the gate is (a tenant can get in, but nobody
// is at the desk), and "Closed now" when neither is.
//   office, gate  statusAt() for each
export function openNow(office, gate) {
  if (office.open) return { text: 'Open now', open: true }
  if (gate.open) return { text: 'Gate open now', open: true }
  return { text: 'Closed now', open: false }
}

// Hours for schema.org: one entry per run of days that share the same hours.
export function openingHoursSpec(week) {
  const groups = new Map()
  week.forEach((range, d) => {
    if (!range) return
    const key = range.join('-')
    groups.set(key, { range, days: [...(groups.get(key)?.days ?? []), DAYS[d]] })
  })
  return [...groups.values()].map(({ range, days }) => ({
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: days,
    opens: isoTime(range[0]),
    closes: isoTime(range[1]),
  }))
}
