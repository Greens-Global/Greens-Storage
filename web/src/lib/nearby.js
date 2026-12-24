// Distance helpers for the location search and the maps. Pure functions, shared by
// the browser scripts and the unit tests.
//
// A search for a place ("92025", "Oceanside") is answered from public/data/ca-places.json,
// the map point of every California ZIP code and town (built by tools/build-places.mjs
// from the Census Bureau's Gazetteer). Nothing is sent to an outside service.

// A search in the locations page's address: /locations/?near=temecula. Not "q": Google Analytics
// reads that one by itself, and people type street addresses and ZIP codes here.
export const SEARCH_PARAM = 'near'

const EARTH_MILES = 3958.8
// Locations closer than this to each other share a map area (and its button).
const AREA_MILES = 150
// As far as anyone would drive to a storage facility: a search for a place lists the
// facilities within this many miles of it (12/17/2026).
export const REACH_MILES = 100
// A position further than this from every California ZIP code is not in California.
const ZIP_MILES = 40

const toRad = (x) => (x * Math.PI) / 180

// Great-circle miles between two [lat, lng] points.
export function miles([a, b], [c, d]) {
  const h = Math.sin(toRad(c - a) / 2) ** 2 + Math.cos(toRad(a)) * Math.cos(toRad(c)) * Math.sin(toRad(d - b) / 2) ** 2
  return EARTH_MILES * 2 * Math.asin(Math.sqrt(h))
}

// "4 miles", "1 mile", "Under 1 mile": short enough for a list row.
export function milesText(n) {
  if (n < 1) return 'Under 1 mile'
  const rounded = Math.round(n)
  return `${rounded.toLocaleString('en-US')} ${rounded === 1 ? 'mile' : 'miles'}`
}

const plain = (text) =>
  String(text ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/(,\s*|\s)(ca|california)$/, '')
    .trim()
// "San Buenaventura (Ventura)" answers to either name.
const namesOf = (town) => town.split(/[()]/).map(plain).filter(Boolean)

// The place a search names, or null: a five-digit California ZIP code, or a town's
// full name ("oceanside", "Oceanside, CA"). A partial word is not a place yet.
//   places  { zips: { '92025': [lat, lng] }, towns: [['Oceanside', lat, lng]] }
export function placeFor(query, places) {
  if (!places) return null
  const q = plain(query)
  if (/^\d{5}$/.test(q)) {
    const point = places.zips?.[q]
    return point ? { name: q, coords: point } : null
  }
  if (q.length < 3) return null
  const town = places.towns?.find(([name]) => plain(name) === q || (name.includes('(') && namesOf(name).includes(q)))
  return town ? { name: town[0], coords: [town[1], town[2]] } : null
}

// The locations nearest first, each with its distance from `coords` in miles.
export function byDistance(list, coords) {
  return list
    .map((l) => ({ ...l, miles: miles(coords, l.coords) }))
    .sort((a, b) => a.miles - b.miles)
}

// What a search for a place lists, from locations already sorted nearest first: every
// one within reach, or only the nearest when none is. Never an empty list.
export function withinReach(sorted, reach = REACH_MILES) {
  const near = sorted.filter((l) => l.miles <= reach)
  return near.length ? near : sorted.slice(0, 1)
}

// The ZIP code to write in the search box for someone standing at `coords`: the one
// whose map point is closest, or null when they are not in California (or the places
// have not loaded). The position itself goes nowhere: it is only compared with the table.
export function nearestZip(coords, places) {
  let nearest = null
  let least = ZIP_MILES
  for (const [zip, point] of Object.entries(places?.zips ?? {})) {
    const away = miles(coords, point)
    if (away <= least) [nearest, least] = [zip, away]
  }
  return nearest
}

// Groups locations that sit near each other into areas, each named by its `area`
// field (set on the location data, e.g. "Southern California"). Largest area first;
// equal sizes keep the order of the list.
export function areasOf(list) {
  const areas = []
  for (const l of list) {
    const home = areas.find((a) => a.locations.some((m) => miles(m.coords, l.coords) <= AREA_MILES))
    if (home) home.locations.push(l)
    else areas.push({ locations: [l] })
  }
  for (const a of areas) a.name = a.locations[0].area || a.locations[0].region || a.locations[0].city
  return areas.sort((a, b) => b.locations.length - a.locations.length)
}

// The words on a map button that flies to an area: "Fairfield, Northern California"
// for one location, "Southern California, 4 locations" for several.
export function areaLabel(area) {
  const n = area.locations.length
  return n === 1 ? `${area.locations[0].city}, ${area.name}` : `${area.name}, ${n} locations`
}
