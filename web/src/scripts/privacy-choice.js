// The opt-out button in the Privacy Policy ("Your Privacy Choices"): stops Google Analytics and
// Google Ads in this browser, removes their cookies, and says which choice is in force. Google
// does not run on this page (google.js), so nothing here can bring the cookies back.
import { OPT_OUT_KEY } from '../lib/google.js'
import { hasOptedOut, hasSignal } from './opt-out.js'

const HONORED = 'Opt-Out Request Honored.'
const box = document.querySelector('[data-privacy-choice]')
const status = box.querySelector('[data-privacy-status]')
const button = box.querySelector('[data-privacy-button]')
const OPT_OUT_LABEL = button.textContent

function show() {
  const out = hasOptedOut()
  button.hidden = hasSignal()
  button.textContent = out ? 'Undo my opt-out' : OPT_OUT_LABEL
  if (hasSignal()) status.textContent = `${HONORED} Your browser sends a Global Privacy Control signal, so analytics and advertising cookies are off.`
  else if (out) status.textContent = `${HONORED} Analytics and advertising cookies are off in this browser.`
  else status.textContent = 'Analytics and advertising cookies are allowed in this browser.'
}

// Google sets its cookies for the whole domain, so each is ended there and on this address alone.
function removeCookies() {
  const names = document.cookie.split('; ').map((cookie) => cookie.split('=')[0])
  const domains = ['', `; domain=${window.location.hostname.split('.').slice(-2).join('.')}`]
  for (const name of names.filter((n) => /^_(ga|gcl)/.test(n))) {
    domains.forEach((domain) => (document.cookie = `${name}=; path=/; max-age=0${domain}`))
  }
  Object.keys(localStorage).filter((key) => key.startsWith('_gcl')).forEach((key) => localStorage.removeItem(key))
  sessionStorage.removeItem('gs-ad')
}

function optOut() {
  localStorage.setItem(OPT_OUT_KEY, new Date().toISOString())
  removeCookies()
}

button.addEventListener('click', () => {
  try {
    if (hasOptedOut()) localStorage.removeItem(OPT_OUT_KEY)
    else optOut()
    show()
  } catch {
    status.textContent = 'Your browser does not let us keep this choice. Please turn on Global Privacy Control, or block cookies in its settings.'
  }
})

show()
box.hidden = false
