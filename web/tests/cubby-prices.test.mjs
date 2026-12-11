// The live unit list on a facility page (src/lib/cubbyUnits.js, drawn by
// src/scripts/live-units.js): Cubby's "price" is the first month (rent plus the one-time
// fee), so the list prints the rent to the cent, the fee on its own line, and NO price
// for anything it cannot prove.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { ADMIN_FEE } from '../src/data/brand.js'
import { dollars, isUnitId, liveRows, provePrice, rentHref } from '../src/lib/cubbyUnits.js'

const FEE = ADMIN_FEE * 100

// A pricing group as Cubby's storefront API sends it (only the fields the list reads).
const group = ({ rate, price, strike = null, pct = null, months = null, ...rest }) => ({
  extId: 'pg_Test0001',
  name: "5' x 5' Storage - Interior, Lower",
  width: 5,
  depth: 5,
  parking: false,
  occupied: false,
  bookingOption: 'RENT',
  currency: 'USD',
  marketingBillingCycle: 'MONTHLY',
  allowedBillingCycles: [{ billingCycle: 'MONTHLY', rate }],
  price,
  strikethroughPrice: strike,
  priceDescription: months ? `for ${months} ${months === 1 ? 'month' : 'months'}` : null,
  discountPrograms: pct
    ? [{ type: 'PERIODIC', applicationMethod: 'PERCENT_DEDUCTED', applicationPercentage: String(pct), discountedMonths: months }]
    : [],
  ...rest,
})
const prove = (g, fee = FEE) => provePrice(g, fee)

test('dollars are exact: whole dollars plain, cents always to the cent', () => {
  assert.equal(dollars(7900), '$79')
  assert.equal(dollars(6450), '$64.50')
  assert.equal(dollars(16975), '$169.75')
  assert.equal(dollars(3360), '$33.60')
  assert.equal(dollars(110000), '$1,100')
  assert.equal(dollars(2500), '$25')
})

test('the rent is the price; the fee is never folded in', () => {
  assert.deepEqual(prove(group({ rate: 7900, price: 10400 })), { rent: 7900, promo: null, months: null })
  assert.deepEqual(prove(group({ rate: 6450, price: 8950 })), { rent: 6450, promo: null, months: null }, 'cents are kept, not withheld')
})

test('a promotion shows the discounted rent, the regular rent, and how long it lasts', () => {
  assert.deepEqual(prove(group({ rate: 18400, price: 11700, strike: 20900, pct: 50, months: 2 })), { rent: 18400, promo: 9200, months: 2 })
  assert.deepEqual(prove(group({ rate: 15000, price: 8500, strike: 17500, pct: 60, months: 3 })), { rent: 15000, promo: 6000, months: 3 })
  assert.deepEqual(prove(group({ rate: 28950, price: 16975, strike: 31450, pct: 50, months: 1 })), { rent: 28950, promo: 14475, months: 1 })
})

test('if Cubby stops folding the fee in, the figures are still proved', () => {
  assert.deepEqual(prove(group({ rate: 7900, price: 7900 })), { rent: 7900, promo: null, months: null })
  assert.deepEqual(prove(group({ rate: 18400, price: 9200, strike: 18400, pct: 50, months: 2 })), { rent: 18400, promo: 9200, months: 2 })
})

test('anything that cannot be proved has no price at all, never a wrong one', () => {
  const cases = {
    'a different fee': group({ rate: 7900, price: 10900 }),
    'a price below the rent with no promotion': group({ rate: 7900, price: 7000 }),
    'a promotion with no discount program': group({ rate: 28950, price: 16975, strike: 31450 }),
    'a promotion that is not what its program gives': group({ rate: 28950, price: 17975, strike: 31450, pct: 50, months: 1 }),
    'a discount taken as an amount': group({
      rate: 28950, price: 16975, strike: 31450,
      discountPrograms: [{ type: 'PERIODIC', applicationMethod: 'AMOUNT_DEDUCTED', applicationAmount: 14475, discountedMonths: 1 }],
    }),
    'a struck price that is not the rent': group({ rate: 28950, price: 16975, strike: 40000, pct: 50, months: 1 }),
    'billing that is not monthly': group({ rate: 7900, price: 10400, marketingBillingCycle: 'WEEKLY' }),
    'two monthly rates': group({ rate: 7900, price: 10400, allowedBillingCycles: [{ billingCycle: 'MONTHLY', rate: 7900 }, { billingCycle: 'MONTHLY', rate: 6900 }] }),
    'no rate': group({ rate: 7900, price: 10400, allowedBillingCycles: [] }),
    'a rate that is not whole cents': group({ rate: 79.5, price: 10400 }),
    'another currency': group({ rate: 7900, price: 10400, currency: 'CAD' }),
    'a price that is not a number': group({ rate: 7900, price: '104.00' }),
  }
  for (const [name, g] of Object.entries(cases)) assert.equal(prove(g), null, name)
  assert.equal(prove(group({ rate: 7900, price: 10400 }), null), null, 'without our fee there is nothing to prove against')
})

// Every rent, price and discount Cubby's storefront sent for the five facilities on
// 12/11/2026 (one row per distinct combination; no names, counts or availability):
// [rent, Cubby's price, struck price, discount %, discount months], in cents.
const LIVE = [
  [5400, 7900, null, null, null],
  [5900, 8400, null, null, null],
  [6450, 8950, null, null, null],
  [6900, 9400, null, null, null],
  [7600, 6300, 10100, 50, 2],
  [7900, 10400, null, null, null],
  [8400, 5860, 10900, 60, 3],
  [8400, 10900, null, null, null],
  [8950, 6080, 11450, 60, 3],
  [9400, 6260, 11900, 60, 3],
  [10150, 6560, 12650, 60, 3],
  [11400, 7060, 13900, 60, 3],
  [11400, 13900, null, null, null],
  [11900, 14400, null, null, null],
  [12300, 14800, null, null, null],
  [12400, 14900, null, null, null],
  [12950, 8975, 15450, 50, 2],
  [13100, 15600, null, null, null],
  [13400, 15900, null, null, null],
  [13900, 9450, 16400, 50, 1],
  [13900, 16400, null, null, null],
  [13950, 16450, null, null, null],
  [14400, 8260, 16900, 60, 3],
  [14400, 16900, null, null, null],
  [15400, 8660, 17900, 60, 3],
  [15950, 18450, null, null, null],
  [16400, 10700, 18900, 50, 2],
  [16900, 19400, null, null, null],
  [17900, 9660, 20400, 60, 3],
  [17900, 20400, null, null, null],
  [18400, 9860, 20900, 60, 3],
  [18400, 11700, 20900, 50, 2],
  [18900, 21400, null, null, null],
  [18950, 11975, 21450, 50, 2],
  [19400, 12200, 21900, 50, 2],
  [19900, 22400, null, null, null],
  [19950, 22450, null, null, null],
  [21900, 24400, null, null, null],
  [22900, 25400, null, null, null],
  [23900, 26400, null, null, null],
  [28950, 16975, 31450, 50, 1],
  [29900, 32400, null, null, null],
  [30950, 17975, 33450, 50, 1],
  [31900, 34400, null, null, null],
  [37900, 40400, null, null, null],
  [49950, 52450, null, null, null],
  [52900, 55400, null, null, null],
  [110000, 112500, null, null, null],
]

test('every price Cubby sent on 12/11/2026 is proved and shown to the cent', () => {
  for (const [rate, price, strike, pct, months] of LIVE) {
    assert.equal((strike ?? price) - rate, FEE, `rent ${rate}: Cubby's price is the rent plus the fee`)
    const p = prove(group({ rate, price, strike, pct, months }))
    if (strike === null) assert.deepEqual(p, { rent: rate, promo: null, months: null }, `rent ${rate}`)
    else assert.deepEqual(p, { rent: rate, promo: price - FEE, months }, `promotion on ${rate}`)
  }
})

test('the list: each unit type once, units and parking apart, smallest first, nothing taken', () => {
  const data = {
    collections: [
      {
        name: 'All',
        pricingGroups: [
          group({ extId: 'pg_Big00001', name: "10' x 20' Storage - Drive-up", width: 10, depth: 20, rate: 21900, price: 24400 }),
          group({ extId: 'pg_Small001', rate: 7900, price: 10400, displayedUnitsLeft: 2 }),
          group({ extId: 'pg_Park0001', name: "12' x 40' Parking - Asphalt, Pull-thru", width: 12, depth: 40, parking: true, rate: 28900, price: 31400 }),
          group({ extId: 'pg_Taken001', occupied: true, rate: 7900, price: 10400 }),
          group({ extId: 'pg_Odd00001', name: "5' x 10' Storage - Interior, Upper", width: 5, depth: 10, rate: 7900, price: 10900 }),
        ],
      },
      { name: 'Small', pricingGroups: [group({ extId: 'pg_Small001', rate: 7900, price: 10400 })] },
    ],
  }
  const { units, spaces, withheld } = liveRows(data, FEE)
  assert.deepEqual(units.map((r) => r.id), ['pg_Small001', 'pg_Odd00001', 'pg_Big00001'])
  assert.deepEqual(spaces.map((r) => r.id), ['pg_Park0001'])
  assert.deepEqual(withheld.map((r) => r.id), ['pg_Odd00001'])
  assert.equal(units[0].size, "5' × 5'")
  assert.equal(units[0].detail, 'Indoor, ground floor')
  assert.equal(units[0].fewLeft, true)
  assert.equal(units[1].detail, 'Indoor, upstairs')
  assert.equal(spaces[0].size, '40 ft')
  assert.equal(spaces[0].detail, "12' wide · Paved, pull-through")
  assert.equal(units[2].fewLeft, false)
})

test('Rent goes to our checkout with the unit, and only an id shaped like Cubby\'s is passed on', () => {
  assert.equal(rentHref('pg_Lws5kVNW5Sz'), '/checkout/?unit=pg_Lws5kVNW5Sz')
  assert.ok(isUnitId('pg_Lws5kVNW5Sz'))
  for (const bad of ['', 'pg_', 'Lws5kVNW5Sz', 'pg_abc"><script>', 'pg_a b c d', null, undefined, 42]) assert.ok(!isUnitId(bad), String(bad))
  // The checkout page checks the id with the same pattern, written out in its inline script.
  const page = readFileSync(new URL('../src/pages/checkout.astro', import.meta.url), 'utf8')
  assert.ok(page.includes('/^pg_[A-Za-z0-9]{4,40}$/.test(unit)'))
})

test('the list prints with textContent only, and never Cubby\'s first-month price', () => {
  const script = readFileSync(new URL('../src/scripts/live-units.js', import.meta.url), 'utf8')
  assert.doesNotMatch(script, /innerHTML|insertAdjacentHTML|outerHTML/)
  // It reads Cubby's answer only through liveRows, so only proved figures reach the page.
  assert.match(script, /liveRows\(/)
  assert.doesNotMatch(script, /pricingGroups|strikethroughPrice|allowedBillingCycles/)
})
