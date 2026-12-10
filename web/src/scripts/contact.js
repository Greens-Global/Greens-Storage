// Contact form (src/components/contact/ContactForm.jsx).
//
// Without this script the form still works: its action is a mailto: address, so the
// browser hands the fields to the visitor's mail app. With it, the form is checked the
// way the old WordPress handler checked it. A required field that is not valid gets
// its message under it (aria-invalid on the field, the message tied to it with
// aria-describedby), the cursor goes to the first such field, and each message goes
// away as its field is put right. A valid form is then either
//   - posted as JSON to the mail endpoint named in data-endpoint (PUBLIC_CONTACT_ENDPOINT):
//     { name, email, phone, location, message }. Any 2xx answer means sent, 429 means
//     too many messages, anything else means it was not sent; or
//   - with no endpoint, opened in the visitor's mail app as a ready-written email.
// The result is shown by copying one of the <template data-contact-message> blocks
// into the live region above the form, so screen readers announce it.
import { GS } from './app.js'
import { lockShut } from './send-lock.js'

const HTTP_TOO_MANY_REQUESTS = 429
const MIN_EMAIL_LENGTH = 6
// name@host.tld, the shape WordPress's is_email() accepted: no spaces, at least one
// dot in the host, and no part of the host starting or ending with a hyphen.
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

// The required fields, in the order they are on the form, each with its test: a name,
// a real-looking email and a message.
const CHECKS = {
  name: (fields) => Boolean(fields.name),
  email: (fields) => fields.email.length >= MIN_EMAIL_LENGTH && EMAIL_PATTERN.test(fields.email),
  message: (fields) => Boolean(fields.message),
}

// Nothing may be over its limit.
const withinLimits = (fields, maxLengths) => Object.entries(maxLengths).every(([key, max]) => lengthOf(fields[key] ?? '') <= max)

// Marks one field as wrong, with its message under it, or clears both.
function markField(form, name, invalid) {
  const control = form.elements[name]
  const error = form.querySelector(`[data-error-for="${name}"]`)
  if (invalid) control.setAttribute('aria-invalid', 'true')
  else control.removeAttribute('aria-invalid')
  if (!error) return
  error.textContent = invalid ? error.dataset.message : ''
  error.hidden = !invalid
}

// Checks every required field, marks each, and returns the names of those that are wrong.
function checkFields(form, fields) {
  const wrong = Object.keys(CHECKS).filter((name) => !CHECKS[name](fields))
  Object.keys(CHECKS).forEach((name) => markField(form, name, wrong.includes(name)))
  return wrong
}

// The email the old site sent: "Website enquiry · Temecula", then the details and the message.
function mailtoLink(to, subject, fields) {
  const fullSubject = fields.location ? `${subject} · ${fields.location}` : subject
  const body = [
    `Name: ${fields.name}`,
    `Email: ${fields.email}`,
    `Phone: ${fields.phone}`,
    `Location: ${fields.location || 'Any'}`,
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
async function submit(form, card, maxLengths) {
  if (form.getAttribute('aria-busy') === 'true') return
  // Bots fill the hidden field; pretend it worked.
  if (form.elements.gs_hp.value) return showSent(card, form)

  const fields = readFields(form)
  const wrong = checkFields(form, fields)
  if (wrong.length) {
    // The messages under the fields say what to fix; an older notice above the form goes.
    card.querySelector('[data-contact-status]').replaceChildren()
    return form.elements[wrong[0]].focus()
  }
  if (!withinLimits(fields, maxLengths)) return show(card, 'failed')

  const { endpoint, email, subject } = form.dataset
  if (!endpoint) {
    window.location.href = mailtoLink(email, subject, fields)
    return show(card, 'mail')
  }

  form.setAttribute('aria-busy', 'true')
  const result = await post(endpoint, fields)
  form.removeAttribute('aria-busy')
  return result === 'sent' ? showSent(card, form) : show(card, result)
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

const form = document.querySelector('.contact-form')
const card = form?.closest('[data-contact-card]')
if (form && card) {
  // Read before taking over the form: if the limits are missing, the form keeps its
  // plain mailto: action instead of a submit button that does nothing.
  const maxLengths = JSON.parse(form.dataset.maxLengths)
  // The messages under the fields take the place of the browser's own pop-up bubbles.
  form.noValidate = true
  // A field marked as wrong is checked again as it is typed in, and cleared once it is right.
  form.addEventListener('input', ({ target }) => {
    const name = target.name
    if (CHECKS[name] && target.getAttribute('aria-invalid') === 'true' && CHECKS[name](readFields(form))) markField(form, name, false)
  })
  form.addEventListener('submit', (event) => {
    event.preventDefault()
    // Whatever goes wrong, the visitor is told it was not sent and how to reach us.
    submit(form, card, maxLengths).catch(() => show(card, 'failed'))
  })
  prefill(form)
}
