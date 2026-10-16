// Site-agnostic helpers. A location only needs the basics Cubby already has (name/city,
// address, phone, coordinates); everything else gets a sensible default, and every
// count or "California" in the copy is derived from the list, so adding a site
// (another California yard, or Texas) never means editing page text.

export const STATE_NAMES = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut',
  DE: 'Delaware', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa',
  KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan',
  MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire',
  NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio',
  OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota',
  TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia',
  WI: 'Wisconsin', WY: 'Wyoming',
}

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']

export const numberWord = (n) => WORDS[n] ?? String(n)
export const capWord = (n) => {
  const w = numberWord(n)
  return w.charAt(0).toUpperCase() + w.slice(1)
}

export const joinList = (items) =>
  items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`

const slugify = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

const DEFAULT_OFFICE = [['Mon – Sat', '8:30 AM – 5:30 PM'], ['Sunday', 'Closed']]
const PLACEHOLDER_PHOTO = '/img/placeholder-facility.svg'

export function normalizeLocation(raw) {
  // "Temecula, CA 92592" → state "CA", zip "92592"
  const m = /,\s*([A-Z]{2})\s+(\d{5})/.exec(raw.cityLine || '')
  const state = raw.state || m?.[1] || 'CA'
  const stateName = STATE_NAMES[state] || state
  const photos = raw.photos?.length ? raw.photos : [PLACEHOLDER_PHOTO]

  return {
    slug: raw.slug || slugify(raw.city),
    region: stateName,
    headline: `Self Storage in ${raw.city}, ${state}`,
    office: DEFAULT_OFFICE,
    access: 'Daily 6:00 AM – 10:00 PM',
    serves: [raw.city],
    directions: `Find us at ${raw.address}, ${raw.city}.`,
    features: [],
    services: [],
    extras: [],
    types: [],
    heroRank: 50,
    ...raw,
    state,
    stateName,
    zip: raw.zip || m?.[2] || '',
    photos,
    hero: raw.hero || (photos[0] !== PLACEHOLDER_PHOTO ? photos[0] : null),
  }
}

// Everything the copy needs to talk about the network of sites.
export function summarize(locations) {
  const states = [...new Set(locations.map((l) => l.stateName))]
  const regions = [...new Set(locations.map((l) => l.region))]
  const count = locations.length
  const oneState = states.length === 1
  return {
    count,
    countWord: numberWord(count),
    CountWord: capWord(count),
    states,
    oneState,
    // "California" or "California and Texas"
    where: joinList(states),
    // "5 California locations" or "6 locations in 2 states"
    eyebrow: oneState ? `${count} ${states[0]} locations` : `${count} locations in ${states.length} states`,
    statLabel: oneState ? `${states[0]} locations` : `Locations in ${states.length} states`,
    regions: joinList(regions),
    cities: joinList(locations.map((l) => l.city)),
  }
}
