// Staff sign-in with Microsoft (Entra), the same way Greens Nexus signs people in: our
// tenant, the person's work account, and an ID token the backend checks on every request
// (backend/staff_auth.py). Nexus uses Microsoft's MSAL library for this; this page does
// not, because MSAL alone (about 305 KB) is bigger than any one file may be on this site
// (tests/budget.test.mjs). This file does the same standard steps MSAL does for a single
// page, the authorization code flow with PKCE:
//
//   1. begin(): remember a random state, nonce and code verifier in this tab, then go to
//      Microsoft's sign-in page;
//   2. Microsoft sends the person back to /staff/ with a one-time code after "#";
//   3. resume(): check the state, trade the code (with the verifier) for an ID token,
//      check the token is for this app, this tenant and this sign-in, and keep it in
//      this tab only (sessionStorage), never in a cookie or across tabs;
//   4. every request to the backend carries it as `Authorization: Bearer`.
//
// Nothing here decides who may come in: the backend checks Microsoft's signature and the
// staff list. Only the ID token is kept; Microsoft's other tokens are dropped at once.

const LOGIN = 'https://login.microsoftonline.com'
const SCOPES = 'openid profile email'
const PENDING = 'gs-staff:pending'
const SIGNED_IN = 'gs-staff:id-token'
// A sign-in that takes longer than this between leaving for Microsoft and coming back is
// started again.
const PENDING_MS = 10 * 60 * 1000
// A token this close to running out is treated as run out.
const EARLY_MS = 60 * 1000
const GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

export const FAILED = 'Microsoft did not finish the sign-in. Please try again.'
export const DENIED = 'Microsoft did not sign this account in. If you should have access, ask to be added to the staff list.'

export const isGuid = (value) => GUID.test(value)

export function base64url(bytes) {
  let text = ''
  for (const byte of bytes) text += String.fromCharCode(byte)
  return btoa(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

const randomText = (crypto) => base64url(crypto.getRandomValues(new Uint8Array(32)))

export async function challengeFor(verifier, crypto = globalThis.crypto) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
  return base64url(new Uint8Array(digest))
}

export function authorizeUrl({ tenant, client, redirect }, { state, nonce, challenge }) {
  const url = new URL(`${LOGIN}/${tenant}/oauth2/v2.0/authorize`)
  url.search = new URLSearchParams({
    client_id: client,
    response_type: 'code',
    redirect_uri: redirect,
    // After "#", so the one-time code never reaches a server's logs.
    response_mode: 'fragment',
    scope: SCOPES,
    state,
    nonce,
    code_challenge: challenge,
    code_challenge_method: 'S256',
    // Always ask which account, as Nexus does, so a shared PC never signs in the last person.
    prompt: 'select_account',
  })
  return url.href
}

export function tokenRequest({ tenant, client, redirect }, code, verifier) {
  return {
    url: `${LOGIN}/${tenant}/oauth2/v2.0/token`,
    body: new URLSearchParams({ client_id: client, grant_type: 'authorization_code', code, redirect_uri: redirect, code_verifier: verifier, scope: SCOPES }),
  }
}

export function logoutUrl({ tenant, redirect }) {
  const url = new URL(`${LOGIN}/${tenant}/oauth2/v2.0/logout`)
  url.search = new URLSearchParams({ post_logout_redirect_uri: redirect })
  return url.href
}

// What Microsoft put after "#" on the way back: a code, an error, or nothing at all.
export function readReturn(hash) {
  const found = new URLSearchParams(hash.replace(/^#/, ''))
  if (!found.has('code') && !found.has('error')) return null
  return { code: found.get('code') ?? '', state: found.get('state') ?? '', error: found.get('error') ?? '' }
}

// The claims inside a token, read without checking it (the backend checks it).
export function claimsOf(token) {
  try {
    const middle = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(middle), (letter) => letter.charCodeAt(0))))
  } catch {
    return null
  }
}

// A first look, so the page never sends a token that cannot work: made for this app by
// this tenant (and for this sign-in, when the nonce is given), and not about to run out.
export function usable(token, { tenant, client }, nonce, now = Date.now()) {
  const claims = claimsOf(token)
  if (!claims || claims.aud !== client || claims.tid !== tenant) return false
  if (nonce !== undefined && claims.nonce !== nonce) return false
  return typeof claims.exp === 'number' && claims.exp * 1000 > now + EARLY_MS
}

function readJson(storage, key) {
  try {
    return JSON.parse(storage.getItem(key) ?? 'null')
  } catch {
    return null
  }
}

// One sign-in for one page. `settings`: { tenant, client, redirect }. The rest are the
// browser's own, passed in so the tests can stand in for them.
export function signInWith(settings, browser = {}) {
  const {
    storage = globalThis.sessionStorage,
    place = globalThis.location,
    past = globalThis.history,
    crypto = globalThis.crypto,
    send = (...args) => globalThis.fetch(...args),
    now = () => Date.now(),
  } = browser

  const token = () => {
    const kept = storage.getItem(SIGNED_IN) ?? ''
    if (kept && usable(kept, settings, undefined, now())) return kept
    storage.removeItem(SIGNED_IN)
    return ''
  }
  const forget = () => storage.removeItem(SIGNED_IN)

  async function redeem(back, pending) {
    if (back.error) throw new Error(back.error === 'access_denied' ? DENIED : FAILED)
    if (!pending || typeof pending.verifier !== 'string' || pending.state !== back.state || !back.code) throw new Error(FAILED)
    if (!(now() - pending.at < PENDING_MS)) throw new Error(FAILED)
    const { url, body } = tokenRequest(settings, back.code, pending.verifier)
    const answer = await send(url, { method: 'POST', body }).catch(() => null)
    if (!answer?.ok) throw new Error(FAILED)
    const idToken = (await answer.json().catch(() => ({})))?.id_token
    if (typeof idToken !== 'string' || !usable(idToken, settings, pending.nonce, now())) throw new Error(FAILED)
    return idToken
  }

  return {
    token,
    forget,
    // True while the address still holds Microsoft's answer, before resume() reads it.
    returning: () => readReturn(place.hash) !== null,

    async begin() {
      const verifier = randomText(crypto)
      const pending = { state: randomText(crypto), nonce: randomText(crypto), verifier, at: now() }
      storage.setItem(PENDING, JSON.stringify(pending))
      place.assign(authorizeUrl(settings, { ...pending, challenge: await challengeFor(verifier, crypto) }))
    },

    // The signed-in token: from Microsoft's answer in the address when there is one,
    // else the one this tab already holds, else ''. Throws with a sentence to show.
    async resume() {
      const back = readReturn(place.hash)
      if (!back) return token()
      // The code is used once and goes from the address at once, before anything else.
      past.replaceState(null, '', place.pathname + place.search)
      const pending = readJson(storage, PENDING)
      storage.removeItem(PENDING)
      forget()
      const idToken = await redeem(back, pending)
      storage.setItem(SIGNED_IN, idToken)
      return idToken
    },

    // Signs out here and of Microsoft in this browser, as Nexus does: on a shared PC the
    // next person must not find the last one signed in.
    end() {
      forget()
      storage.removeItem(PENDING)
      place.assign(logoutUrl(settings))
    },
  }
}
