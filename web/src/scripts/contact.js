// Contact form (src/components/contact/ContactForm.jsx).
//
// Without this script the form still works: its action is a mailto: address, so the
// browser hands the fields to the visitor's mail app. With it, the form is checked
// before it goes anywhere. A required field that is not valid gets
// its message under it (aria-invalid on the field, the message tied to it with
// aria-describedby), the cursor goes to the first such field, and each message goes
// away as its field is put right. A valid form is then either
//   - posted as JSON to the mail endpoint named in data-endpoint (PUBLIC_CONTACT_ENDPOINT):
//     { name, email, phone, location, message }. Any 2xx answer means sent, 429 means
//     too many messages, anything else means it was not sent; or
//   - with no endpoint, opened in the visitor's mail app as a ready-written email.
// The result is shown by copying one of the <template data-contact-message> blocks
// into the live region above the form, so screen readers announce it.
//
// Guards against programs that fill in forms by themselves (none of them bothers a person):
//   - a hidden field people never see; a program that fills it is told "sent" and nothing goes
//   - a person types, taps or clicks in the form; a form sent with no such input is dropped the same way
//   - nobody fills this form in under MIN_FILL_MS, so a faster send waits until that time has passed
//   - a web link in the name or the message is refused, with a message under the field
//   - one browser sends at most MAX_SENDS messages in SEND_WINDOW_MS
// They raise the cost for a program; they cannot stop a determined one. The endpoint must
// check again on the server (a challenge such as Cloudflare Turnstile, and its own limits).
//
// Also here: the email link on each store's row (put together on load, see
// ContactSide.jsx), and the Facility list sorted nearest first when the browser may say
// where the visitor is.
import { GS } from './app.js'
import { byDistance, milesText } from '../lib/nearby.js'
import { sendLead } from './google.js'
import { lockShut } from './send-lock.js'

const HTTP_TOO_MANY_REQUESTS = 429
const MIN_EMAIL_LENGTH = 6
const MIN_FILL_MS = 3000
const MAX_SENDS = 3
const SEND_WINDOW_MS = 30 * 60 * 1000
const SENDS_KEY = 'gs-contact-sends'
// http://, https://, www., a BBCode [url] or [link], an HTML link. A plain email address
// or "10x10" is fine.
const LINK_PATTERN = /(https?:\/\/|\bwww\.|\[\/?(url|link)\b|<\s*a\b|href\s*=)/i
// name@host.tld: no spaces, at least one dot in the host, and no part of the host
// starting or ending with a hyphen.
const EMAIL_PATTERN = /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~.-]+@(?:[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?\.)+[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/

const oneLine = (value) => value.replace(/\s+/g, ' ').trim()
// Quotes, brackets and separators would garble the Reply-To header of the email.
const cleanName = (value) => oneLine(value.replace(/[<>",;]/g, ''))
// Counted in characters, as PHP's mb_strlen did: an emoji is one, not two.
const lengthOf = (value) => [...value].length

function readFields(form) {
  const data = new FormData(form)
  const text = (key) => String(data.get(key) ?? '')
  return {
    name: cleanName(text('name')),
    email: text('email').trim(),
    phone: oneLine(text('phone')),
    location: oneLine(text('location')),
    message: text('message').replace(/\r\n?/g, '\n').trim(),
  }
}

const hasLink = (value) => LINK_PATTERN.test(value)

// The required fields, in the order they are on the form, each with its test. A test
// answers '' when the field is right, 'message' when it is empty or wrong, and 'links'
// when it carries a web link.
//   cities  the facilities in the list; only one of them is accepted
const checksFor = (cities) => ({
  name: (fields) => (!fields.name ? 'message' : hasLink(fields.name) ? 'links' : ''),
  email: (fields) => (fields.email.length >= MIN_EMAIL_LENGTH && EMAIL_PATTERN.test(fields.email) ? '' : 'message'),
  location: (fields) => (cities.includes(fields.location) ? '' : 'message'),
  message: (fields) => (!fields.message ? 'message' : hasLink(fields.message) ? 'links' : ''),
})

// Nothing may be over its limit.
const withinLimits = (fields, maxLengths) => Object.entries(maxLengths).every(([key, max]) => lengthOf(fields[key] ?? '') <= max)

// Marks one field as wrong, with the message for what is wrong under it, or clears both.
//   problem  '' for right, else 'message' or 'links' (which data- message to show)
function markField(form, name, problem) {
  const control = form.elements[name]
  const error = form.querySelector(`[data-error-for="${name}"]`)
  if (problem) control.setAttribute('aria-invalid', 'true')
  else control.removeAttribute('aria-invalid')
  if (!error) return
  error.textContent = problem ? (error.dataset[problem] ?? error.dataset.message) : ''
  error.hidden = !problem
}

// Checks every required field, marks each, and returns the names of those that are wrong.
function checkFields(form, fields, checks) {
  const problems = Object.fromEntries(Object.entries(checks).map(([name, check]) => [name, check(fields)]))
  Object.entries(problems).forEach(([name, problem]) => markField(form, name, problem))
  return Object.keys(problems).filter((name) => problems[name])
}

// The times this browser sent a message in the last SEND_WINDOW_MS. A browser that keeps
// nothing (private mode, storage turned off) is simply not counted.
function recentSends(now) {
  try {
    const kept = JSON.parse(localStorage.getItem(SENDS_KEY) || '[]')
    return Array.isArray(kept) ? kept.filter((time) => typeof time === 'number' && now - time < SEND_WINDOW_MS) : []
  } catch {
    return []
  }
}

function countSend(now) {
  try {
    localStorage.setItem(SENDS_KEY, JSON.stringify([...recentSends(now), now]))
  } catch {
    // Nothing to keep it in; the limit just does not apply.
  }
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// The email the old site sent: "Website enquiry · Temecula", then the details and the message.
function mailtoLink(to, subject, fields) {
  const fullSubject = fields.location ? `${subject} · ${fields.location}` : subject
  const body = [
    `Name: ${fields.name}`,
    `Email: ${fields.email}`,
    `Phone: ${fields.phone}`,
    `Facility: ${fields.location}`,
    '',
    fields.message,
  ].join('\n')
  // Mail apps expect the line breaks in a mailto: link as CRLF.
  return `mailto:${to}?subject=${encodeURIComponent(fullSubject)}&body=${encodeURIComponent(body.replace(/\n/g, '\r\n'))}`
}

// Returns which message to show: 'sent', 'busy' or 'failed'.
async function post(endpoint, fields) {
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(fields),
    })
    if (response.status === HTTP_TOO_MANY_REQUESTS) return 'busy'
    return response.ok ? 'sent' : 'failed'
  } catch {
    // No connection, or the endpoint cannot be reached: the visitor is told it was
    // not sent and given the email address to use instead.
    return 'failed'
  }
}

// Puts one of the prepared messages into the live region and brings it into view,
// as the old site did by reloading the page at #form.
function show(card, kind) {
  const status = card.querySelector('[data-contact-status]')
  const message = card.querySelector(`template[data-contact-message="${kind}"]`)
  status.replaceChildren(message.content.cloneNode(true))
  GS.scrollTo(card)
  return status
}

// The padlock on the button shuts, then the thank-you panel takes the place of the form.
async function showSent(card, form) {
  await lockShut(form)
  form.hidden = true
  show(card, 'sent').querySelector('[data-contact-focus]')?.focus({ preventScroll: true })
}

// Checks the form, then posts it or opens the mail app. One send at a time: a second
// press while the first is still on its way does nothing.
//   state  { openedAt, touched }: when the page was ready, and whether a person used the form
async function submit(form, card, { maxLengths, checks, state }) {
  if (form.getAttribute('aria-busy') === 'true') return
  // A program filled the hidden field, or sent the form without anyone typing, tapping or
  // clicking in it: tell it the message went, and send nothing.
  if (form.elements.gs_hp.value || !state.touched) return showSent(card, form)

  const fields = readFields(form)
  const wrong = checkFields(form, fields, checks)
  if (wrong.length) {
    // The messages under the fields say what to fix; an older notice above the form goes.
    card.querySelector('[data-contact-status]').replaceChildren()
    return form.elements[wrong[0]].focus()
  }
  if (!withinLimits(fields, maxLengths)) return show(card, 'failed')
  if (recentSends(Date.now()).length >= MAX_SENDS) return show(card, 'busy')

  form.setAttribute('aria-busy', 'true')
  // Faster than a person fills a form: wait out the rest of the time, then go on.
  await wait(Math.max(0, state.openedAt + MIN_FILL_MS - Date.now()))
  const { endpoint, email, subject } = form.dataset
  if (!endpoint) {
    form.removeAttribute('aria-busy')
    countSend(Date.now())
    window.location.href = mailtoLink(email, subject, fields)
    return show(card, 'mail')
  }

  const result = await post(endpoint, fields)
  form.removeAttribute('aria-busy')
  if (result !== 'sent') return show(card, result)
  countSend(Date.now())
  sendLead({ source: 'contact_form', facility: fields.location })
  return showSent(card, form)
}

// What a "Check availability" link asked about: /contact/?facility=Temecula&unit=10x10
// (or unit=vehicle for parking). Returns '' when the link named no size we know.
async function requestedSpace(unit) {
  if (!unit) return ''
  if (unit === 'vehicle') return 'RV, car or boat parking'
  try {
    // Loaded only when a link asks for a size, so other visitors do not download the size tables.
    const { findSize } = await import('../lib/units.js')
    const size = findSize(unit)
    return size ? `a ${size.label} unit` : ''
  } catch {
    // The starter message is a convenience; without the size tables the box just stays empty.
    return ''
  }
}

// Picks the location and writes a starter message from the link that led here. Only a
// city in the list is accepted, and a message already in the box is left alone.
async function prefill(form) {
  const params = new URLSearchParams(window.location.search)
  const wanted = (params.get('facility') ?? '').trim()
  const select = form.elements.location
  const city = wanted && [...select.options].some((option) => option.value === wanted) ? wanted : ''
  if (city) select.value = city

  const what = await requestedSpace((params.get('unit') ?? '').trim())
  const box = form.elements.message
  if (what && !box.value) box.value = `Hi, I'd like to check availability for ${what}${city ? ` at Greens Storage ${city}` : ''}.`
}

// Orders the Facility list nearest first, each with its distance ("Temecula, 4 miles"),
// keeping whichever facility is picked. The placeholder stays on top.
function sortNearest(form, coords) {
  const select = form.elements.location
  const picked = select.value
  const options = new Map([...select.options].filter((option) => option.value).map((option) => [option.value, option]))
  const nearest = byDistance((GS.locations || []).filter((l) => options.has(l.city) && l.coords), coords)
  for (const l of nearest) {
    const option = options.get(l.city)
    option.textContent = `${l.city}, ${milesText(l.miles)}`
    select.append(option)
  }
  select.value = picked
  return nearest.length > 0
}

// Asks the browser where the visitor is and sorts the list by it. Says so under the list.
function findNearest(form, line) {
  const note = line.querySelector('[data-nearest-note]')
  const button = line.querySelector('[data-nearest-button]')
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => {
      if (!sortNearest(form, [coords.latitude, coords.longitude])) return
      button.hidden = true
      note.textContent = 'Nearest to you first.'
      line.hidden = false
    },
    () => {
      // Turned down or not found: the list stays as it is, and the offer goes away.
      line.hidden = true
    },
    { maximumAge: 10 * 60 * 1000, timeout: 10000 },
  )
}

// Sorts at once when the visitor already lets this site know where they are; offers a
// button when the browser would ask first; shows nothing when it was turned down.
async function offerNearest(form) {
  const line = form.querySelector('[data-nearest]')
  if (!line || !navigator.geolocation) return
  let permission = 'prompt'
  try {
    permission = (await navigator.permissions?.query({ name: 'geolocation' }))?.state ?? 'prompt'
  } catch {
    // A browser that cannot answer the question gets the button.
  }
  if (permission === 'granted') return findNearest(form, line)
  if (permission === 'denied') return
  const button = line.querySelector('[data-nearest-button]')
  button.hidden = false
  line.hidden = false
  button.addEventListener('click', () => findNearest(form, line))
}

// Turns each store's Email link (ContactSide.jsx) into a mailto: link, put together here
// so the address is never written whole in the page.
function joinEmailLinks() {
  for (const link of document.querySelectorAll('a[data-mail-box][data-mail-domain]')) {
    const { mailBox, mailDomain, mailSubject } = link.dataset
    const subject = mailSubject ? `?subject=${encodeURIComponent(mailSubject)}` : ''
    link.href = `mailto:${mailBox}@${mailDomain}${subject}`
  }
}

joinEmailLinks()

const form = document.querySelector('.contact-form')
const card = form?.closest('[data-contact-card]')
if (form && card) {
  // Read before taking over the form: if the limits are missing, the form keeps its
  // plain mailto: action instead of a submit button that does nothing.
  const maxLengths = JSON.parse(form.dataset.maxLengths)
  const cities = [...form.elements.location.options].map((option) => option.value).filter(Boolean)
  const checks = checksFor(cities)
  const state = { openedAt: Date.now(), touched: false }
  // Only input from a person counts (isTrusted): a script's own events do not.
  const touch = (event) => {
    if (event.isTrusted) state.touched = true
  }
  for (const type of ['keydown', 'pointerdown', 'input', 'change']) form.addEventListener(type, touch, { capture: true })
  // The messages under the fields take the place of the browser's own pop-up bubbles.
  form.noValidate = true
  // A field marked as wrong is checked again as it is changed, and cleared once it is right.
  const recheck = ({ target }) => {
    const name = target.name
    if (checks[name] && target.getAttribute('aria-invalid') === 'true' && !checks[name](readFields(form))) markField(form, name, '')
  }
  form.addEventListener('input', recheck)
  form.addEventListener('change', recheck)
  form.addEventListener('submit', (event) => {
    event.preventDefault()
    // Whatever goes wrong, the visitor is told it was not sent and how to reach us.
    submit(form, card, { maxLengths, checks, state }).catch(() => show(card, 'failed'))
  })
  prefill(form)
  offerNearest(form)
}
