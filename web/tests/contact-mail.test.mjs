// The service that emails the forms' messages (functions/api/contact.js). Cloudflare and
// Microsoft are stood in for: nothing here calls either.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { onRequestPost } from '../functions/api/contact.js'
import { locations } from '../src/data/locations.js'
import { delivery } from '../src/lib/contactMessage.js'

const SITE = 'https://www.greensstorage.com'
const ENV = { TURNSTILE_SECRET_KEY: 'turnstile-secret', FORMS_TENANT_ID: 'tenant', FORMS_CLIENT_ID: 'client', FORMS_CLIENT_SECRET: 'client-secret', FORMS_SENDER: 'forms@example.com' }
const MESSAGE = { form: 'contact', name: 'Ann Lee', email: 'ann@example.com', phone: '951 555 0100', location: 'Temecula', message: 'Do you have a 10x10?\nThanks', token: 'human' }

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

// Sends one request with stand-ins for the three outside calls. Returns the answer, the
// calls made, the mail that went out, and what was logged.
async function send(t, { body = MESSAGE, env = ENV, site = SITE, origin = site, raw, check, token, mail } = {}) {
  const calls = []
  const logged = []
  t.mock.method(console, 'error', (...parts) => logged.push(parts.join(' ')))
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    calls.push({ url: String(url), init })
    if (String(url).includes('/siteverify')) return (check ?? (() => json({ success: true, hostname: new URL(site).hostname, action: 'contact' })))()
    if (String(url).includes('/oauth2/')) return (token ?? (() => json({ access_token: 'graph-token' })))()
    return (mail ?? (() => new Response(null, { status: 202 })))()
  })
  const headers = { 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.9', ...(origin ? { Origin: origin } : {}) }
  const request = new Request(`${site}/api/contact`, { method: 'POST', headers, body: raw ?? JSON.stringify(body) })
  const response = await onRequestPost({ request, env })
  const sent = calls.find((call) => call.url.endsWith('/sendMail'))
  return { status: response.status, answer: await response.json(), calls, logged, mail: sent && JSON.parse(sent.init.body), sent }
}

test('a message goes to that store, and a reply goes to the visitor', async (t) => {
  const { status, answer, mail, sent, calls } = await send(t)
  assert.equal(status, 200)
  assert.deepEqual(answer, { ok: true })
  assert.equal(sent.url, 'https://graph.microsoft.com/v1.0/users/forms%40example.com/sendMail')
  assert.equal(sent.init.headers.Authorization, 'Bearer graph-token')
  assert.deepEqual(mail.message.toRecipients, [{ emailAddress: { address: 'gm01@greensstorage.com' } }])
  assert.deepEqual(mail.message.replyTo, [{ emailAddress: { address: 'ann@example.com', name: 'Ann Lee' } }])
  assert.equal(mail.message.subject, 'Website message · Temecula · Ann Lee')
  assert.equal(mail.saveToSentItems, true)
  assert.deepEqual(mail.message.body, { contentType: 'Text', content: 'Name: Ann Lee\nEmail: ann@example.com\nPhone: 951 555 0100\nFacility: Temecula\n\nDo you have a 10x10?\nThanks\n\n--\nSent from the website by a visitor. Reply to this email to answer them. Be careful with any link or request for money or passwords in it.' })
  const check = new URLSearchParams(calls[0].init.body)
  assert.deepEqual(Object.fromEntries(check), { secret: 'turnstile-secret', response: 'human', remoteip: '203.0.113.9' })
})

test('every store gets its own messages', async (t) => {
  for (const { city, email } of locations) {
    const { mail } = await send(t, { body: { ...MESSAGE, location: city } })
    assert.match(email, /^gm\d+@greensstorage\.com$/, city)
    assert.deepEqual(mail.message.toRecipients, [{ emailAddress: { address: email } }], city)
    t.mock.restoreAll()
  }
})

test('a location page request carries its own subject, and its note may have a link', async (t) => {
  const { mail } = await send(t, { body: { ...MESSAGE, form: 'space', message: 'My RV: https://example.com/rv' } })
  assert.equal(mail.message.subject, 'Space request · Temecula · Ann Lee')
})

test('a message sent from dev or a preview is marked as a test', async (t) => {
  const { mail } = await send(t, { site: 'https://dev.greens-storage.pages.dev' })
  assert.equal(mail.message.subject, '[Website test] Website message · Temecula · Ann Lee')
})

test('a name cannot add a line to the email', async (t) => {
  const { mail } = await send(t, { body: { ...MESSAGE, name: 'Ann\r\nEmail: other@example.com' } })
  assert.match(mail.message.body.content, /^Name: Ann Email: other@example\.com\nEmail: ann@example\.com\n/)
})

test('characters that hide or turn text around are taken out of the name', async (t) => {
  const { mail } = await send(t, { body: { ...MESSAGE, name: '\u202EAnn\u0007 Lee' } })
  assert.equal(mail.message.subject, 'Website message · Temecula · Ann Lee')
  assert.equal(mail.message.replyTo[0].emailAddress.name, 'Ann Lee')
})

test('a message that is not right is refused before anything is called', async (t) => {
  const wrong = [
    { name: '' }, { name: 'a'.repeat(101) }, { name: 5 }, { email: 'ann' }, { email: `${'a'.repeat(250)}@example.com` }, { phone: '1'.repeat(41) },
    { location: 'Paris' }, { location: '' }, { message: '  ' }, { message: 'a'.repeat(5001) }, { form: 'other' }, { message: 'See https://evil.example' }, { name: 'www.evil.example' }, { form: 'constructor' }, { token: '' }, { token: 'a'.repeat(2049) },
    { phone: 'https://evil.example' }, { form: 'space', message: 'a'.repeat(1501) },
  ]
  for (const change of wrong) {
    const { status, answer, calls } = await send(t, { body: { ...MESSAGE, ...change } })
    assert.deepEqual([status, answer.ok, calls.length], [400, false, 0], JSON.stringify(change).slice(0, 60))
    t.mock.restoreAll()
  }
})

test('a body that is not a JSON object, or is far too big, is refused', async (t) => {
  for (const [raw, status] of [['{', 400], ['null', 400], ['[]', 400], ['"text"', 400], [JSON.stringify({ ...MESSAGE, extra: 'a'.repeat(40000) }), 413]]) {
    const result = await send(t, { raw })
    assert.deepEqual([result.status, result.calls.length], [status, 0], raw.slice(0, 20))
    t.mock.restoreAll()
  }
})

test('only our own pages may send', async (t) => {
  for (const origin of ['https://evil.example', 'null', '']) {
    const { status, calls } = await send(t, { origin })
    assert.deepEqual([status, calls.length], [403, 0], origin)
    t.mock.restoreAll()
  }
})

test('nothing is sent unless the spam check passes, for this site and this form', async (t) => {
  const answers = [
    { success: false, 'error-codes': ['timeout-or-duplicate'] },
    { success: true, hostname: 'evil.example', action: 'contact' },
    { success: true, hostname: 'www.greensstorage.com', action: 'other' },
    {},
  ]
  for (const answer of answers) {
    const { status, calls } = await send(t, { check: () => json(answer) })
    assert.deepEqual([status, calls.length], [403, 1], JSON.stringify(answer))
    t.mock.restoreAll()
  }
})

test('with any key missing nothing is sent, and the log names the key', async (t) => {
  for (const name of Object.keys(ENV)) {
    const { status, calls, logged } = await send(t, { env: { ...ENV, [name]: ' ' } })
    assert.deepEqual([status, calls.length], [503, 0], name)
    assert.ok(logged.join().includes(name))
    t.mock.restoreAll()
  }
})

test('when Cloudflare or Microsoft fails, the visitor is told it was not sent', async (t) => {
  const down = () => { throw new TypeError('network') }
  const cases = [{ check: down }, { check: () => new Response('x', { status: 500 }) }, { token: () => json({ error: 'invalid_client' }, 401) }, { token: () => json({}) }, { token: down }, { mail: () => json({ error: {} }, 403) }, { mail: down }]
  for (const [i, failing] of cases.entries()) {
    const { status, answer, logged } = await send(t, failing)
    assert.deepEqual([status, answer.ok], [502, false], `case ${i}`)
    assert.ok(logged.length > 0, `case ${i} is logged`)
    assert.doesNotMatch(logged.join(), /ann@|Ann Lee|951 555|client-secret|turnstile-secret|graph-token/, 'no personal data or key in the log')
    t.mock.restoreAll()
  }
})

test('Microsoft asking to slow down is passed on as busy', async (t) => {
  const { status } = await send(t, { mail: () => new Response('', { status: 429 }) })
  assert.equal(status, 429)
})

test('the forms send by themselves only when the spam check has a key', () => {
  for (const none of [undefined, '', '  ']) assert.deepEqual(delivery(none), { endpoint: '', checkKey: '' })
  assert.deepEqual(delivery(' 0xKEY '), { endpoint: '/api/contact', checkKey: '0xKEY' })
})
