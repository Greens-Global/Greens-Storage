// Google Analytics and Google Ads, on the live site only (src/lib/google.js says when):
//   - counts the visit. On the checkout Cubby's own script does that, so this leaves it alone
//   - remembers which ad a visitor came from while they look around, and adds it to the link
//     to the checkout, where Cubby saves it with the rental
//   - counts a lead when one of our two forms has really been sent (sendLead)
// Nothing a visitor types is ever passed on, in a form or in the search box.
import { CUBBY_SCRIPT } from '../lib/cubby.js'
import { ADS_ID, ANALYTICS_ID, LEAD_CONVERSION, adDetails, mayTrack, withAdDetails, withoutSearch } from '../lib/google.js'
import { hasOptedOut, hasSignal } from './opt-out.js'

const STORE_KEY = 'gs-ad'
const tracked = mayTrack({ host: window.location.hostname, optedOut: hasSignal() || hasOptedOut() })
const cubbyCounts = document.querySelector(`script[src="${CUBBY_SCRIPT}"]`) !== null
// Google holds a visit for a few seconds before it sends it, so where a visitor can opt out it never runs.
const hasOptOutButton = document.querySelector('[data-privacy-choice]') !== null

function startGoogle() {
  window.dataLayer = window.dataLayer || []
  // Google's script reads each call's own `arguments` object; a plain array is ignored.
  window.gtag = function gtag() {
    window.dataLayer.push(arguments)
  }
  window.gtag('js', new Date())
  // Google reads the page's address, and the one before it, by itself; a search is in them.
  window.gtag('set', { page_location: withoutSearch(window.location.href), page_referrer: withoutSearch(document.referrer) })
  window.gtag('config', ANALYTICS_ID)
  window.gtag('config', ADS_ID)
  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${ANALYTICS_ID}`
  document.head.append(script)
}

// The ad a visitor came from, kept for this visit. A newer ad click replaces an older one.
// Storage can be blocked: the ad is then known only on the page it led to.
function adForThisVisit() {
  const here = adDetails(window.location.search)
  try {
    if (Object.keys(here).length === 0) return JSON.parse(sessionStorage.getItem(STORE_KEY)) ?? {}
    sessionStorage.setItem(STORE_KEY, JSON.stringify(here))
  } catch {
    // Nothing to do: the visit is counted all the same.
  }
  return here
}

// The price list is drawn after the page, so its links are looked at when one is used:
// "pointerdown" comes before a new tab or a copied link, "click" covers the keyboard.
function carryAdToCheckout(ad) {
  if (Object.keys(ad).length === 0) return
  const addTo = (event) => {
    const link = event.target.closest?.('a[href]')
    if (!link) return
    const href = link.protocol.startsWith('http') ? withAdDetails(link.href, ad) : link.href
    if (href !== link.href) link.href = href
  }
  document.addEventListener('pointerdown', addTo, true)
  document.addEventListener('click', addTo, true)
}

if (tracked) {
  if (!cubbyCounts && !hasOptOutButton) startGoogle()
  carryAdToCheckout(adForThisVisit())
}

// Call once a form has been sent, never when it is only tried.
//   source    'contact_form' or 'facility_request'
//   facility  the city it is about
export function sendLead({ source, facility }) {
  if (!window.gtag) return
  // No value: a message is not a sale. Cubby's own contact form says the same.
  const worth = { currency: 'USD', value: 0 }
  window.gtag('event', 'generate_lead', { ...worth, lead_source: source, facility })
  window.gtag('event', 'conversion', { ...worth, send_to: LEAD_CONVERSION })
}
