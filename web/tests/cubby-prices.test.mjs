// The price check on Cubby's live unit list (cubbyPriceFix in src/lib/cubby.js): Cubby's
// "price" is the first month (rent plus the one-time fee) printed as "/ month", so the
// page shows the rent, the fee on its own line, and NO price for anything it cannot prove.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { ADMIN_FEE } from '../src/data/brand.js'
import { cubbyPriceFix } from '../src/lib/cubby.js'

const FEE = ADMIN_FEE * 100
const FEE_WORDS = '+ One-Time $25.00 Administrative Fee'
const fix = (groups, fee = FEE) => cubbyPriceFix(undefined, fee)(structuredClone(groups))

// A pricing group as Cubby's storefront API sends it (only the fields the check reads).
const group = ({ rate, price, strike = null, pct = null, months = null, ...rest }) => ({
  name: 'Unit',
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
const shown = (g) => ({ price: g.price, strike: g.strikethroughPrice, line: g.priceDescription })
const HIDDEN = { price: null, strike: null, line: null }

test('the rent is the price and the fee is its own line', () => {
  const [g] = fix([group({ rate: 7900, price: 10400 })])
  assert.deepEqual(shown(g), { price: 7900, strike: null, line: FEE_WORDS })
})

test('a promotion shows the discounted rent, the regular rent struck, and how long it lasts', () => {
  const [half, sixty] = fix([
    group({ rate: 18400, price: 11700, strike: 20900, pct: 50, months: 2 }),
    group({ rate: 15000, price: 8500, strike: 17500, pct: 60, months: 3 }),
  ])
  assert.deepEqual(shown(half), { price: 9200, strike: 18400, line: `for 2 months ${FEE_WORDS}` })
  assert.deepEqual(shown(sixty), { price: 6000, strike: 15000, line: `for 3 months ${FEE_WORDS}` })
})

test('if Cubby stops folding the fee in, the figures are kept and still proved', () => {
  const [plain, promo] = fix([
    group({ rate: 7900, price: 7900 }),
    group({ rate: 18400, price: 9200, strike: 18400, pct: 50, months: 2 }),
  ])
  assert.deepEqual(shown(plain), { price: 7900, strike: null, line: FEE_WORDS })
  assert.deepEqual(shown(promo), { price: 9200, strike: 18400, line: `for 2 months ${FEE_WORDS}` })
})

test('anything that cannot be proved shows no price at all, never a wrong one', () => {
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
    // Proved, but Cubby's card would print $64.50 as "$65" and $144.75 as "$145".
    'a rent with cents': group({ rate: 6450, price: 8950 }),
    'a promotion with cents': group({ rate: 28950, price: 16975, strike: 31450, pct: 50, months: 1 }),
    'a regular rent with cents under a whole-dollar promotion': group({ rate: 18450, price: 11725, strike: 20950, pct: 50, months: 2 }),
    'a price that is not a number': group({ rate: 7900, price: '104.00' }),
  }
  for (const [name, g] of Object.entries(cases)) assert.deepEqual(shown(fix([g])[0]), HIDDEN, name)
  // Without the fee the check has nothing to prove against: every price is withheld.
  assert.deepEqual(shown(fix([group({ rate: 7900, price: 10400 })], null)[0]), HIDDEN)
})

test('a group is corrected once, however often the answer is read', () => {
  const walk = cubbyPriceFix(undefined, FEE)
  const data = { collections: [{ pricingGroups: [group({ rate: 7900, price: 10400 })] }] }
  walk(data)
  walk(data)
  assert.equal(data.collections[0].pricingGroups[0].price, 7900)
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

test('every price Cubby sent on 12/11/2026 is proved; whole dollars are shown, cents withheld', () => {
  for (const [rate, price, strike, pct, months] of LIVE) {
    const [g] = fix([group({ rate, price, strike, pct, months })])
    const promo = strike === null ? null : price - FEE
    assert.equal((strike ?? price) - rate, FEE, `rent ${rate}: Cubby's price is the rent plus the fee`)
    if (rate % 100 || (promo !== null && promo % 100)) {
      assert.deepEqual(shown(g), HIDDEN, `rent ${rate} has cents`)
    } else if (strike === null) {
      assert.deepEqual(shown(g), { price: rate, strike: null, line: FEE_WORDS }, `rent ${rate}`)
    } else {
      assert.equal(g.strikethroughPrice, rate, `promotion on ${rate}`)
      assert.equal(g.price, (rate * (100 - pct)) / 100, `promotion on ${rate}`)
      assert.equal(g.priceDescription, `for ${months} ${months === 1 ? 'month' : 'months'} ${FEE_WORDS}`)
    }
  }
})

// A stand-in window: fetch answers from a table, and the page has an <html> to mark.
function fakeWindow(answers) {
  const attrs = {}
  const warnings = []
  const win = {
    document: { documentElement: { setAttribute: (k, v) => (attrs[k] = v) } },
    console: { warn: (...a) => warnings.push(a) },
    fetch: async (input, init = {}) => {
      const url = typeof input === 'string' ? input : input.url
      const answer = answers[`${(init.method || 'GET').toUpperCase()} ${url}`]
      if (!answer) return new Response('missing', { status: 404 })
      return new Response(typeof answer === 'string' ? answer : JSON.stringify(answer), { status: 200, headers: { 'content-type': 'application/json' } })
    },
  }
  cubbyPriceFix(win, FEE)
  return { win, attrs, warnings }
}
const API = 'https://api.cubbystorage.com/sf'

test("the facility list and the Rent options are corrected, and the page is marked checked", async () => {
  const list = { collections: [{ pricingGroups: [group({ rate: 7900, price: 10400 })] }] }
  const options = { variants: [group({ rate: 7900, price: 10400 })], lowestTier: null }
  const { win, attrs } = fakeWindow({
    [`GET ${API}/facilities/greens-storage-escondido`]: list,
    [`POST ${API}/price-options`]: options,
  })
  assert.equal(attrs['data-gs-prices'], undefined, 'nothing is marked before an answer is checked')
  const read = await (await win.fetch(`${API}/facilities/greens-storage-escondido`)).json()
  assert.equal(read.collections[0].pricingGroups[0].price, 7900)
  assert.equal(attrs['data-gs-prices'], 'checked')
  const opts = await (await win.fetch(`${API}/price-options`, { method: 'POST', body: '{}' })).json()
  assert.equal(opts.variants[0].price, 7900)
})

test('nothing sent to Cubby, the checkout and other addresses are left exactly as they are', async () => {
  const preview = { invoiceSummary: { total: 10400 }, pricingGroup: group({ rate: 7900, price: 10400 }) }
  const { win, attrs } = fakeWindow({
    [`POST ${API}/cart-preview`]: preview,
    [`POST ${API}/cart-options`]: preview,
    [`GET https://example.com/sf/facilities/x`]: preview,
    [`POST ${API}/facilities/greens-storage-escondido`]: preview,
  })
  for (const [method, url] of [
    ['POST', `${API}/cart-preview`],
    ['POST', `${API}/cart-options`],
    ['GET', 'https://example.com/sf/facilities/x'],
    ['POST', `${API}/facilities/greens-storage-escondido`],
  ]) {
    const body = await (await win.fetch(url, { method })).json()
    assert.deepEqual(body, preview, `${method} ${url}`)
  }
  assert.equal(attrs['data-gs-prices'], undefined)
})

test('an answer that cannot be read is passed on and the prices stay hidden', async () => {
  const { win, attrs } = fakeWindow({ [`GET ${API}/facilities/greens-storage-escondido`]: 'not json' })
  assert.equal(await (await win.fetch(`${API}/facilities/greens-storage-escondido`)).text(), 'not json')
  assert.equal(attrs['data-gs-prices'], undefined)
})

test('a unit with no provable price is reported in the console', async () => {
  const { win, warnings } = fakeWindow({
    [`GET ${API}/facilities/greens-storage-escondido`]: { collections: [{ pricingGroups: [group({ rate: 7900, price: 10900, name: '5x5' })] }] },
  })
  const body = await (await win.fetch(`${API}/facilities/greens-storage-escondido`)).json()
  assert.equal(body.collections[0].pricingGroups[0].price, null)
  assert.deepEqual(warnings.at(-1)[1], ['5x5 (not provable)'])
})

test('the page runs the check before Cubby loads, and hides prices until it has', () => {
  const base = readFileSync(new URL('../src/layouts/Base.astro', import.meta.url), 'utf8')
  const check = base.indexOf('cubbyPriceFix.toString()})(window, ${ADMIN_FEE * 100})')
  assert.ok(check > 0, 'the check is printed with our fee')
  assert.ok(check < base.indexOf('src={CUBBY_SCRIPT}'), "the check comes before Cubby's script")
  const css = readFileSync(new URL('../src/styles/cubby.css', import.meta.url), 'utf8')
  assert.match(css, /html:not\(\[data-gs-prices='checked'\]\) cubby-facility::part\(card-price\)\s*\{\s*visibility: hidden;/)
  // Printed as text, the function must not lean on anything outside itself.
  const source = cubbyPriceFix.toString()
  for (const outside of ['ADMIN_FEE', 'adminFee', 'import', 'require(']) assert.ok(!source.includes(outside), outside)
})
