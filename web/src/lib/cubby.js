// Cubby (cubbystorage.com) holds the live inventory and prices and runs the checkout.
// Facility pages read the live prices from Cubby's storefront API and draw the list
// themselves (src/lib/cubbyUnits.js); the checkout page loads Cubby's script, tagged with
// the storefront's API key, which upgrades the <cubby-checkout> tag. The key is set as
// PUBLIC_CUBBY_KEY in web/.env; without one the site keeps its static size cards and
// "Check availability" links.

export const CUBBY_SCRIPT = 'https://cdn.cubbystorage.com/components/latest'
// Where Cubby sends people: "Rent" goes to /checkout, and its own links to a facility
// use /facility/<id>. Both paths are settings on the storefront in Cubby, so these must
// match what is configured there.
export const CUBBY_CHECKOUT_PATH = '/checkout/'
export const CUBBY_FACILITY_BASE = 'facility'

// Storefront keys look like a UUID. Anything else is dropped, so nothing unexpected
// ever reaches the script tag.
export function cleanCubbyKey(key) {
  const trimmed = typeof key === 'string' ? key.trim() : ''
  return /^[A-Za-z0-9_-]{16,64}$/.test(trimmed) ? trimmed : ''
}

// Cubby's ID for a facility: "greens-storage-escondido", unless the location sets its own.
export function cubbyFacilityId(slug, override = '') {
  const custom = String(override || '').trim().toLowerCase()
  return /^[a-z0-9]+(-[a-z0-9]+)*$/.test(custom) ? custom : `greens-storage-${slug}`
}
