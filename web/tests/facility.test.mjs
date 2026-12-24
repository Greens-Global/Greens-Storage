// Unit tests for what a facility page is built from: src/lib/inventory.js (sizes and
// prices), hours.js (open now), schema.js (what search engines read) and
// facilityQuestions.js (the questions under each facility).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inventory } from '../src/data/inventory.js'
import { legalPages } from '../src/data/legal.js'
import { formatTime, gateWeek, openNow, openingHoursSpec, parseDays, parseRange, parseTime, statusAt, statusText, weekOf } from '../src/lib/hours.js'
import { fitAt, fitData, firstMonth, money, tagLabels, usDate, facilityInventory } from '../src/lib/inventory.js'
import { breadcrumbSchema, faqSchema, organizationSchema, facilitySchema } from '../src/lib/schema.js'
import { brand, locations } from '../src/lib/site.js'
import { googleReviews, MIN_STARS, REVIEWS_READ } from '../src/data/reviews.js'
import { homeQuotes, monthYear, quotesFor, ratingFor, reviewSummary } from '../src/lib/reviews.js'
import { facilityQuestions } from '../src/lib/facilityQuestions.js'
import { answerFor, fitLabel, lanePart, summaryFor } from '../src/lib/fit.js'

const SITE = 'https://www.greensstorage.com'

// A made-up facility, so these tests do not change when the real prices do.
const sample = {
  facility: {
    leads: 'parking',
    units: [
      { w: 5, d: 5, from: 60, tags: ['climate'] },
      { w: 10, d: 20, from: 240, tags: ['some-drive-up'] },
    ],
    garages: [{ w: 14, d: 40, from: 900, tags: ['drive-up', 'power'] }],
    spaces: [
      { d: 20, from: 90, widths: [12], covered: null, tags: [] },
      { d: 30, from: 140, widths: [10, 12], covered: 210, tags: ['some-pull-through'] },
      { d: 45, from: 260, widths: [12], covered: 260, tags: [] },
    ],
  },
}

test('money and usDate write prices and dates the American way', () => {
  assert.equal(money(1100), '$1,100')
  assert.equal(money(79), '$79')
  assert.equal(usDate('2026-12-10'), '12/10/2026')
})

test('tagLabels turns tags into words and drops any it does not know', () => {
  assert.deepEqual(tagLabels(['climate', 'some-drive-up', 'made-up']), ['Climate controlled', 'Drive-up available'])
  assert.deepEqual(tagLabels(), [])
})

test('facilityInventory builds the rows of a price list and the lowest price of each kind', () => {
  const stock = facilityInventory('facility', sample)
  assert.equal(stock.units[0].label, '5×5')
  assert.equal(stock.units[0].sqft, 25)
  assert.deepEqual(stock.units[0].tags, ['Climate controlled'])
  assert.equal(stock.unitsFrom, 60)
  assert.equal(stock.spacesFrom, 90)
  assert.equal(stock.garagesFrom, 900)
  assert.equal(stock.vehiclesFrom, 90)
  assert.equal(stock.from, 60)
  assert.equal(stock.longest, 45)
  assert.equal(stock.vehicleLed, true)
  assert.equal(stock.hasCovered, true)
  assert.equal(stock.hasPullThrough, true)
  assert.equal(stock.hasClimate, true)
  assert.equal(stock.hasDriveUp, true)
})

test('a parking row reads by its length, its widths and whether it is covered', () => {
  const [short, mid, long] = facilityInventory('facility', sample).spaces
  assert.equal(short.label, '20 ft')
  assert.equal(short.wide, '12 ft wide')
  assert.equal(short.covered, null)
  assert.equal(mid.wide, '10 to 12 ft wide')
  assert.equal(mid.covered, 210)
  assert.equal(mid.allCovered, false)
  assert.equal(long.allCovered, true)
})

test('a garage row is described by the vehicle it takes', () => {
  const [garage] = facilityInventory('facility', sample).garages
  assert.equal(garage.length, 40)
  assert.equal(garage.width, 14)
  assert.equal(garage.holds, 'Vehicles up to about 40 ft')
})

test('a facility that is not in the data has an empty price list, not an error', () => {
  const stock = facilityInventory('nowhere', sample)
  assert.equal(stock.from, null)
  assert.equal(stock.hasUnits, false)
  assert.equal(stock.hasVehicles, false)
  assert.equal(stock.longest, 0)
})

test('firstMonth adds the one-time fee and the lower protection plan to the rent', () => {
  assert.deepEqual(firstMonth(100), { rent: 100, admin: 25, plan: 14, total: 139 })
})

test('fitAt finds the closest fit of each kind: the shortest space long enough', () => {
  assert.deepEqual(fitAt('facility', 18, sample), {
    open: { length: 20, from: 90 },
    covered: { length: 30, from: 210 },
    garage: { length: 40, width: 14, from: 900 },
  })
  assert.deepEqual(fitAt('facility', 42, sample), { open: { length: 45, from: 260 }, covered: { length: 45, from: 260 }, garage: null })
  assert.deepEqual(fitAt('facility', 60, sample), { open: null, covered: null, garage: null })
  // A longer space that happens to cost less is not the answer: a 20 ft car is not sent to a 26 ft space.
  const oddPrices = { facility: { units: [], garages: [], spaces: [{ d: 20, from: 100, widths: [10], covered: null, tags: [] }, { d: 26, from: 80, widths: [10], covered: null, tags: [] }] } }
  assert.deepEqual(fitAt('facility', 20, oddPrices).open, { length: 20, from: 100 })
})

// The fit finder's rules (src/lib/fit.js), on price lists in the shape fitData() makes.
const fitFacilities = [
  { slug: 'north', city: 'North', url: '/locations/north/', spaces: [[20, 90, null], [30, 140, 210], [45, 260, 260]], garages: [[40, 900, 14]] },
  { slug: 'south', city: 'South', url: '/locations/south/', spaces: [[24, 70, null], [36, 150, null]], garages: [] },
]

test('answerFor names the closest fit at one facility, or its longest space when nothing fits', () => {
  const fits = answerFor(fitFacilities[0], 22)
  assert.equal(fits.fits, true)
  assert.equal(fits.space, 30)
  assert.equal(fits.text, 'A 30 ft open space, from $140 a month. Covered, from $210. An enclosed 14×40 garage, from $900.')
  const tooLong = answerFor(fitFacilities[1], 40)
  assert.equal(tooLong.fits, false)
  assert.equal(tooLong.space, 36)
  assert.equal(tooLong.text, 'Nothing this long here. The longest space is 36 ft.')
})

test('the fit tag says exact, how much to spare or how much too long, and the chips match the sentence', () => {
  assert.equal(fitLabel(answerFor(fitFacilities[0], 30), 30), 'Exact fit')
  assert.equal(fitLabel(answerFor(fitFacilities[0], 22), 22), '8 ft to spare')
  assert.equal(fitLabel(answerFor(fitFacilities[1], 40), 40), '4 ft too long')
  assert.deepEqual(answerFor(fitFacilities[0], 22).options, [
    { kind: 'Open', size: '30 ft', price: '$140' },
    { kind: 'Covered', size: '30 ft', price: '$210' },
    { kind: 'Enclosed garage', size: '14×40', price: '$900' },
  ])
  assert.deepEqual(answerFor(fitFacilities[1], 40).options, [])
})

test('summaryFor says where the closest fit is, and says so when nothing is long enough', () => {
  assert.equal(summaryFor(fitFacilities, 22), 'The closest fit is a 24 ft space, in South.')
  assert.equal(summaryFor(fitFacilities, 30), 'A 30 ft space is an exact fit, in North.')
  assert.equal(summaryFor(fitFacilities, 60), 'No facility has a space this long. The longest is 45 ft, in North.')
})

test('lanePart draws lengths to one scale and never past the end of the lane', () => {
  assert.equal(lanePart(30), '50%')
  assert.equal(lanePart(45), '75%')
  assert.equal(lanePart(90), '100%')
})

test('fitData hands the browser only lengths and prices, and skips facilities with no parking', () => {
  const facilities = fitData(
    [
      { slug: 'facility', city: 'Facility', url: '/locations/facility/', phone: '(555) 555-0100' },
      { slug: 'units-only', city: 'Units', url: '/locations/units-only/', phone: '(555) 555-0101' },
    ],
    { ...sample, 'units-only': { units: sample.facility.units, garages: [], spaces: [] } },
  )
  assert.equal(facilities.length, 1)
  assert.deepEqual(facilities[0].spaces[1], [30, 140, 210])
  assert.deepEqual(facilities[0].garages[0], [40, 900, 14])
})

test('a facility leads with parking only when its data says so, or it has nothing else', () => {
  assert.equal(facilityInventory('facility', sample).vehicleLed, true)
  assert.equal(facilityInventory('facility', { facility: { ...sample.facility, leads: undefined } }).vehicleLed, false)
  assert.equal(facilityInventory('facility', { facility: { units: [], garages: [], spaces: sample.facility.spaces } }).vehicleLed, true)
  assert.equal(facilityInventory('facility', { facility: { leads: 'parking', units: sample.facility.units, garages: [], spaces: [] } }).vehicleLed, false)
})

test('the price list sorts units into Small, Medium, Large and Extra large, with garages last', () => {
  const stock = facilityInventory('facility', {
    facility: {
      units: [
        { w: 10, d: 15, from: 199, tags: ['climate', 'some-drive-up'] },
        { w: 5, d: 10, from: 119, tags: ['climate'] },
        { w: 5, d: 5, from: 79, tags: ['climate'] },
        { w: 10, d: 10, from: 179, tags: ['climate'] },
        { w: 10, d: 25, from: 399, tags: ['drive-up'] },
      ],
      garages: [
        { w: 15, d: 40, from: 1100, tags: ['drive-up'] },
        { w: 15, d: 45, from: 1200, tags: ['drive-up', 'power'] },
      ],
      spaces: [],
    },
  })
  assert.deepEqual(stock.unitGroups.map((g) => g.name), ['Small', 'Medium', 'Large', 'Extra large'])
  const [small, medium, large, extra] = stock.unitGroups
  assert.equal(small.id, 'units-small')
  assert.equal(small.range, '25 to 50 sq ft')
  assert.equal(small.from, 79)
  assert.deepEqual(small.sizes, [
    { key: '5x5', label: '5×5', measure: 25, from: 79 },
    { key: '5x10', label: '5×10', measure: 50, from: 119 },
  ])
  assert.deepEqual(small.tags, ['Climate controlled'])
  assert.equal(small.option, 'Small unit, 5×5 to 5×10')
  // A feature only some sizes have reads as available.
  assert.deepEqual(medium.tags, ['Climate controlled', 'Drive-up available'])
  assert.equal(large.range, '250 sq ft')
  assert.equal(large.option, 'Large unit, 10×25')
  assert.equal(extra.id, 'units-extra-large')
  assert.equal(extra.range, '40 to 45 ft deep')
  assert.match(extra.holds, /garages .* up to about 45 ft/)
  assert.deepEqual(extra.tags, ['Drive-up', 'Power available'])
  assert.equal(extra.option, 'Enclosed garage, 15×40 to 15×45')
  assert.equal(extra.from, 1100)
})

test('the price list sorts parking by length, with widths and covered prices for each group', () => {
  const stock = facilityInventory('facility', sample)
  assert.deepEqual(stock.spaceGroups.map((g) => [g.name, g.range, g.from]), [
    ['Small', '20 ft long', 90],
    ['Medium', '30 ft long', 140],
    ['Extra large', '45 ft long', 260],
  ])
  const [small, medium, extra] = stock.spaceGroups
  assert.equal(small.holds, 'Cars, motorcycles and ATVs. Spaces 12 ft wide.')
  assert.deepEqual(small.sizes, [{ key: 'p20', label: '20 ft', measure: 20, from: 90 }])
  assert.match(medium.holds, /Spaces 10 to 12 ft wide\.$/)
  assert.deepEqual(medium.tags, ['Pull-through available', 'Covered from $210'])
  assert.deepEqual(extra.tags, ['Covered'])
  assert.equal(extra.option, 'Extra large space, 45 ft')
})

test('no facility shows more than four groups of a kind, and every size is in exactly one', () => {
  for (const l of locations) {
    const stock = facilityInventory(l.slug)
    assert.ok(stock.unitGroups.length <= 4 && stock.spaceGroups.length <= 4, `${l.slug}: too many groups`)
    const keys = (groups) => groups.flatMap((g) => g.sizes.map((s) => s.key)).sort()
    assert.deepEqual(keys(stock.unitGroups), [...stock.units, ...stock.garages].map((r) => r.key).sort(), `${l.slug}: units`)
    assert.deepEqual(keys(stock.spaceGroups), stock.spaces.map((r) => r.key).sort(), `${l.slug}: spaces`)
    for (const g of [...stock.unitGroups, ...stock.spaceGroups]) {
      assert.equal(g.from, Math.min(...g.sizes.map((s) => s.from)), `${l.slug} ${g.id}: "from" is the lowest price in the group`)
    }
  }
})

// Counts of units and spaces are the company's own business. Nothing in the data the
// site is built from may carry one, because this repository and the site are public.
test('the inventory data carries prices and sizes only, never how many units a facility has', () => {
  const allowed = { facility: ['garages', 'garagesAsParking', 'leads', 'spaces', 'units'], unit: ['d', 'from', 'tags', 'w'], space: ['covered', 'd', 'from', 'tags', 'widths'] }
  for (const [slug, facility] of Object.entries(inventory)) {
    for (const key of Object.keys(facility)) assert.ok(allowed.facility.includes(key), `${slug}: "${key}" is not a field a facility may have`)
    // A yes or no, never a number.
    if ('garagesAsParking' in facility) assert.equal(typeof facility.garagesAsParking, 'boolean', `${slug}: garagesAsParking is true or false`)
    for (const u of [...facility.units, ...facility.garages]) assert.deepEqual(Object.keys(u).sort(), allowed.unit, `${slug}: a unit has an extra field`)
    for (const s of facility.spaces) assert.deepEqual(Object.keys(s).sort(), allowed.space, `${slug}: a space has an extra field`)
  }
})

test('every facility on the site has a price list, and every price is in whole cents', () => {
  for (const l of locations) {
    const raw = inventory[l.slug]
    assert.ok(raw, `${l.slug} has no entry in src/data/inventory.js`)
    const stock = facilityInventory(l.slug)
    assert.ok(stock.from > 0, `${l.slug} has no lowest price`)
    for (const row of [...raw.units, ...raw.garages, ...raw.spaces]) {
      // Web rates can carry cents ($64.50): any amount in whole cents, nothing finer.
      for (const rate of [row.from, row.covered].filter((r) => r != null)) {
        assert.ok(rate > 0 && Number.isInteger(Math.round(rate * 100)) && Math.abs(rate * 100 - Math.round(rate * 100)) < 1e-9, `${l.slug} has a price that is not in whole cents`)
      }
      if (row.covered != null) assert.ok(row.covered >= row.from, `${l.slug}: a covered space costs less than an open one`)
    }
    // A facility page only claims a kind of storage it has on its price list.
    if (l.types.includes('rv-boat')) assert.ok(stock.hasVehicles, `${l.slug} lists RV storage but has no vehicle space`)
    if (l.types.includes('climate-controlled')) assert.ok(stock.hasClimate, `${l.slug} lists climate control but has no such unit`)
    if (l.types.includes('drive-up')) assert.ok(stock.hasDriveUp, `${l.slug} lists drive-up units but has none`)
  }
})

test('parseTime, parseRange and parseDays read the hours as they are written', () => {
  assert.equal(parseTime('8:30 AM'), 510)
  assert.equal(parseTime('12:00 AM'), 0)
  assert.equal(parseTime('12:15 PM'), 735)
  assert.equal(parseTime('10 PM'), 1320)
  assert.equal(parseTime('noon'), null)
  assert.deepEqual(parseRange('8:30 AM – 5:30 PM'), [510, 1050])
  assert.deepEqual(parseRange('6:00 AM - 10:00 PM'), [360, 1320])
  assert.equal(parseRange('Closed'), null)
  assert.deepEqual(parseDays('Mon – Sat'), [1, 2, 3, 4, 5, 6])
  assert.deepEqual(parseDays('Sunday'), [0])
  assert.deepEqual(parseDays('Sat – Mon'), [6, 0, 1])
  assert.deepEqual(parseDays('Daily'), [0, 1, 2, 3, 4, 5, 6])
  assert.deepEqual(parseDays('Someday'), [])
})

test('statusAt says whether a facility is open and when that changes', () => {
  const office = weekOf([
    ['Mon – Sat', '8:30 AM – 5:30 PM'],
    ['Sunday', 'Closed'],
  ])
  assert.deepEqual(statusAt(office, 1, 600), { open: true, until: 1050 })
  assert.equal(statusText(statusAt(office, 1, 600)), 'Open now until 5:30 PM')
  assert.equal(statusText(statusAt(office, 1, 400)), 'Closed now. Opens today at 8:30 AM')
  assert.equal(statusText(statusAt(office, 5, 1100)), 'Closed now. Opens tomorrow at 8:30 AM')
  assert.equal(statusText(statusAt(office, 6, 1100)), 'Closed now. Opens Monday at 8:30 AM')
  assert.equal(statusText(statusAt(Array(7).fill(null), 2, 600)), 'Closed')
  assert.equal(formatTime(0), '12:00 AM')
})

test('only a facility that says so lists its garages under parking too: Escondido and Valley Center', () => {
  assert.deepEqual(facilityInventory('escondido').parkingGarages, ['15x40', '15x44', '15x45'])
  assert.deepEqual(facilityInventory('valley-center').parkingGarages, ['12x25', '12x35', '12x50'])
  assert.deepEqual(facilityInventory('temecula').parkingGarages, [])
})

test('openNow says Open now with the office, Gate open now with only the gate, else Closed now', () => {
  const office = weekOf([
    ['Mon – Fri', '9:00 AM – 5:30 PM'],
    ['Sat – Sun', 'Closed'],
  ])
  const gate = weekOf([['Daily', '6:00 AM – 10:00 PM']])
  const at = (day, minutes) => openNow(statusAt(office, day, minutes), statusAt(gate, day, minutes))
  // Arrange: Monday 10 AM, Monday 7 PM, Monday 11 PM, Sunday noon. Assert:
  assert.deepEqual(at(1, 600), { text: 'Open now', open: true })
  assert.deepEqual(at(1, 1140), { text: 'Gate open now', open: true })
  assert.deepEqual(at(1, 1380), { text: 'Closed now', open: false })
  assert.deepEqual(at(0, 720), { text: 'Gate open now', open: true })
})

test('the gate hours of every facility can be read, so each page can say Open now', () => {
  for (const l of locations) {
    assert.ok(gateWeek(l.access).every(Boolean), `${l.slug}: gate hours "${l.access}" could not be read`)
    assert.ok(weekOf(l.office).some(Boolean), `${l.slug}: office hours could not be read`)
  }
})

test('openingHoursSpec groups days that share the same hours', () => {
  const spec = openingHoursSpec(
    weekOf([
      ['Mon – Fri', '9:00 AM – 5:00 PM'],
      ['Saturday', '9:00 AM – 1:00 PM'],
    ]),
  )
  assert.equal(spec.length, 2)
  assert.deepEqual(spec[0].dayOfWeek, ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'])
  assert.equal(spec[0].opens, '09:00')
  assert.equal(spec[1].closes, '13:00')
})

test('facilitySchema describes a facility with its address, hours and lowest price', () => {
  const l = locations[0]
  const schema = facilitySchema({ site: SITE, brand, location: l, stock: facilityInventory(l.slug), image: '/img/a.jpg' })
  assert.equal(schema['@type'], 'SelfStorage')
  assert.equal(schema.url, `${SITE}${l.url}`)
  assert.equal(schema.address.postalCode, l.zip)
  assert.match(schema.telephone, /^\+1\d{10}$/)
  assert.equal(schema.image, `${SITE}/img/a.jpg`)
  assert.match(schema.priceRange, /^From \$\d+ a month$/)
  assert.ok(schema.openingHoursSpecification.length > 0)
})

test('facilitySchema never marks up a rating: the ratings on the page are gathered by Google, not by us', () => {
  const l = { ...locations[0], rating: { value: '4.8', count: 120, source: 'Google', url: 'https://maps.google.com/' } }
  const schema = facilitySchema({ site: SITE, brand, location: l, stock: facilityInventory(l.slug) })
  assert.equal(schema.aggregateRating, undefined)
  assert.equal(schema.review, undefined)
})

test('review data: real Google figures for every facility, and only 4 and 5 star reviews are quoted', () => {
  assert.equal(MIN_STARS, 4)
  assert.match(REVIEWS_READ, /^\d{4}-\d{2}-\d{2}$/)
  for (const l of locations) {
    const entry = googleReviews[l.slug]
    assert.ok(entry, `${l.slug} has an entry`)
    assert.ok(entry.value >= 1 && entry.value <= 5 && Number.isInteger(Math.round(entry.value * 10)), `${l.slug}: a rating to one decimal`)
    assert.ok(Number.isInteger(entry.count) && entry.count >= entry.quotes.length, `${l.slug}: a count of reviews`)
    assert.match(entry.url, /^https:\/\/maps\.google\.com\/maps\?cid=\d+$/, `${l.slug}: links to its Google listing`)
    for (const quote of entry.quotes) {
      assert.ok(quote.stars >= MIN_STARS && quote.stars <= 5, `${l.slug}: ${quote.name} is a 4 or 5 star review`)
      assert.match(quote.date, /^\d{4}-(0[1-9]|1[0-2])$/)
      assert.ok(quote.text.length >= 40 && quote.text.length <= 420, `${l.slug}: ${quote.name} is a short quote`)
      assert.match(quote.name, /^\p{Lu}[\p{L}'-]*( \p{Lu}\.)?$/u, `${l.slug}: "${quote.name}" is a first name and at most a last initial`)
    }
  }
  assert.deepEqual(Object.keys(googleReviews).sort(), locations.map((l) => l.slug).sort(), 'no entry for a facility that does not exist')
})

test('a review under 4 stars is never quoted, and the rating is never worked out from the quotes', () => {
  const data = {
    a: {
      value: 3.9,
      count: 40,
      url: 'https://maps.google.com/maps?cid=1',
      quotes: [
        { name: 'Ana B.', stars: 5, date: '2026-01', text: 'Older and good.' },
        { name: 'Cy D.', stars: 3, date: '2026-05', text: 'Fine.' },
        { name: 'Eli F.', stars: 4, date: '2026-03', text: 'Newer and good.' },
        { name: 'Gia H.', stars: 1, date: '2026-06', text: 'Bad.' },
      ],
    },
    b: { value: 4.6, count: 0, url: '', quotes: [] },
  }
  assert.deepEqual(quotesFor('a', data).map((q) => q.name), ['Eli F.', 'Ana B.'])
  assert.equal(quotesFor('a', data)[0].date, 'March 2026')
  assert.deepEqual(ratingFor('a', data), { value: '3.9', count: 40, source: 'Google', url: 'https://maps.google.com/maps?cid=1' })
  assert.equal(ratingFor('b', data), null, 'no rating without reviews')
  assert.equal(ratingFor('nowhere', data), null)
  assert.deepEqual(quotesFor('nowhere', data), [])
  assert.deepEqual(reviewSummary(data), { count: 40, lowest: '3.9', facilities: 1 })
  assert.equal(reviewSummary({}), null)
  assert.equal(monthYear('2026-12'), 'December 2026')
  const home = homeQuotes([{ slug: 'b', city: 'B', url: '/b/' }, { slug: 'a', city: 'A', url: '/a/' }], 3, data)
  assert.deepEqual(home.map((q) => [q.city, q.name]), [['A', 'Eli F.']])
})

test('organization, breadcrumb and FAQ schema are built from what they are given', () => {
  const org = organizationSchema({ site: SITE, brand, locations })
  assert.equal(org.url, `${SITE}/`)
  assert.match(org.telephone, /^\+1\d{10}$/)
  const crumbs = breadcrumbSchema({ site: SITE, trail: [['Home', '/'], ['FAQ', '/faq/']] })
  assert.deepEqual(crumbs.itemListElement[1], { '@type': 'ListItem', position: 2, name: 'FAQ', item: `${SITE}/faq/` })
  const faq = faqSchema({ items: [{ question: 'Q?', answer: 'A.' }] })
  assert.deepEqual(faq.mainEntity[0], { '@type': 'Question', name: 'Q?', acceptedAnswer: { '@type': 'Answer', text: 'A.' } })
})

test('facilityQuestions answers from the facility’s own hours and prices', () => {
  for (const l of locations) {
    const stock = facilityInventory(l.slug)
    const items = facilityQuestions(l, stock)
    assert.ok(items.length >= 4, `${l.slug} has too few questions`)
    for (const { question, answer } of items) {
      assert.ok(question.endsWith('?'), `${l.slug}: "${question}" is not a question`)
      assert.ok(answer.length > 20, `${l.slug}: "${question}" has no real answer`)
      assert.doesNotMatch(answer, /undefined|null|NaN/, `${l.slug}: "${question}" has a hole in its answer`)
    }
    assert.ok(items[0].answer.includes(l.access.replace('Daily ', '')), `${l.slug}: the hours answer leaves out the gate hours`)
    const cost = items.find((i) => i.question.startsWith('How much'))
    assert.ok(cost.answer.includes(money(stock.from)), `${l.slug}: the cost answer leaves out the lowest price`)
  }
})

test('a facility with no vehicle space says so instead of quoting a length', () => {
  const l = locations[0]
  const stock = facilityInventory('units-only', { 'units-only': { units: sample.facility.units, garages: [], spaces: [] } })
  const items = facilityQuestions(l, stock)
  assert.ok(items.some((i) => i.question.startsWith('Can I park')))
  assert.ok(!items.some((i) => i.question.startsWith('How long')))
})

test('every legal page has an address, a title and a description', () => {
  const slugs = legalPages.map((p) => p.slug)
  assert.equal(new Set(slugs).size, slugs.length, 'no two legal pages share an address')
  for (const p of legalPages) {
    assert.match(p.slug, /^[a-z0-9-]+$/)
    assert.ok(p.title && p.description.length >= 40, `${p.slug} needs a title and a description`)
  }
  for (const slug of ['privacy-policy', 'terms-of-use', 'rules-regulations', 'sms-terms', 'accessibility-statement']) {
    assert.ok(slugs.includes(slug), `${slug} is missing`)
  }
})

test('a price is shown exactly: whole dollars plain, cents to the cent', () => {
  assert.equal(money(79), '$79')
  assert.equal(money(64.5), '$64.50')
  assert.equal(money(101.5), '$101.50')
  assert.equal(money(1100), '$1,100')
})
