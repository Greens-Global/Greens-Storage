// What every browser test starts from: Playwright's own `test`, with everything of Cubby's
// answered here from made-up samples. No test ever reaches Cubby, whichever way the site was
// built, and no real price, unit count or key is in this public repository.
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { expect, test as base } from '@playwright/test'
import { ADMIN_FEE } from '../src/data/brand.js'

const FEE = ADMIN_FEE * 100

// True when dist/ was built with a Cubby key: facility pages then draw Cubby's live list, as
// dev.greensstorage.com does. CI runs these tests once each way.
export const LIVE = fs.readFileSync(fileURLToPath(new URL('../dist/facility/greens-storage-temecula.html', import.meta.url)), 'utf8').includes('data-live-units')

// One pricing group, in the shape of Cubby's storefront answer (src/lib/cubbyUnits.js).
let made = 0
function group([width, depth, rate, more = {}]) {
  const { parking = false, special = null, kind = 'Drive-Up', left = null } = more
  const promo = special ? (rate * (100 - special.percent)) / 100 : null
  return {
    extId: `pg_Sample${String(++made).padStart(4, '0')}`,
    name: `${width}' x ${depth}' ${parking ? 'Parking' : 'Storage'} - ${kind}`,
    width,
    depth,
    parking,
    occupied: false,
    bookingOption: 'RENT',
    currency: 'USD',
    marketingBillingCycle: 'MONTHLY',
    allowedBillingCycles: [{ billingCycle: 'MONTHLY', rate }],
    price: (promo ?? rate) + FEE,
    strikethroughPrice: special ? rate + FEE : null,
    discountPrograms: special
      ? [{ name: `First ${special.months} Months ${special.percent}% Off`, type: 'PERIODIC', applicationMethod: 'PERCENT_DEDUCTED', applicationPercentage: String(special.percent), discountedMonths: special.months }]
      : [],
    displayedUnitsLeft: left,
    features: ['Ground floor', 'Facility gate', 'Lock & key', 'Outdoor', 'Storage only', 'Swing door'],
  }
}

// Enough rows that the list pushes the rest of the page a long way down when it arrives, as
// the real one does. No 10x10, so a visitor who looked at one is shown the closest size.
const PARKING = [15, 20, 25, 30, 35, 40, 45, 50].map((depth, i) => [10, depth, 6000 + i * 2000, { parking: true, kind: 'Gravel, Drive-In' }])
const UNITS = [
  [5, 10, 9000],
  [8, 10, 10000, { special: { percent: 50, months: 2 } }],
  [8, 16, 15000, { left: 2 }],
  [8, 20, 18000],
]
export const FACILITY = { name: 'Sample facility', collections: [{ name: 'All', pricingGroups: [...PARKING, ...UNITS].map(group) }] }

// The same facility with this many different specials running at once (up to 6), each on two
// parking lengths, and Cubby's own groups "Small" (one unit) and "Gravel", so a filter can hide them.
const OFFERS = [[60, 3], [50, 3], [50, 2], [40, 2], [30, 2], [25, 2]]
export function withSpecials(count) {
  const spaces = OFFERS.slice(0, count).flatMap(([percent, months], i) =>
    [20, 21].map((depth) => [10, depth + i * 5, 10000 + i * 2000, { parking: true, kind: 'Gravel, Drive-In', special: { percent, months } }]),
  )
  const small = [group([5, 5, 5000])]
  const gravel = spaces.map(group)
  return {
    name: 'Sample facility',
    collections: [
      { name: 'All', pricingGroups: [...small, ...gravel] },
      { name: 'Small', pricingGroups: small },
      { name: 'Gravel', pricingGroups: gravel },
    ],
  }
}

export const test = base.extend({
  // How Cubby answers in a test: test.use({ cubby: { delay: 1500 } }), { status: 500 } or
  // { facility: withSpecials(6) }.
  cubby: [{ delay: 0, status: 200 }, { option: true }],
  context: async ({ context, cubby }, use) => {
    // Nor does any test start a chat: Swivl's script is empty here (e2e/chat.spec.mjs has a stand-in).
    await context.route(/^https:\/\/([\w-]+\.)*swivl\.(chat|studio)\//, (route) => route.fulfill({ contentType: 'text/javascript', body: '' }))
    await context.route(/^https:\/\/([\w-]+\.)*(cubbystorage\.com|cubby\.cc)\//, async (route) => {
      const url = route.request().url()
      if (!url.includes('/sf/facilities/')) return route.fulfill({ contentType: url.includes('cdn.') ? 'text/javascript' : 'text/html', body: '' })
      const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' }
      if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers })
      if (cubby.delay) await new Promise((done) => setTimeout(done, cubby.delay))
      // The page may have been left, or the test may be over, while Cubby was "thinking".
      return route.fulfill({ status: cubby.status ?? 200, headers, json: cubby.facility ?? FACILITY }).catch(() => {})
    })
    await use(context)
  },
})
export { expect }

// Stands in for the forms' spam check (Cloudflare Turnstile): it passes at once, or not at all.
export async function answerSpamCheck(page, { passes = true, asks = false } = {}) {
  // `asks`: it shows its box, which is ticked a moment later.
  const ticked = "setTimeout(() => { options['after-interactive-callback'](); options.callback('human') }, 1500)"
  const answer = asks ? `(options['before-interactive-callback'](), ${ticked})` : passes ? "options.callback('human')" : "options['error-callback']('300030')"
  const body = `window.turnstile = {
    render: (box, options) => { box.append(document.createElement('span')); setTimeout(() => ${answer}, 0); return 'w1' },
    remove: () => document.querySelector('[data-human-check]').replaceChildren(),
  }`
  await page.route('https://challenges.cloudflare.com/**', (route) => route.fulfill({ contentType: 'text/javascript', body }))
}
