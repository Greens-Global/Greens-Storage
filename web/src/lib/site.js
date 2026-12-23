// Everything pages need about the business, worked out from the lists in src/data.
// A location only needs the basics (city, address, phone, coordinates); everything
// else gets a sensible default, and every count or "California" in the copy is derived
// from the list, so adding a facility never means editing page text.
//
// Plain JavaScript with no Astro imports, so it runs in unit tests as it is. Photos
// are still file names here; src/lib/content.js turns them into image addresses.
import { brand as brandData, nav as navData } from '../data/brand.js'
import { locations as locationData } from '../data/locations.js'
import { storageTypes as typeData } from '../data/storageTypes.js'
import { CUBBY_FACILITY_BASE, cubbyFacilityId } from './cubby.js'
import { quotesFor, ratingFor } from './reviews.js'

export const STATE_NAMES = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado',
  CT: 'Connecticut', DE: 'Delaware', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho',
  IL: 'Illinois', IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana',
  ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota',
  MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada',
  NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York', NC: 'North Carolina',
  ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania',
  RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas',
  UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia',
  WI: 'Wisconsin', WY: 'Wyoming',
}

export const DEFAULT_OFFICE = [
  ['Mon – Sat', '8:30 AM – 5:30 PM'],
  ['Sunday', 'Closed'],
]
export const DEFAULT_ACCESS = 'Daily 6:00 AM – 10:00 PM'

// How a facility's page names who helps there: its office, or, at a facility with no
// office on site, our team, who answer its phone during the same hours.
export const deskWords = (city, hasOffice) =>
  hasOffice
    ? {
        hours: 'Office',
        open: 'The office is open',
        callsBack: 'The office calls you back',
        when: 'During office hours',
        willCall: `The ${city} office will call you back`,
        notReceived: 'the office has not received it',
        call: 'call the office',
        callAt: `Call the ${city} office at`,
        callShort: 'Call the office at',
        confirms: 'the office confirms',
        lock: 'Bring one or buy it at the office.',
      }
    : {
        hours: 'Phone',
        open: 'Our team answers the phone',
        callsBack: 'We call you back',
        when: 'During phone hours',
        willCall: 'Our team will call you back',
        notReceived: 'we have not received it',
        call: 'call us',
        callAt: 'Call us at',
        callShort: 'Call us at',
        confirms: 'our team confirms',
        lock: 'Bring your own.',
      }
const DEFAULT_STATE = 'CA'
const DEFAULT_HERO_RANK = 50

const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
export const numberWord = (n) => NUMBER_WORDS[n] ?? String(n)
const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1)

// ['a', 'b', 'c'] → "a, b and c"
export function joinList(items) {
  if (items.length <= 1) return items.join('')
  return `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`
}

// "(760) 993-5550" → "tel:+17609935550". The country code makes the link work for a
// caller who is roaming or dialing from outside the US.
export function tel(phone) {
  const digits = String(phone).replace(/\D/g, '')
  if (digits.length === 10) return `tel:+1${digits}`
  return digits.length === 11 && digits.startsWith('1') ? `tel:+${digits}` : `tel:${digits}`
}
// A facility's page keeps the address it had on the old site (Pranshu, 12/24/2026), which is
// also the one Cubby links to: /facility/greens-storage-escondido, with no closing slash.
export const locationUrl = (cubbyId) => `/${CUBBY_FACILITY_BASE}/${cubbyId}`

// encodeURIComponent, plus the few characters it leaves that some apps misread in a link.
export const encodeForUrl = (text) => encodeURIComponent(text).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)
// Google Maps directions from wherever the visitor is: on a phone it opens the Maps app
// with the route ready. The name goes in with the address so Maps lands on our gate.
export const directionsUrl = (l) => `https://www.google.com/maps/dir/?api=1&destination=${encodeForUrl(`Greens Storage, ${l.address}, ${l.cityLine}`)}`
export const typeUrl = (slug) => `/storage-types/${slug}/`

// "Page · Greens Storage", or the full name on the home page.
export const pageTitle = (title) => (title ? `${title} · Greens Storage` : 'Greens Storage · Self, RV & Boat Storage')

// Fills in everything a location entry leaves out.
export function normalizeLocation(raw) {
  // "Temecula, CA 92592" → state "CA", zip "92592"
  const [, state = DEFAULT_STATE, zip = ''] = /,\s*([A-Z]{2})\s+(\d{5})/.exec(raw.cityLine ?? '') ?? []
  const stateName = STATE_NAMES[state] ?? state
  return {
    slug: raw.slug,
    cubbyId: cubbyFacilityId(raw.slug, raw.cubbyFacility),
    url: locationUrl(cubbyFacilityId(raw.slug, raw.cubbyFacility)),
    city: raw.city,
    state,
    stateName,
    region: raw.region || stateName,
    area: raw.area || raw.region || stateName,
    headline: raw.headline || `Self-Storage in ${raw.city}, ${state}`,
    address: raw.address ?? '',
    cityLine: raw.cityLine ?? '',
    zip,
    phone: raw.phone ?? '',
    email: raw.email ?? '',
    office: raw.office?.length ? raw.office : DEFAULT_OFFICE,
    // False at a facility with no office on site: `office` is then when its phone is answered.
    hasOffice: raw.hasOffice !== false,
    desk: deskWords(raw.city, raw.hasOffice !== false),
    access: raw.access || DEFAULT_ACCESS,
    accessExtra: raw.accessExtra ?? '',
    coords: raw.coords,
    serves: raw.serves?.length ? raw.serves : [raw.city],
    directions: raw.directions || `Find us at ${raw.address}, ${raw.city}.`,
    intro: raw.intro ?? '',
    note: raw.note ?? '',
    amenities: {
      access: raw.amenities?.access ?? [],
      security: raw.amenities?.security ?? [],
      vehicles: raw.amenities?.vehicles ?? [],
      services: raw.amenities?.services ?? [],
    },
    manager: raw.manager ?? null,
    rating: raw.rating ?? ratingFor(raw.slug),
    reviews: raw.reviews ?? quotesFor(raw.slug),
    types: raw.types ?? [],
    heroRank: raw.heroRank ?? DEFAULT_HERO_RANK,
    photos: raw.photos ?? [],
    hero: raw.hero ?? null,
  }
}

// Everything the copy needs to talk about the network of sites.
export function buildNetwork(list) {
  const states = [...new Set(list.map((l) => l.stateName))]
  const regions = [...new Set(list.map((l) => l.region))]
  const count = list.length
  const oneState = states.length <= 1
  return {
    count,
    countWord: numberWord(count),
    CountWord: capitalize(numberWord(count)),
    states,
    oneState,
    // "California" or "California and Texas"
    where: joinList(states),
    regions: joinList(regions),
    cities: joinList(list.map((l) => l.city)),
  }
}

export const brand = { ...brandData, phoneHref: tel(brandData.phone) }
export const nav = navData
export const locations = locationData.map(normalizeLocation)
export const storageTypes = typeData.map((t) => ({ ...t, url: typeUrl(t.slug) }))
export const network = buildNetwork(locations)

export const findLocation = (slug, list = locations) => list.find((l) => l.slug === slug) ?? null
export const findStorageType = (slug, list = storageTypes) => list.find((t) => t.slug === slug) ?? null
export const locationsWithType = (slug, list = locations) => list.filter((l) => l.types.includes(slug))

// Matches city, ZIP, region or a served town, like the search box does in the browser.
export function findLocations(query, list = locations) {
  const q = query.trim().toLowerCase()
  if (!q) return list
  return list.filter(
    (l) =>
      l.zip.startsWith(q) ||
      l.city.toLowerCase().includes(q) ||
      l.region.toLowerCase().includes(q) ||
      l.serves.some((s) => s.toLowerCase().includes(q)),
  )
}
