// Greens Storage's Google Analytics and Google Ads: the same accounts as the old site, both
// confirmed as ours (Sagar and Pranshu, 12/24/2026). These numbers are not secret: every site
// that uses Google prints them in its pages. Cubby holds the same ones (storefront ->
// Settings) and does its own counting on the checkout. src/scripts/google.js does the rest.
import { CUBBY_CHECKOUT_PATH } from './cubby.js'
import { SEARCH_PARAM } from './nearby.js'

export const ANALYTICS_ID = 'G-2SVMV22G2M'
export const ADS_ID = 'AW-10778717838'
// The Google Ads conversion "lead": somebody gave us their contact details. The one for a paid
// rental ("purchase") is Cubby's to send, from its checkout; sent from here too, it would count
// a rental twice.
export const LEAD_CONVERSION = `${ADS_ID}/6aWwCK-IkcgdEI7d2JMo`

const LIVE_HOST = 'www.greensstorage.com'

// The details Google and our ads put in an address, as Cubby's checkout reads them.
const AD_DETAILS = ['gclid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'utm_id', 'utm_source_platform']
const MAX_DETAIL_LENGTH = 500

// Where a visitor's own opt-out is kept (the button in the Privacy Policy, src/scripts/privacy-choice.js).
export const OPT_OUT_KEY = 'gs-opt-out'

// Only the live site is counted, so our own testing on the dev site is not. A browser that
// sends a Global Privacy Control signal or has opted out is left out, as the Privacy Policy says.
export const mayTrack = ({ host, optedOut = false }) => host === LIVE_HOST && !optedOut

// An address without what the visitor typed in the search box (/locations/?near=...), which can be
// a street address or their own ZIP code. '' (no page before this one) stays ''.
export function withoutSearch(href) {
  if (!href) return ''
  const url = new URL(href)
  url.searchParams.delete(SEARCH_PARAM)
  return url.href
}

// For a page where another script starts Google (Cubby's, on the checkout): run before it, this
// has Google store nothing in a browser that sends a Global Privacy Control signal or has opted out.
export const privacyOptOut = `var optedOut = navigator.globalPrivacyControl === true
try { optedOut = optedOut || localStorage.getItem('${OPT_OUT_KEY}') !== null } catch (e) {}
if (optedOut) {
  window.dataLayer = window.dataLayer || []
  window.gtag = function () { window.dataLayer.push(arguments) }
  window['ga-disable-${ANALYTICS_ID}'] = true
  window.gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied' })
}`

// The ad details in an address: '?gclid=abc&size=10x10' gives { gclid: 'abc' }.
export function adDetails(search) {
  const params = new URLSearchParams(search)
  const found = AD_DETAILS.map((name) => [name, params.get(name) ?? '']).filter(([, value]) => value && value.length <= MAX_DETAIL_LENGTH)
  return Object.fromEntries(found)
}

// A checkout link with the ad details on it, for Cubby to save with the rental. Any other link
// comes back as it was.
export function withAdDetails(href, details) {
  const url = new URL(href)
  if (url.pathname !== CUBBY_CHECKOUT_PATH) return href
  AD_DETAILS.filter((name) => details[name]).forEach((name) => url.searchParams.set(name, details[name]))
  return url.href
}
