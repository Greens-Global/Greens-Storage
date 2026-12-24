// POST /api/contact: emails a message from the contact form or a location page's request
// form to the store the visitor picked (12/24/2026). Runs on Cloudflare Pages beside the site, on dev,
// previews and production alike; Cloudflare finds it by its folder.
//
// In order: the request must come from our own page, the message must be right, Cloudflare
// Turnstile must say a person sent it, and then Microsoft 365 sends it. The mail goes from
// the forms' own mailbox to that store's inbox, with Reply-To set to the visitor.
//
// Settings, in Cloudflare Pages (Settings > Variables and Secrets), never in this public
// repository. With any of them missing nothing is sent and the visitor is told so:
//   TURNSTILE_SECRET_KEY  the spam check's secret key
//   FORMS_TENANT_ID       our Microsoft 365 tenant
//   FORMS_CLIENT_ID       the app that may send mail from that one mailbox
//   FORMS_CLIENT_SECRET   its secret
//   FORMS_SENDER          that mailbox's address
//
// The log says which step failed, never what the visitor wrote.
import { CHECK_ACTION, MAX_LENGTH, MAX_REQUEST_LENGTH, SUBJECTS, cleanName, hasLink, isEmail, lengthOf, oneLine } from '../../src/lib/contactMessage.js'
import { locations } from '../../src/data/locations.js'

const LIVE_HOST = 'www.greensstorage.com'
const TEST_MARK = '[Website test] '
// The mail comes from our own mailbox, so it says who really wrote it.
const WRITTEN_BY = 'Sent from the website by a visitor. Reply to this email to answer them. Be careful with any link or request for money or passwords in it.'
const SETTINGS = ['TURNSTILE_SECRET_KEY', 'FORMS_TENANT_ID', 'FORMS_CLIENT_ID', 'FORMS_CLIENT_SECRET', 'FORMS_SENDER']
const MAX_BODY_BYTES = 32 * 1024
const MAX_TOKEN_LENGTH = 2048
const CALL_TIMEOUT_MS = 10_000
// Longer: giving up on a mail that was in fact sent makes the visitor send it twice. All
// three calls together stay under the page's own wait (src/scripts/send-message.js).
const MAIL_TIMEOUT_MS = 20_000
const HTTP_TOO_MANY_REQUESTS = 429

const CHECK_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'
const signInUrl = (tenant) => `https://login.microsoftonline.com/${encodeURIComponent(tenant)}/oauth2/v2.0/token`
const mailUrl = (mailbox) => `https://graph.microsoft.com/v1.0/users/${encodeURIComponent(mailbox)}/sendMail`
const storeInbox = (city) => locations.find((l) => l.city === city)?.email

// A reason to stop, with the status the page gets.
class Refused extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

const answer = (status, body) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

function fromOurPage(request) {
  return request.headers.get('Origin') === new URL(request.url).origin
}

async function readBody(request) {
  if (Number(request.headers.get('Content-Length')) > MAX_BODY_BYTES) throw new Refused(413, 'too big')
  const raw = await request.arrayBuffer()
  if (raw.byteLength > MAX_BODY_BYTES) throw new Refused(413, 'too big')
  try {
    return JSON.parse(new TextDecoder().decode(raw))
  } catch {
    throw new Refused(400, 'not JSON')
  }
}

// The message, cleaned. Refuses anything the forms themselves would not send.
function readMessage(body) {
  const text = (key) => (typeof body?.[key] === 'string' ? body[key] : '')
  const message = {
    form: text('form'),
    name: cleanName(text('name')),
    email: text('email').trim(),
    phone: oneLine(text('phone')),
    location: oneLine(text('location')),
    message: text('message').replace(/\r\n?/g, '\n').trim(),
    token: text('token'),
  }
  const right =
    Object.hasOwn(SUBJECTS, message.form) &&
    message.name &&
    isEmail(message.email) &&
    storeInbox(message.location) &&
    message.message &&
    !hasLink(message.name) &&
    !hasLink(message.phone) &&
    // The contact form refuses web links. The request form's note may carry one, but is short.
    (message.form === 'contact' ? !hasLink(message.message) : lengthOf(message.message) <= MAX_REQUEST_LENGTH) &&
    Object.entries(MAX_LENGTH).every(([key, max]) => lengthOf(message[key]) <= max) &&
    message.token &&
    message.token.length <= MAX_TOKEN_LENGTH
  if (!right) throw new Refused(400, 'not a valid message')
  return message
}

function readSettings(env) {
  const settings = Object.fromEntries(SETTINGS.map((name) => [name, (env[name] ?? '').trim()]))
  const missing = SETTINGS.filter((name) => !settings[name])
  if (missing.length) throw new Refused(503, `not set up: ${missing.join(', ')}`)
  return settings
}

// One call to Cloudflare or Microsoft. Whatever goes wrong becomes a Refused naming the step.
async function call(step, url, init, timeout = CALL_TIMEOUT_MS) {
  let response
  try {
    response = await fetch(url, { ...init, method: 'POST', signal: AbortSignal.timeout(timeout) })
  } catch (error) {
    throw new Refused(502, `${step}: ${error.name}`)
  }
  if (response.ok) return response
  throw new Refused(response.status === HTTP_TOO_MANY_REQUESTS ? HTTP_TOO_MANY_REQUESTS : 502, `${step}: answered ${response.status}`)
}

async function readAnswer(step, response) {
  try {
    return (await response.json()) ?? {}
  } catch {
    throw new Refused(502, `${step}: the answer is not JSON`)
  }
}

async function checkPerson(token, secret, request) {
  const step = 'spam check'
  const ip = request.headers.get('CF-Connecting-IP')
  const body = new URLSearchParams({ secret, response: token, ...(ip ? { remoteip: ip } : {}) })
  const result = await readAnswer(step, await call(step, CHECK_URL, { body }))
  const passed = result.success === true && result.hostname === new URL(request.url).hostname && result.action === CHECK_ACTION
  if (!passed) throw new Refused(403, `${step}: not passed (${(result['error-codes'] ?? []).join(', ') || 'another site or form'})`)
}

async function signIn(settings) {
  const step = 'Microsoft sign-in'
  const body = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: settings.FORMS_CLIENT_ID,
    client_secret: settings.FORMS_CLIENT_SECRET,
    scope: 'https://graph.microsoft.com/.default',
  })
  const { access_token: token } = await readAnswer(step, await call(step, signInUrl(settings.FORMS_TENANT_ID), { body }))
  if (!token) throw new Refused(502, `${step}: no token in the answer`)
  return token
}

function emailOf(message, host) {
  const { form, name, email, phone, location } = message
  return {
    subject: `${host === LIVE_HOST ? '' : TEST_MARK}${SUBJECTS[form]} · ${location} · ${name}`,
    // Plain text: nothing a visitor writes can act as code or a hidden link.
    body: { contentType: 'Text', content: [`Name: ${name}`, `Email: ${email}`, `Phone: ${phone || 'Not given'}`, `Facility: ${location}`, '', message.message, '', '--', WRITTEN_BY].join('\n') },
    toRecipients: [{ emailAddress: { address: storeInbox(location) } }],
    replyTo: [{ emailAddress: { address: email, name } }],
  }
}

async function sendMail(message, token, { mailbox, host }) {
  await call('Microsoft mail', mailUrl(mailbox), {
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: emailOf(message, host), saveToSentItems: true }),
  }, MAIL_TIMEOUT_MS)
}

export async function onRequestPost({ request, env }) {
  try {
    if (!fromOurPage(request)) throw new Refused(403, 'not from our own page')
    const message = readMessage(await readBody(request))
    const settings = readSettings(env)
    await checkPerson(message.token, settings.TURNSTILE_SECRET_KEY, request)
    await sendMail(message, await signIn(settings), { mailbox: settings.FORMS_SENDER, host: new URL(request.url).hostname })
    return answer(200, { ok: true })
  } catch (error) {
    const known = error instanceof Refused
    console.error(`contact form: ${known ? error.message : error.name}`)
    return answer(known ? error.status : 500, { ok: false })
  }
}
