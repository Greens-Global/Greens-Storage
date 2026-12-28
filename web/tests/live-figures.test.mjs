// The "from" prices outside a facility's own price list (src/lib/liveFigures.js and the words
// around them in src/lib/priceLines.js): always the lowest rent open to rent right now, and no
// price at all where Cubby has none. 12/28/2026: they were read from a saved list and showed
// prices nobody could rent at.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ADMIN_FEE } from '../src/data/brand.js'
import { answerFor, fitLabel, summaryFor } from '../src/lib/fit.js'
import { fitData, mapPrices, unitFitData } from '../src/lib/inventory.js'
import { closestSpace, liveFigures, lowestAcross } from '../src/lib/liveFigures.js'
import { costWords, facilityLine, groupOption, priceLines } from '../src/lib/priceLines.js'
import { locations } from '../src/lib/site.js'
import { answerFor as unitAnswer, fitLabel as unitLabel, needFor } from '../src/lib/unitFit.js'

const FEE = ADMIN_FEE * 100
let made = 0
// One pricing group as Cubby sends it, with a rent in cents.
const group = (width, depth, rate, more = {}) => ({
  extId: `pg_Figure${String(++made).padStart(3, '0')}`,
  name: `${width}' x ${depth}' ${more.parking ? 'Parking' : 'Storage'} - ${more.kind ?? 'Drive-Up'}`,
  width,
  depth,
  parking: more.parking === true,
  occupied: more.occupied === true,
  bookingOption: 'RENT',
  currency: 'USD',
  marketingBillingCycle: 'MONTHLY',
  allowedBillingCycles: [{ billingCycle: 'MONTHLY', rate }],
  price: more.price ?? rate + FEE,
  strikethroughPrice: null,
  discountPrograms: [],
  features: more.features ?? [],
})
const parking = (depth, rate, more = {}) => group(12, depth, rate, { parking: true, kind: 'Gravel, Drive-In', ...more })
const answer = (...groups) => ({ collections: [{ name: 'All', pricingGroups: groups }] })

const figures = liveFigures(
  answer(
    group(5, 5, 7900, { kind: 'Interior, Lower', features: ['Climate controlled', 'Not drive-up'] }),
    group(8, 12, 14400, { features: ['Drive-up', 'Not climate controlled'] }),
    group(15, 40, 110000, { features: ['Drive-up'] }),
    parking(18, 6900, { occupied: true }),
    parking(20, 5000, { price: 9999 }),
    parking(30, 30950),
    parking(38, 28950),
    parking(35, 22900, { kind: 'Gravel, Covered' }),
  ),
  FEE,
  ['15x40', '15x45'],
)

test('each kind has the lowest rent open to rent: never a taken space or a price that cannot be proved', () => {
  const { rates } = figures
  assert.equal(rates.units, 7900)
  assert.equal(rates.garages, 110000)
  assert.equal(rates.open, 28950)
  assert.equal(rates.covered, 22900)
  assert.equal(rates.spaces, 22900)
  assert.equal(rates.vehicles, 22900)
  assert.equal(rates['drive-up'], 14400, '"Not drive-up" is not drive-up')
  assert.equal(rates['climate-controlled'], 7900, '"Not climate controlled" is not climate controlled')
})

test('each size group has its own lowest rent, a full group has none, and garages are extra large units', () => {
  const { rates } = figures
  assert.equal(rates['units-small'], 7900)
  assert.equal(rates['units-medium'], 14400)
  assert.equal(rates['units-extra-large'], 110000)
  assert.equal(rates['spaces-medium'], 30950)
  assert.equal(rates['spaces-large'], 22900)
  assert.equal(rates['spaces-small'], null)
  assert.equal(rates['units-large'], undefined)
})

// A space whose price could not be proved can still be rented: it has no price, and nothing
// says it is full.
test('a space open to rent with a price that cannot be proved is never called full', () => {
  assert.deepEqual(figures.unpriced, ['spaces-small'])
  assert.deepEqual(lowestAcross([figures], 'spaces-small'), { rent: null, full: false })
  const only = liveFigures(answer(parking(20, 5000, { price: 9999 })), FEE)
  const facility = { city: 'East', live: true, ...only.fit }
  assert.equal(answerFor(facility, 20).text, 'A 20 ft open space.')
  assert.equal(fitLabel(answerFor(facility, 20), 20), 'Exact fit')
  assert.deepEqual(closestSpace([only], 20), { space: null, full: false })
  assert.deepEqual(closestSpace([only], 30), { space: null, full: true })
  // Of two the same length, the one with a price is the answer.
  const both = liveFigures(answer(parking(20, 5000, { price: 9999 }), parking(20, 9400)), FEE)
  assert.equal(answerFor({ city: 'East', live: true, ...both.fit }, 20).text, 'A 20 ft open space, from $94 a month.')
})

test('a facility with nothing open, or an answer in another shape, has no price and no error', () => {
  for (const data of [{}, null, answer(parking(20, 5000, { occupied: true }))]) {
    const { rates, fit } = liveFigures(data, FEE, ['15x40'])
    assert.ok(Object.values(rates).every((rate) => rate === null))
    assert.deepEqual(fit, { spaces: [], garages: [] })
  }
})

test('across facilities the lowest wins, and "full" is only said when every one of them answered', () => {
  const other = liveFigures(answer(parking(30, 16400)), FEE)
  assert.deepEqual(lowestAcross([figures, other], 'open'), { rent: 16400, full: false })
  assert.deepEqual(lowestAcross([figures, other], 'units-large'), { rent: null, full: true })
  assert.deepEqual(lowestAcross([figures, null], 'units-large'), { rent: null, full: false })
  assert.deepEqual(lowestAcross([], 'open'), { rent: null, full: false })
  assert.deepEqual(closestSpace([figures, null, other], 28), { space: { length: 30, from: 164 }, full: false })
  assert.deepEqual(closestSpace([figures, other], 36), { space: { length: 38, from: 289.5 }, full: false })
  assert.deepEqual(closestSpace([figures, other], 45), { space: null, full: true })
  assert.deepEqual(closestSpace([figures, null], 45), { space: null, full: false })
})

test('the line at the top of a facility page names only what is open to rent', () => {
  assert.equal(facilityLine({ units: '$79', vehicles: '$289.50' }), 'Storage units from $79 a month. Vehicle parking from $289.50.')
  assert.equal(facilityLine({ units: null, vehicles: '$134' }), 'Vehicle parking from $134 a month.')
  assert.equal(facilityLine({ units: '$54', vehicles: '$499.50', garagesOnly: true }), 'Storage units from $54 a month. Enclosed RV garages from $499.50.')
  assert.equal(facilityLine({ units: null, vehicles: null }), '')
})

test('the cost answer and the request form read the same way', () => {
  assert.equal(costWords({ units: '$79', spaces: '$289.50', garages: '$1,100' }), 'storage units start at $79 a month, vehicle parking starts at $289.50 a month and enclosed garages start at $1,100 a month')
  assert.equal(costWords({}), '')
  assert.equal(groupOption('Small space, 15 to 20 ft', '$84'), 'Small space, 15 to 20 ft (from $84 a month)')
  assert.equal(groupOption('Small space, 15 to 20 ft', null), 'Small space, 15 to 20 ft', 'a full size stays in the list, with no price')
})

test('the fit finder answers from the spaces open to rent, and says so when there are none', () => {
  const live = { city: 'North', live: true, ...figures.fit }
  assert.equal(answerFor(live, 30).text, 'A 30 ft open space, from $309.50 a month. Covered, from $229. An enclosed 15×40 garage, from $1,100.')
  assert.equal(answerFor(live, 50).text, 'Nothing this long is available right now. The longest is 40 ft.')
  const full = { city: 'South', live: true, spaces: [], garages: [] }
  assert.equal(answerFor(full, 30).text, 'Nothing is available here right now.')
  assert.equal(fitLabel(answerFor(full, 30), 30), 'Full right now')
  assert.equal(summaryFor([full], 30), 'No facility has a space available right now. Call us and we will help you find one.')
  const unanswered = { city: 'West', spaces: [[50, 0, null]], garages: [] }
  assert.equal(summaryFor([live, unanswered], 60), 'No facility has a space this long. The longest is 50 ft, in West.', 'a saved length is not "available right now"')
})

test('the unit finder says a facility is full, and never that it is only vehicle parking', () => {
  const full = { city: 'South', live: true, full: true, units: [] }
  const need = needFor('10x10')
  assert.equal(unitAnswer(full, need).text, 'No storage unit is available here right now.')
  assert.equal(unitLabel(unitAnswer(full, need), need), 'Full right now')
  assert.equal(unitLabel(unitAnswer({ city: 'East', live: true, units: [] }, need), need), 'Vehicle parking only')
})

// With a Cubby key the pages are printed with no saved price in them, in words or in data.
test('without its prices the saved list still says what a facility has, and never a price', () => {
  const [escondido] = fitData(locations, undefined, { priced: false })
  assert.equal(answerFor(escondido, 30).text, 'A 30 ft open space. An enclosed 15×40 garage.')
  assert.deepEqual(answerFor(escondido, 30).options.map((o) => o.price), ['', ''])
  const [units] = unitFitData(locations, undefined, { priced: false })
  assert.equal(unitAnswer(units, needFor('10x10')).text, "A 10' × 10' unit.")
  for (const l of locations) {
    const prices = mapPrices(l.slug, undefined, { priced: false })
    assert.ok(prices.lines.length > 0)
    assert.doesNotMatch(JSON.stringify(prices), /\$/, l.slug)
  }
  assert.deepEqual(priceLines({ hasUnits: true, hasVehicles: true, vehicleLabel: 'Vehicle parking', longest: 50 }), ['Storage units', 'Vehicle parking, up to 50 ft'])
})
