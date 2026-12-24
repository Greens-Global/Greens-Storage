// Sends a form's message to our own mail service (functions/api/contact.js), for the
// contact form and the location pages' request form. Cloudflare Turnstile first checks that
// a person is sending it: most people see nothing, a few are asked to tick a box, which
// appears above the send button (data-human-check). Its script is loaded only once
// someone starts to fill in the form, so other visitors' browsers never contact it.
import { CHECK_ACTION } from '../lib/contactMessage.js'
import { sendLabel } from './send-lock.js'

const CHECK_SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
// Long enough for someone to notice the box and tick it.
const CHECK_TIMEOUT_MS = 2 * 60 * 1000
const LOAD_TIMEOUT_MS = 15 * 1000
// Longer than the service's own three calls can take together.
const SEND_TIMEOUT_MS = 45 * 1000
const HTTP_TOO_MANY_REQUESTS = 429
const SENDING = 'Sending…'

let loading = null

function loadCheck() {
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement('script')
    // A dropped or stalled connection may be back by the next press: try again then.
    const fail = () => {
      clearTimeout(timer)
      loading = null
      script.remove()
      reject(new Error('the spam check could not be loaded'))
    }
    const timer = setTimeout(fail, LOAD_TIMEOUT_MS)
    script.src = CHECK_SCRIPT
    script.onload = () => {
      if (!window.turnstile) return fail()
      clearTimeout(timer)
      resolve(window.turnstile)
    }
    script.onerror = fail
    document.head.append(script)
  })
  return loading
}

// Gets the check ready while the form is being filled in, so sending does not wait for it.
export function prepareCheck(form) {
  if (!form.dataset.checkKey) return
  form.addEventListener('focusin', () => loadCheck().catch(() => {}), { once: true })
}

// Read out by a screen reader. Outside the form, which is marked busy while it sends.
function say(form, words) {
  const note = form.parentElement.querySelector('[data-check-note]')
  if (note) note.textContent = words
}

// Resolves to the check's one-time token; rejects when it is not passed.
async function humanToken(form) {
  const turnstile = await loadCheck()
  const box = form.querySelector('[data-human-check]')
  let widget
  let timer
  try {
    return await new Promise((resolve, reject) => {
      const stop = () => reject(new Error('the spam check was not passed'))
      timer = setTimeout(stop, CHECK_TIMEOUT_MS)
      widget = turnstile.render(box, {
        sitekey: form.dataset.checkKey,
        action: CHECK_ACTION,
        appearance: 'interaction-only',
        callback: resolve,
        'error-callback': stop,
        'unsupported-callback': stop,
        'before-interactive-callback': () => {
          sendLabel(form, 'Tick the box above')
          say(form, 'One more step: tick the box above the send button to show that you are a person.')
        },
        'after-interactive-callback': () => {
          sendLabel(form, SENDING)
          say(form, '')
        },
      })
    })
  } finally {
    clearTimeout(timer)
    say(form, '')
    if (widget) turnstile.remove(widget)
  }
}

// Returns which message to show: 'sent', 'busy' or 'failed'. Whatever goes wrong, the
// visitor is told it was not sent and how else to reach us.
//   message  { form, name, email, phone, location, message }
export async function sendMessage(form, message) {
  const label = sendLabel(form, SENDING)
  const result = await deliver(form, message)
  if (result !== 'sent') sendLabel(form, label)
  return result
}

async function deliver(form, message) {
  try {
    const token = await humanToken(form)
    const response = await fetch(form.dataset.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ ...message, token }),
      signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
    })
    if (response.status === HTTP_TOO_MANY_REQUESTS) return 'busy'
    return response.ok ? 'sent' : 'failed'
  } catch {
    return 'failed'
  }
}
