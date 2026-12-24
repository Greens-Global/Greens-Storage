// Unit tests for the content helpers: src/lib/site.js, units.js and cubby.js.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cleanCubbyKey, cubbyFacilityId } from '../src/lib/cubby.js'
import {
  DEFAULT_ACCESS,
  DEFAULT_OFFICE,
  buildNetwork,
  findLocations,
  joinList,
  locations,
  locationsWithType,
  normalizeLocation,
  numberWord,
  pageTitle,
  storageTypes,
  tel,
} from '../src/lib/site.js'
import { describeUnit, findSize, parseSize, sizes } from '../src/lib/units.js'

const minimal = { slug: 'austin', city: 'Austin', cityLine: 'Austin, TX 78701', address: '1 Main St', phone: '(512) 555-0100', coords: [30.2, -97.7] }

test('joinList writes a list the way a sentence would', () => {
  assert.equal(joinList([]), '')
  assert.equal(joinList(['Escondido']), 'Escondido')
  assert.equal(joinList(['Escondido', 'Temecula']), 'Escondido and Temecula')
  assert.equal(joinList(['a', 'b', 'c']), 'a, b and c')
})

test('numberWord spells small numbers and leaves large ones as digits', () => {
  assert.equal(numberWord(5), 'five')
  assert.equal(numberWord(13), '13')
})

test('tel writes a phone link a phone can dial from anywhere', () => {
  assert.equal(tel('(760) 993-5550'), 'tel:+17609935550')
  assert.equal(tel('1 (760) 993-5550'), 'tel:+17609935550')
})

test('pageTitle adds the site name, and the home page gets the full name', () => {
  assert.equal(pageTitle('FAQ'), 'FAQ · Greens Storage')
  assert.equal(pageTitle(''), 'Greens Storage · Self, RV & Boat Storage')
})

test('normalizeLocation reads the state and ZIP from the city line', () => {
  const l = normalizeLocation(minimal)
  assert.equal(l.state, 'TX')
  assert.equal(l.stateName, 'Texas')
  assert.equal(l.zip, '78701')
})

test('normalizeLocation fills in defaults for everything a location leaves out', () => {
  const l = normalizeLocation(minimal)
  assert.deepEqual(l.office, DEFAULT_OFFICE)
  assert.equal(l.access, DEFAULT_ACCESS)
  assert.equal(l.region, 'Texas')
  assert.equal(l.headline, 'Self-Storage in Austin, TX')
  assert.deepEqual(l.serves, ['Austin'])
  assert.equal(l.directions, 'Find us at 1 Main St, Austin.')
  assert.equal(l.url, '/facility/greens-storage-austin')
  assert.equal(l.cubbyId, 'greens-storage-austin')
  assert.deepEqual(l.photos, [])
})

test('normalizeLocation falls back to California when the city line has no state', () => {
  const l = normalizeLocation({ ...minimal, cityLine: 'Somewhere' })
  assert.equal(l.state, 'CA')
  assert.equal(l.zip, '')
})

test('buildNetwork describes a single-state network by its state', () => {
  const n = buildNetwork(locations)
  assert.equal(n.count, locations.length)
  assert.equal(n.oneState, true)
  assert.equal(n.where, 'California')
  assert.equal(n.CountWord, 'Five')
})

test('buildNetwork counts states once a second state is added', () => {
  const n = buildNetwork([...locations, normalizeLocation(minimal)])
  assert.equal(n.oneState, false)
  assert.equal(n.where, 'California and Texas')
  assert.equal(n.count, locations.length + 1)
})

test('findLocations matches city, ZIP prefix, region and served towns', () => {
  const slugs = (q) => findLocations(q).map((l) => l.slug)
  assert.deepEqual(slugs('fairfield'), ['fairfield'])
  assert.deepEqual(slugs('92026'), ['escondido'])
  assert.ok(slugs('San Diego').includes('escondido'))
  assert.ok(slugs('san marcos').includes('escondido'))
  assert.deepEqual(slugs('nowhere-at-all'), [])
  assert.equal(findLocations('  ').length, locations.length)
})

test('every storage type a location lists exists, and every photo is named', () => {
  const known = new Set(storageTypes.map((t) => t.slug))
  for (const l of locations) {
    for (const type of l.types) assert.ok(known.has(type), `${l.slug} lists unknown type "${type}"`)
    assert.ok(l.photos.length > 0, `${l.slug} has no photos`)
  }
})

test('locationsWithType returns only facilities that offer the type', () => {
  for (const l of locationsWithType('rv-boat')) assert.ok(l.types.includes('rv-boat'))
  assert.deepEqual(locationsWithType('no-such-type'), [])
})

test('cubbyFacilityId uses the slug unless a valid override is given', () => {
  assert.equal(cubbyFacilityId('escondido'), 'greens-storage-escondido')
  assert.equal(cubbyFacilityId('escondido', 'north-facility'), 'north-facility')
  assert.equal(cubbyFacilityId('escondido', 'Not Valid!'), 'greens-storage-escondido')
})

test('cleanCubbyKey accepts a UUID-like key and drops anything else', () => {
  assert.equal(cleanCubbyKey(' 123e4567-e89b-12d3-a456-426614174000 '), '123e4567-e89b-12d3-a456-426614174000')
  assert.equal(cleanCubbyKey('"><script>'), '')
  assert.equal(cleanCubbyKey(undefined), '')
})

test('describeUnit puts the short side first and works out area and volume', () => {
  const u = describeUnit({ w: 10, d: 5 })
  assert.equal(u.id, '5x10')
  assert.equal(u.label, '5×10')
  assert.equal(u.sqft, 50)
  assert.equal(u.cuft, 400)
  assert.equal(u.tier, 'Small')
  assert.deepEqual(u.stats[1], ['Volume', '~400 cu ft'])
})

test('describeUnit keeps hand-written copy and uses the closest illustration', () => {
  const u = describeUnit({ w: 10, d: 12, copy: 'Custom copy.' })
  assert.equal(u.copy, 'Custom copy.')
  assert.equal(u.img, '/img/units/10x10.png')
})

test('describeUnit describes a parking space by its length', () => {
  const u = describeUnit({ w: 12, d: 40, parking: true })
  assert.equal(u.id, '12x40-parking')
  assert.equal(u.kind, 'parking')
  assert.equal(u.vehicle, 'rv')
  assert.deepEqual(u.stats[1], ['Vehicle length', 'Up to ~40 ft'])
})

test('parseSize reads a size id and rejects anything that is not one', () => {
  assert.equal(parseSize('10x40').sqft, 400)
  assert.equal(parseSize('12x40-parking').kind, 'parking')
  assert.equal(parseSize('0x10'), null)
  assert.equal(parseSize('10x61'), null)
  assert.equal(parseSize('ten by ten'), null)
  assert.equal(parseSize(null), null)
})

test('describeUnit picks the comparison by floor area, at the edges of each band', () => {
  assert.equal(describeUnit({ w: 5, d: 7 }).compare, 'A walk-in closet') // 35 sq ft
  assert.equal(describeUnit({ w: 6, d: 6 }).compare, 'A large shed') // 36 sq ft
  assert.equal(describeUnit({ w: 10, d: 10 }).compare, 'Half a standard garage')
  assert.equal(describeUnit({ w: 20, d: 30 }).compare, 'A small warehouse bay')
  assert.equal(describeUnit({ w: 20, d: 30 }).img, '/img/units/10x30.png')
})

test('parseSize rejects sizes the old site rejected, including markup in the address', () => {
  for (const bad of ['', 'large', '61x10', '10x10<script>', '1000x10', undefined]) {
    assert.equal(parseSize(bad), null, String(bad))
  }
})

test('findSize returns a listed size first and builds any other valid one', () => {
  assert.equal(sizes.length, 8)
  assert.match(findSize('5x5').copy, /walk-in closet/)
  assert.equal(findSize('8x8').id, '8x8')
  assert.equal(findSize('nope'), null)
})
