// A facility's page (src/pages/facility/[id].astro). Five small jobs, each of which the
// page works without:
//   - the facility's name stays at the top of the screen once the title has scrolled away
//   - today's hours ("Open now", "Open until 5:30 PM") in place of the standing office and gate hours
//   - the size a visitor looked at before (?size=10x10) gets one line under the facility's name
//     and is marked in the price list, live or static; its group is picked in the request form.
//     The page never moves by itself: the facility comes first (Neil, 12/22/2026)
//   - the request form is checked and sent, or handed to the mail app
//   - the Google map loads only when asked for
import { formatTime, openNow, statusAt } from '../lib/hours.js'
import { parkingGroup, storageGroup } from '../lib/units.js'
import { GS } from './app.js'
import { sendLead } from './google.js'
import { lockShut } from './send-lock.js'

const FACILITY_TIME_ZONE = 'America/Los_Angeles'
const HTTP_TOO_MANY_REQUESTS = 429
const MIN_PHONE_DIGITS = 7
// Room above a size that is scrolled to: the row with the facility's name and the small header.
const SIZE_CLEARANCE_PX = 92
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

// The day and time at the facility right now, whatever the visitor's own clock says.
function facilityNow() {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: FACILITY_TIME_ZONE, weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date())
  const part = (type) => parts.find((p) => p.type === type)?.value
  return { day: WEEKDAYS.indexOf(part('weekday')), minutes: Number(part('hour')) * 60 + Number(part('minute')) }
}

const opensWhen = (status) => `${status.inDays === 0 ? 'today' : status.inDays === 1 ? 'tomorrow' : DAY_NAMES[status.day]} at ${formatTime(status.opens)}`

// "Open until 5:30 PM", "Closed, opens tomorrow at 8:30 AM", or nothing for a week with
// no hours at all. "Open now" itself is said once, beside the title.
const nowText = (status) => (status.open ? `Open until ${formatTime(status.until)}` : status.opens == null ? '' : `Closed, opens ${opensWhen(status)}`)

// Rewrites the office and gate lines at the top of the page for this moment, and says
// beside the title whether the facility is open now.
function showOpenNow(box) {
  const { day, minutes } = facilityNow()
  if (day < 0) return
  const status = {}
  let shown = 0
  for (const name of ['office', 'gate']) {
    status[name] = statusAt(JSON.parse(box.dataset[name]), day, minutes)
    const line = box.querySelector(`[data-hours-line="${name}"]`)
    const text = nowText(status[name])
    if (!line || !text) continue
    line.textContent = text
    shown++
  }
  if (!shown) return
  box.querySelector('[data-hours-title]').textContent = 'Today’s hours'
  // With no office on site, "Open now" would promise one: the word follows the gate alone.
  const now = openNow(box.dataset.hasOffice === 'false' ? { open: false } : status.office, status.gate)
  const word = box.querySelector('[data-open-text]')
  word.textContent = now.text
  word.classList.toggle('text-lime-deep', now.open)
  word.classList.toggle('text-slate', !now.open)
  box.querySelector('[data-open-state]').hidden = false
}

// The exact size a visitor arrived looking for, when this facility has it: { group, label }.
// It goes into the request so the office knows which size in the group was meant.
let exactSize = null

// Marks one group of the price list and picks it in the form.
function wantGroup(id, item = null) {
  const select = document.getElementById('request-size')
  if (select && [...select.options].some((o) => o.value === id)) select.value = id
  document.querySelectorAll('.price-row.is-wanted, [data-size-key].is-wanted').forEach((el) => el.classList.remove('is-wanted'))
  const row = document.querySelector(`.price-row[data-group="${CSS.escape(id)}"]`)
  exactSize = item && row ? { group: id, label: item.querySelector('strong').textContent } : null
  if (!row) return
  row.classList.add('is-wanted')
  item?.classList.add('is-wanted')
}

// "10x10" or "12x40-parking" → which kind of space, how it is measured (floor area for
// a unit, length for a space) and the key a size in the price list carries.
function readSize(id) {
  const m = /^(\d{1,3})x(\d{1,3})(-parking)?$/.exec(id)
  if (!m) return null
  const [short, long] = [Number(m[1]), Number(m[2])].sort((a, b) => a - b)
  return m[3] ? { kind: 'space', measure: long, key: `p${long}` } : { kind: 'unit', measure: short * long, key: `${short}x${long}` }
}

// This facility's answer to a size, among the sizes on the page (each carries its key and its
// measure): the size itself, else the smallest one at least as big, else the largest.
function closestTo(size, items) {
  const exact = items.find((el) => el.dataset.sizeKey === size.key)
  const byMeasure = (a, b) => Number(a.dataset.measure) - Number(b.dataset.measure)
  const sorted = [...items].sort(byMeasure)
  return { exact: Boolean(exact), item: exact ?? sorted.find((el) => Number(el.dataset.measure) >= size.measure) ?? sorted.at(-1) }
}

// "a 10×10", "an 8×12", "a 40 ft space": the size the visitor looked at.
const sizeWords = (size) => (size.kind === 'space' ? `${size.measure} ft space` : size.key.replace('x', '×'))
const withArticle = (words) => `${/^(8|11\D|18\D)/.test(words) ? 'an' : 'a'} ${words}`

// The line under the facility's name about the size looked at, and what this facility has for
// it. "See it" goes to that size in the list; nothing moves until it is pressed.
function sizeHere(size, { exact, label, price, target }) {
  const line = document.querySelector('[data-size-here]')
  if (!line) return
  const { city } = line.dataset
  const cost = price ? `, ${price}` : ''
  line.querySelector('[data-size-words]').textContent = exact
    ? `${city} has the ${sizeWords(size)} you looked at${cost}.`
    : `You looked at ${withArticle(sizeWords(size))}. The closest in ${city} is ${label}${cost}.`
  line.querySelector('a').addEventListener('click', (event) => {
    event.preventDefault()
    // A filter over the live list may have hidden the row: show them all again.
    if (target.hidden) document.querySelector('[data-live-list] [data-filter=""]')?.click()
    GS.scrollTo(target, { offset: -SIZE_CLEARANCE_PX })
  })
  line.hidden = false
}

// The static price list (src/components/facility/PriceList.jsx): the size and its group are marked.
function wantStaticSize(size) {
  const items = [...document.querySelectorAll(`.price-row[data-kind="${size.kind}"] [data-size-key]`)]
  if (items.length === 0) return
  const { exact, item } = closestTo(size, items)
  const row = item.closest('.price-row')
  wantGroup(row.dataset.group, exact ? item : null)
  const label = item.querySelector('strong').textContent
  sizeHere(size, { exact, label, price: `${item.textContent.replace(label, '').trim()} /mo`, target: row })
}

// The live list arrives after the page (src/scripts/live-units.js says so with "gs:units"): the
// closest row gets a line saying what it is. The size's group is picked in the form at once.
function wantLiveSize(size) {
  const name = size.kind === 'space' ? parkingGroup(size.measure).name : storageGroup(size.measure).name
  const group = `${size.kind}s-${name.toLowerCase().replace(/\s+/g, '-')}`
  wantGroup(group)
  document.addEventListener(
    'gs:units',
    () => {
      const rows = [...document.querySelectorAll(`.live-row[data-kind="${size.kind}"]`)]
      if (rows.length === 0) return
      const { exact, item: row } = closestTo(size, rows)
      const { size: label, price } = row.dataset
      const { city } = document.querySelector('[data-size-here]').dataset
      if (exact) exactSize = { group, label }
      row.classList.add('is-wanted')
      row.prepend(
        Object.assign(document.createElement('p'), {
          className: 'row-wanted col-span-full text-[14px] font-bold text-lime-deep',
          textContent: exact ? `The ${sizeWords(size)} you looked at` : `Closest in ${city} to the ${sizeWords(size)} you looked at`,
        }),
      )
      sizeHere(size, { exact, label, price, target: row })
    },
    { once: true },
  )
}

const oneLine = (value) => String(value ?? '').replace(/\s+/g, ' ').trim()

function readRequest(form) {
  const data = new FormData(form)
  const select = form.elements.size
  return {
    name: oneLine(data.get('name')).replace(/[<>",;]/g, ''),
    phone: oneLine(data.get('phone')),
    email: oneLine(data.get('email')),
    want: oneLine(data.get('want')),
    size: select.value ? oneLine(select.selectedOptions[0].textContent) : 'Not sure yet',
    looked: exactSize && exactSize.group === select.value ? exactSize.label : '',
    date: oneLine(data.get('date')),
    earliest: form.elements.date.min,
    note: String(data.get('note') ?? '').replace(/\r\n?/g, '\n').trim(),
  }
}

// Which fields are wrong, by name. Empty when the request can be sent.
function problems(fields, max) {
  const bad = []
  if (!fields.name || fields.name.length > max.name) bad.push('name')
  if (fields.phone.replace(/\D/g, '').length < MIN_PHONE_DIGITS || fields.phone.length > max.phone) bad.push('phone')
  if (!EMAIL_PATTERN.test(fields.email) || fields.email.length > max.email) bad.push('email')
  // The date box offers no past day, but one can still be typed (and some phones let it be picked).
  if (fields.date && fields.date < fields.earliest) bad.push('date')
  return bad
}

const CHECKED = ['date', 'name', 'phone', 'email']

function markField(form, name, wrong) {
  form.elements[name].setAttribute('aria-invalid', String(wrong))
  form.querySelector(`[data-error-for="${name}"]`).hidden = !wrong
}

// Shows each problem under its own field and moves to the first one.
function markProblems(form, bad) {
  for (const name of CHECKED) markField(form, name, bad.includes(name))
  const first = CHECKED.find((name) => bad.includes(name))
  if (first) form.elements[first].focus()
}

// "2026-12-24" → "12/24/2026"
const usDate = (iso) => (/^\d{4}-\d{2}-\d{2}$/.test(iso) ? `${iso.slice(5, 7)}/${iso.slice(8)}/${iso.slice(0, 4)}` : iso)

// The request as the message the office reads.
function requestMessage(fields, city) {
  return [
    `Space request for Greens Storage ${city}`,
    fields.want ? `Request: ${fields.want}` : '',
    `Wants: ${fields.size}`,
    fields.looked ? `Size looked at: ${fields.looked}` : '',
    `Move-in date: ${fields.date ? usDate(fields.date) : 'Not given'}`,
    `Phone: ${fields.phone}`,
    fields.note ? `\n${fields.note}` : '',
  ]
    .filter(Boolean)
    .join('\n')
}

function show(card, kind) {
  const status = card.querySelector('[data-request-status]')
  status.replaceChildren(card.querySelector(`template[data-request-message="${kind}"]`).content.cloneNode(true))
  GS.scrollTo(card)
  return status
}

async function post(endpoint, body) {
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
    })
    if (response.status === HTTP_TOO_MANY_REQUESTS) return 'busy'
    return response.ok ? 'sent' : 'failed'
  } catch {
    return 'failed'
  }
}

// Checks the form, then posts it (the same JSON the contact form sends) or opens the
// mail app. One send at a time.
async function sendRequest(form, card) {
  if (form.getAttribute('aria-busy') === 'true') return
  // The padlock on the button snaps shut and the button says "Sent"; a moment later the
  // form gives way to the confirmation.
  const sent = async () => {
    await lockShut(form)
    form.hidden = true
    show(card, 'sent').querySelector('[data-request-focus]')?.focus({ preventScroll: true })
  }
  // Bots fill the hidden field; pretend it worked.
  if (form.elements.gs_hp.value) return sent()

  const fields = readRequest(form)
  const bad = problems(fields, JSON.parse(form.dataset.maxLengths))
  markProblems(form, bad)
  if (bad.length) return

  const { endpoint, email, subject, city } = form.dataset
  const message = requestMessage(fields, city)
  if (!endpoint) {
    const body = [`Name: ${fields.name}`, `Email: ${fields.email}`, '', message].join('\n').replace(/\n/g, '\r\n')
    window.location.href = `mailto:${email}?subject=${encodeURIComponent(`${subject} · ${city}`)}&body=${encodeURIComponent(body)}`
    return show(card, 'mail')
  }

  form.setAttribute('aria-busy', 'true')
  const result = await post(endpoint, { name: fields.name, email: fields.email, phone: fields.phone, location: city, message })
  form.removeAttribute('aria-busy')
  if (result !== 'sent') return show(card, result)
  sendLead({ source: 'facility_request', facility: city })
  return sent()
}

// Swaps the placeholder for Google's map.
function loadMap(frame) {
  const map = document.createElement('iframe')
  map.title = frame.dataset.mapTitle
  map.src = frame.dataset.mapSrc
  map.referrerPolicy = 'no-referrer-when-downgrade'
  map.className = 'absolute inset-0 block h-full w-full border-0'
  frame.replaceChildren(map)
  map.focus()
}

const hoursBox = document.querySelector('[data-open-now]')
if (hoursBox) showOpenNow(hoursBox)

// The facility's name at the top of the screen, once the page's own title has scrolled away.
const strip = document.querySelector('.site-strip')
const title = document.querySelector('main h1')
if (strip && title && 'IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => strip.classList.toggle('is-on', !entry.isIntersecting && entry.boundingClientRect.top < 0)).observe(title)
}

const lookedAt = readSize(new URLSearchParams(window.location.search).get('size') ?? '')
if (lookedAt) document.querySelector('[data-live-units]') ? wantLiveSize(lookedAt) : wantStaticSize(lookedAt)

document.addEventListener('click', (event) => {
  const ask = event.target.closest('[data-request-group]')
  if (ask) wantGroup(ask.dataset.requestGroup)
  const mapButton = event.target.closest('[data-map-load]')
  if (mapButton) loadMap(mapButton.closest('[data-map-frame]'))
})

const form = document.querySelector('.request-form')
const card = form?.closest('[data-request-card]')
if (form && card) {
  // No past dates: the earliest move-in is today, at the facility.
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: FACILITY_TIME_ZONE }).format(new Date())
  form.elements.date.min = today
  // A field marked as wrong is cleared as soon as it is right.
  form.addEventListener('input', ({ target }) => {
    if (target.getAttribute('aria-invalid') !== 'true') return
    if (!problems(readRequest(form), JSON.parse(form.dataset.maxLengths)).includes(target.name)) markField(form, target.name, false)
  })
  form.addEventListener('submit', (event) => {
    event.preventDefault()
    sendRequest(form, card).catch(() => show(card, 'failed'))
  })
}
