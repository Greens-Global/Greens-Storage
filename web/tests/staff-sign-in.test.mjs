// The staff page's Microsoft sign-in in the browser (src/scripts/staffSignIn.js). The
// backend's own check of the token is tested in backend/test_staff_auth.py. Tenant, app,
// codes and tokens here are made up; no request leaves this test.
import assert from 'node:assert/strict'
import { webcrypto } from 'node:crypto'
import { test } from 'node:test'
import {
  DENIED,
  FAILED,
  authorizeUrl,
  base64url,
  challengeFor,
  claimsOf,
  isGuid,
  logoutUrl,
  readReturn,
  signInWith,
  tokenRequest,
  usable,
} from '../src/scripts/staffSignIn.js'

const TENANT = '11111111-2222-3333-4444-555555555555'
const CLIENT = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee'
const REDIRECT = 'https://dev.greens-storage.pages.dev/staff/'
const SETTINGS = { tenant: TENANT, client: CLIENT, redirect: REDIRECT }
const NOW = 1_800_000_000_000

const part = (value) => base64url(new TextEncoder().encode(JSON.stringify(value)))
// A token shaped like Microsoft's. Its signature is not real: the page never checks one.
const tokenWith = (changes = {}) =>
  [part({ alg: 'RS256', kid: 'k' }), part({ aud: CLIENT, tid: TENANT, exp: NOW / 1000 + 3600, name: 'Ops One', nonce: 'n', ...changes }), 'signature'].join('.')

// A browser to sign in with: a tab's storage, an address bar and Microsoft's token answer.
function browser({ answer = (body) => ({ id_token: tokenWith({ nonce: body.nonce }) }), status = 200 } = {}) {
  const kept = new Map()
  const calls = []
  const place = {
    hash: '',
    pathname: '/staff/',
    search: '',
    went: [],
    assign(url) {
      this.went.push(url)
    },
  }
  const fake = {
    storage: { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, String(value)), removeItem: (key) => kept.delete(key) },
    place,
    past: {
      replaceState: (_state, _title, url) => {
        place.hash = ''
        place.replaced = url
      },
    },
    crypto: webcrypto,
    now: () => NOW,
    send: async (url, init) => {
      calls.push({ url, body: Object.fromEntries(init.body) })
      const pending = JSON.parse(kept.get('test:pending-copy') ?? '{}')
      return { ok: status === 200, json: async () => answer(pending) }
    },
  }
  return { fake, kept, calls, place }
}

// Leaves for Microsoft, then comes back as Microsoft would, with `back` after "#".
async function roundTrip(view, back = {}) {
  const signIn = signInWith(SETTINGS, view.fake)
  await signIn.begin()
  const pending = JSON.parse(view.kept.get('gs-staff:pending'))
  view.kept.set('test:pending-copy', JSON.stringify(pending))
  const sent = new URL(view.place.went.at(-1)).searchParams
  view.place.hash = '#' + new URLSearchParams({ code: 'one-time-code', state: sent.get('state'), ...back })
  return { signIn, pending, sent }
}

test('a tenant or app id must be a GUID', () => {
  assert.ok(isGuid(TENANT))
  for (const bad of ['', 'common', CLIENT.toUpperCase(), `${TENANT}/x`, `x${TENANT}`]) assert.ok(!isGuid(bad), bad)
})

test('the PKCE challenge is the SHA-256 of the verifier, as RFC 7636 shows it', async () => {
  assert.equal(await challengeFor('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk', webcrypto), 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM')
})

test('the sign-in address asks our tenant for a code, with PKCE, after "#", and always asks which account', () => {
  const url = new URL(authorizeUrl(SETTINGS, { state: 's', nonce: 'n', challenge: 'c' }))
  assert.equal(url.origin + url.pathname, `https://login.microsoftonline.com/${TENANT}/oauth2/v2.0/authorize`)
  assert.deepEqual(Object.fromEntries(url.searchParams), {
    client_id: CLIENT,
    response_type: 'code',
    redirect_uri: REDIRECT,
    response_mode: 'fragment',
    scope: 'openid profile email',
    state: 's',
    nonce: 'n',
    code_challenge: 'c',
    code_challenge_method: 'S256',
    prompt: 'select_account',
  })
})

test('the code is traded at our tenant with the verifier', () => {
  const { url, body } = tokenRequest(SETTINGS, 'code', 'verifier')
  assert.equal(url, `https://login.microsoftonline.com/${TENANT}/oauth2/v2.0/token`)
  assert.deepEqual(Object.fromEntries(body), { client_id: CLIENT, grant_type: 'authorization_code', code: 'code', redirect_uri: REDIRECT, code_verifier: 'verifier', scope: 'openid profile email' })
})

test('signing out goes through Microsoft and back to the staff page', () => {
  const url = new URL(logoutUrl(SETTINGS))
  assert.equal(url.origin + url.pathname, `https://login.microsoftonline.com/${TENANT}/oauth2/v2.0/logout`)
  assert.equal(url.searchParams.get('post_logout_redirect_uri'), REDIRECT)
})

test("Microsoft's answer is read from after the #", () => {
  assert.equal(readReturn(''), null)
  assert.equal(readReturn('#section'), null)
  assert.deepEqual(readReturn('#code=abc&state=s1'), { code: 'abc', state: 's1', error: '' })
  assert.deepEqual(readReturn('#error=access_denied&state=s1'), { code: '', state: 's1', error: 'access_denied' })
})

test('a token is read for a first look and used only when it is for this app, tenant and sign-in', () => {
  assert.equal(claimsOf(tokenWith({ name: 'Zoë Ops' })).name, 'Zoë Ops')
  assert.equal(claimsOf('junk'), null)
  assert.equal(claimsOf(''), null)
  assert.ok(usable(tokenWith(), SETTINGS, 'n', NOW))
  assert.ok(usable(tokenWith(), SETTINGS, undefined, NOW))
  assert.ok(!usable(tokenWith(), SETTINGS, 'other', NOW), 'a token from another sign-in')
  assert.ok(!usable(tokenWith({ aud: TENANT }), SETTINGS, 'n', NOW), 'a token for another app')
  assert.ok(!usable(tokenWith({ tid: CLIENT }), SETTINGS, 'n', NOW), 'a token from another tenant')
  assert.ok(!usable(tokenWith({ exp: NOW / 1000 + 30 }), SETTINGS, 'n', NOW), 'a token about to run out')
  assert.ok(!usable(tokenWith({ exp: 'soon' }), SETTINGS, 'n', NOW))
})

test('a full sign-in: random state, nonce and verifier; the code traded once; the address cleaned; the token kept in this tab', async () => {
  const view = browser()
  const { signIn, pending, sent } = await roundTrip(view)
  for (const value of [pending.state, pending.nonce, pending.verifier]) assert.match(value, /^[A-Za-z0-9_-]{43}$/)
  assert.equal(new Set([pending.state, pending.nonce, pending.verifier]).size, 3)
  assert.equal(sent.get('code_challenge'), await challengeFor(pending.verifier, webcrypto))
  assert.ok(!view.place.went[0].includes(pending.verifier), 'the verifier never leaves the tab before the trade')
  assert.ok(signIn.returning())

  const token = await signIn.resume()

  assert.equal(claimsOf(token).nonce, pending.nonce)
  assert.equal(view.place.hash, '', 'the code is gone from the address')
  assert.equal(view.place.replaced, '/staff/')
  assert.deepEqual(view.calls.map((call) => call.body.code_verifier), [pending.verifier])
  assert.equal(view.kept.get('gs-staff:pending'), undefined, 'the one-time values are gone')
  assert.equal(signIn.token(), token)
  assert.equal(await signIn.resume(), token, 'a reload keeps the sign-in')
  assert.equal(view.calls.length, 1, 'and does not trade again')
})

test('an answer for another sign-in (wrong state) is refused without trading the code', async () => {
  const view = browser()
  const { signIn } = await roundTrip(view, { state: 'someone-elses' })
  await assert.rejects(signIn.resume(), { message: FAILED })
  assert.equal(view.calls.length, 0)
  assert.equal(signIn.token(), '')
})

test('an answer with no sign-in started in this tab is refused', async () => {
  const view = browser()
  view.place.hash = '#code=planted&state=s'
  await assert.rejects(signInWith(SETTINGS, view.fake).resume(), { message: FAILED })
  assert.equal(view.calls.length, 0)
  assert.equal(view.place.hash, '', 'the planted code is cleared all the same')
})

test('a sign-in left too long is started again', async () => {
  const view = browser()
  const { signIn } = await roundTrip(view)
  view.fake.now = () => NOW + 11 * 60 * 1000
  await assert.rejects(signInWith(SETTINGS, view.fake).resume(), { message: FAILED })
  assert.equal(signIn.token(), '')
})

test('a token from another sign-in, app or tenant is not kept', async () => {
  const answers = [() => ({ id_token: tokenWith({ nonce: 'replayed' }) }), (p) => ({ id_token: tokenWith({ nonce: p.nonce, aud: TENANT }) }), () => ({}), () => ({ id_token: 7 })]
  for (const answer of answers) {
    const view = browser({ answer })
    const { signIn } = await roundTrip(view)
    await assert.rejects(signIn.resume(), { message: FAILED })
    assert.equal(signIn.token(), '')
  }
})

test('Microsoft refusing the account says so; any other failure asks to try again', async () => {
  const denied = browser()
  await assert.rejects((await roundTrip(denied, { error: 'access_denied', code: '' })).signIn.resume(), { message: DENIED })
  const failing = browser({ status: 400 })
  await assert.rejects((await roundTrip(failing)).signIn.resume(), { message: FAILED })
  const offline = browser()
  offline.fake.send = async () => {
    throw new TypeError('network')
  }
  await assert.rejects((await roundTrip(offline)).signIn.resume(), { message: FAILED })
})

test('a kept token that ran out is dropped, and signing out forgets it and leaves through Microsoft', async () => {
  const view = browser()
  const { signIn } = await roundTrip(view)
  await signIn.resume()
  view.fake.now = () => NOW + 2 * 3600 * 1000
  assert.equal(signInWith(SETTINGS, view.fake).token(), '')
  assert.equal(view.kept.get('gs-staff:id-token'), undefined)

  const again = browser()
  const next = (await roundTrip(again)).signIn
  await next.resume()
  next.end()
  assert.equal(next.token(), '')
  assert.equal(again.place.went.at(-1), logoutUrl(SETTINGS))
})
