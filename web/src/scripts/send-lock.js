// The padlock on a form's send button (src/components/SendLock.jsx). When a message has
// gone, the lock snaps shut and the button says "Sent"; a moment later the caller swaps
// the form for its confirmation. Under reduced motion nothing waits.
import { GS } from './app.js'

// How long the closed lock and "Sent" stay on the button.
const SENT_SHOWN_MS = 650

// Changes the words on the form's send button and returns what they were.
export function sendLabel(form, text) {
  const label = form.querySelector('[data-send-label]')
  if (!label) return ''
  const before = label.textContent
  label.textContent = text
  return before
}

// Shuts the lock on the form's send button (data-send, with its text in data-send-label)
// and resolves when the confirmation should take over.
export async function lockShut(form) {
  const send = form.querySelector('[data-send]')
  if (!send) return
  send.classList.add('is-sent')
  send.disabled = true
  sendLabel(form, 'Sent')
  if (!GS.reduced) await new Promise((done) => setTimeout(done, SENT_SHOWN_MS))
}
