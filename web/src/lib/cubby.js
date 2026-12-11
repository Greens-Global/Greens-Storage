// Cubby (cubbystorage.com) holds the live inventory and prices and runs the rent/reserve
// checkout. One script from their CDN, tagged with the storefront's API key, upgrades
// the <cubby-facility> and <cubby-checkout> tags the pages print. The key is set as
// PUBLIC_CUBBY_KEY in web/.env; without one the site keeps its static size cards and
// "Check availability" links.

export const CUBBY_SCRIPT = 'https://cdn.cubbystorage.com/components/latest'
// Where Cubby sends people: "Rent" goes to /checkout, and its own links to a facility
// use /facility/<id>. Both paths are settings on the storefront in Cubby, so these must
// match what is configured there.
export const CUBBY_CHECKOUT_PATH = '/checkout/'
export const CUBBY_FACILITY_BASE = 'facility'

// Storefront keys look like a UUID. Anything else is dropped, so nothing unexpected
// ever reaches the script tag.
export function cleanCubbyKey(key) {
  const trimmed = typeof key === 'string' ? key.trim() : ''
  return /^[A-Za-z0-9_-]{16,64}$/.test(trimmed) ? trimmed : ''
}

// Cubby's ID for a facility: "greens-storage-escondido", unless the location sets its own.
export function cubbyFacilityId(slug, override = '') {
  const custom = String(override || '').trim().toLowerCase()
  return /^[a-z0-9]+(-[a-z0-9]+)*$/.test(custom) ? custom : `greens-storage-${slug}`
}

// Cubby's unit list prints each unit's "price" with "/ month" after it, but Cubby's
// price is the FIRST month: the monthly rent plus the one-time administrative fee
// (12/11/2026: the Escondido 5x5 read "$104 / month" for a $79 rent). The same answer
// carries the real monthly rent (allowedBillingCycles[].rate) and each discount, so
// the page corrects the figures before the list draws them:
//
//   price          the monthly rent, or the discounted rent during a promotion
//   struck price   the regular monthly rent, during a promotion only
//   line under it  "for 2 months" (a promotion) and "+ One-Time $25.00 Administrative Fee"
//
// A figure is shown only when it can be proved from Cubby's own numbers, every time:
// the rent is a whole number of cents billed monthly in dollars, Cubby's price is
// exactly the rent plus OUR fee (ADMIN_FEE, the fee the rest of the site states) or
// exactly the rent, and a promotion's price is exactly what its discount program
// works out to. Anything else (a different fee, a discount we cannot check, a new shape)
// shows NO price for that unit: the unit stays on the list and Rent still works, and
// Cubby's checkout shows the real amount due. A wrong price is never shown. That includes
// a figure with cents ($64.50, or $144.75 during a promotion): Cubby's card prints whole
// dollars only and would round it, so it is withheld too.
//
// Two more locks:
//   - only GET .../sf/facilities/... and POST .../sf/price-options (the Rent options)
//     are read; nothing sent to Cubby is touched, and the checkout's amounts come from
//     Cubby's own server (cart-options, cart-preview), not from these figures;
//   - the prices on the list stay hidden (cubby.css) until this has checked an answer
//     and marked the page (<html data-gs-prices="checked">), so if Cubby ever loads its
//     prices some other way, the list shows no prices rather than unchecked ones.
//
// It is printed into the page as text (Base.astro), ahead of Cubby's script, so it must
// stay self-contained: nothing from outside the function.
//   win       the window whose fetch to wrap; leave it out to get the fix alone (tests)
//   feeCents  the one-time administrative fee in cents (ADMIN_FEE x 100)
// Returns the fix, which corrects every pricing group in a parsed answer in place.
export function cubbyPriceFix(win, feeCents) {
  const isCents = (n) => Number.isInteger(n) && n > 0
  const fee = isCents(feeCents) ? feeCents : 0
  const feeWords = `+ One-Time $${(fee / 100).toFixed(2)} Administrative Fee`
  const months = (n) => `for ${n} ${n === 1 ? 'month' : 'months'}`

  // Cubby's card prints both figures as whole dollars (it rounds $144.75 to "$145"), so a
  // figure with cents in it cannot be shown truthfully there.
  const whole = (shown) => (shown && shown.price % 100 === 0 && (shown.strike === null || shown.strike % 100 === 0) ? shown : null)

  // What to show for one pricing group, or null when it cannot be proved.
  const prove = (g) => {
    if (!fee || g.currency !== 'USD' || g.marketingBillingCycle !== 'MONTHLY') return null
    const cycles = Array.isArray(g.allowedBillingCycles) ? g.allowedBillingCycles.filter((c) => c && c.billingCycle === 'MONTHLY') : []
    if (cycles.length !== 1 || !isCents(cycles[0].rate)) return null
    const rate = cycles[0].rate
    const { price, strikethroughPrice: strike } = g
    if (!isCents(price)) return null
    if (strike === null || strike === undefined) {
      // No promotion: Cubby's price is the rent plus our fee, or (once Cubby changes it) the rent.
      return price === rate + fee || price === rate ? { price: rate, strike: null, note: '' } : null
    }
    if (!isCents(strike)) return null
    // A promotion: the struck price is the regular rent (with or without the fee folded in),
    // and the price shown is the discounted rent, which must be what a discount program gives.
    const withFee = strike === rate + fee
    if (!withFee && strike !== rate) return null
    const promo = withFee ? price - fee : price
    if (!(promo > 0 && promo < rate)) return null
    const programs = Array.isArray(g.discountPrograms) ? g.discountPrograms : []
    const match = programs.find((p) => {
      if (!p || p.type !== 'PERIODIC' || p.applicationMethod !== 'PERCENT_DEDUCTED') return false
      const pct = Number(p.applicationPercentage)
      return pct > 0 && pct < 100 && Number.isInteger(p.discountedMonths) && p.discountedMonths > 0 && Math.abs((rate * (100 - pct)) / 100 - promo) <= 1
    })
    return match ? { price: promo, strike: rate, note: months(match.discountedMonths) } : null
  }

  const report = win && typeof win === 'object' ? (win.gsCubbyPrices = win.gsCubbyPrices || { shown: 0, hidden: [] }) : { shown: 0, hidden: [] }
  const fixGroup = (g) => {
    if (g.gsPriceChecked) return
    g.gsPriceChecked = true
    let proved
    try {
      proved = prove(g)
    } catch {
      proved = null
    }
    const shown = whole(proved)
    if (!shown) {
      // No price at all for this unit (Cubby then shows the card without one).
      g.price = null
      g.strikethroughPrice = null
      g.priceDescription = null
      report.hidden.push(`${String(g.name || g.extId || 'unit').trim()} (${proved ? 'has cents, which the card would round' : 'not provable'})`)
      return
    }
    g.price = shown.price
    g.strikethroughPrice = shown.strike
    g.priceDescription = shown.note ? `${shown.note} ${feeWords}` : feeWords
    report.shown += 1
  }
  const walk = (value) => {
    if (Array.isArray(value)) value.forEach(walk)
    else if (value && typeof value === 'object') {
      if ('allowedBillingCycles' in value && 'price' in value) fixGroup(value)
      Object.values(value).forEach(walk)
    }
    return value
  }

  if (win && typeof win.fetch === 'function' && !win.gsCubbyPriceFix) {
    win.gsCubbyPriceFix = true
    const original = win.fetch.bind(win)
    const mark = () => {
      const root = win.document && win.document.documentElement
      if (root) root.setAttribute('data-gs-prices', 'checked')
    }
    win.fetch = async (input, init) => {
      const response = await original(input, init)
      try {
        const url = typeof input === 'string' ? input : String((input && (input.url || input.href)) || input)
        const method = String((init && init.method) || (input && typeof input === 'object' && input.method) || 'GET').toUpperCase()
        const list = method === 'GET' && /^https:\/\/api\.cubbystorage\.com\/sf\/facilities\//.test(url)
        const options = method === 'POST' && /^https:\/\/api\.cubbystorage\.com\/sf\/price-options(\?|$)/.test(url)
        if ((!list && !options) || !response.ok) return response
        const fixed = JSON.stringify(walk(JSON.parse(await response.clone().text())))
        if (list) mark()
        if (report.hidden.length) win.console && win.console.warn('Greens Storage: no price shown for', report.hidden)
        // The body changes length, so its old length is not passed on.
        const headers = new Headers([...response.headers].filter(([name]) => name.toLowerCase() !== 'content-length'))
        return new Response(fixed, { status: response.status, statusText: response.statusText, headers })
      } catch {
        // An answer we could not read is passed on; Cubby cannot read it either. The list's
        // prices stay hidden, as nothing was marked checked.
        return response
      }
    }
  }
  return walk
}

