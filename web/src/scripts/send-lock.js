// The padlock on a form's send button (src/components/SendLock.jsx). When a message has
// gone, the lock snaps shut and the button says "Sent"; a moment later the caller swaps
// the form for its confirmation. Under reduced motion nothing waits.
import { GS } from './app.js'

// How long the closed lock and "Sent" stay on the button.
const SENT_SHOWN_MS = 650

// Shuts the lock on the form's send button (data-send, with its text in data-send-label)
// and resolves when the confirmation should take over.
export async function lockShut(form) {
  const send = form.querySelector('[data-send]')
  if (!send) return
  send.classList.add('is-sent')
  send.disabled = true
  const label = send.querySelector('[data-send-label]')
  if (label) label.textContent = 'Sent'
  if (!GS.reduced) await new Promise((done) => setTimeout(done, SENT_SHOWN_MS))
}
