// "Find a unit that fits" on the self-storage page (src/lib/unitFit.js): every answer is
// one of the facility's own units, the smallest one big enough, and nothing is made up.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { unitFitData } from '../src/lib/inventory.js'
import { locations } from '../src/lib/site.js'
import { NEEDS, answerFor, fitLabel, lanePart, needFor, summaryFor } from '../src/lib/unitFit.js'

const unit = (w, d, rent, extra = {}) => ({ w, d, rent, promo: null, months: null, special: null, id: null, ...extra })
const facility = (city, units, live = false) => ({ slug: city.toLowerCase(), city, url: `/locations/${city.toLowerCase()}/`, live, units })

test('the closest fit is the smallest unit at least as big, the cheaper where two are the same size', () => {
  const f = facility('A', [unit(5, 5, 79), unit(10, 10, 189), unit(10, 10, 179), unit(10, 20, 349)])
  const answer = answerFor(f, needFor('5x10'))
  assert.equal(answer.fits, true)
  assert.deepEqual([answer.unit.w, answer.unit.d, answer.unit.rent], [10, 10, 179])
  assert.equal(answer.text, "A 10' × 10' unit, from $179 a month.")
  assert.equal(answer.area, 100)
})

test('a live special reads as its first rent, how long, then the regular rent', () => {
  const f = facility('B', [unit(10, 10, 101.5, { promo: 40.6, months: 3, special: 'First 3 Months 60% Off New Tenants Only', id: 'pg_Abcd1234' })], true)
  const answer = answerFor(f, needFor('10x10'))
  assert.equal(answer.text, "A 10' × 10' unit, $40.60 a month for 3 months, then $101.50.")
  assert.equal(answer.unit.special, 'First 3 Months 60% Off New Tenants Only')
})

test('nothing big enough says so, with the largest unit; a parking-only facility says what it is', () => {
  const small = answerFor(facility('C', [unit(5, 5, 79), unit(8, 10, 114)]), needFor('10x30'))
  assert.equal(small.fits, false)
  assert.equal(small.text, "Nothing this big here. The largest unit is 8' × 10'.")
  assert.equal(small.area, 80)
  const parking = answerFor(facility('D', []), needFor('10x10'))
  assert.equal(parking.fits, false)
  assert.match(parking.text, /vehicle parking/)
})

test('the fit tag says exact, the square feet to spare or short, and parking only', () => {
  const f = facility('E', [unit(10, 10, 179), unit(10, 15, 199), unit(8, 10, 114)])
  assert.equal(fitLabel(answerFor(f, needFor('10x10')), needFor('10x10')), 'Exact fit')
  assert.equal(fitLabel(answerFor(f, needFor('5x10')), needFor('5x10')), '30 sq ft to spare')
  assert.equal(fitLabel(answerFor(f, needFor('10x20')), needFor('10x20')), '50 sq ft short')
  assert.equal(fitLabel(answerFor(facility('F', []), needFor('10x10')), needFor('10x10')), 'Vehicle parking only')
})

test('the summary names where the closest fit is, and an exact fit as exact', () => {
  const list = [facility('Escondido', [unit(10, 10, 179)]), facility('Temecula', [unit(10, 15, 199)]), facility('Murrieta', [])]
  assert.equal(summaryFor(list, needFor('10x10')), "A 10' × 10' unit is an exact fit, in Escondido.")
  assert.equal(summaryFor(list, needFor('5x10')), 'The closest fit is in Escondido.')
  assert.match(summaryFor(list, needFor('10x30')), /No facility has a unit this big/)
})

test('the lane is to scale and never runs past its end', () => {
  assert.equal(lanePart(150), '50%')
  assert.equal(lanePart(600), '100%')
  assert.equal(needFor('nonsense').id, '10x10', 'an unknown size falls back to the default')
  assert.deepEqual(
    NEEDS.map((n) => n.id),
    ['5x5', '5x10', '10x10', '10x15', '10x20', '10x30'],
  )
})

test('the snapshot gives each facility its own storage units, never its vehicle garages', () => {
  const data = unitFitData(locations)
  assert.equal(data.length, locations.length)
  for (const f of data) {
    assert.equal(f.live, false)
    for (const u of f.units) assert.ok(u.w > 0 && u.d > 0 && u.rent > 0 && u.id === null && u.special === null, `${f.slug} ${u.w}x${u.d}`)
  }
  assert.ok(data.some((f) => f.units.length === 0), 'a parking-only facility has no units here')
})
