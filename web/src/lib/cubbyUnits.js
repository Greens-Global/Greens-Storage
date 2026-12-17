// The live unit list on a facility page, drawn by us from Cubby's storefront answer
// (GET https://api.cubbystorage.com/sf/facilities/<id>), so every price is shown to the
// cent and checked first. Used by the page (src/scripts/live-units.js), the tests and the
// daily price check (tools/check-cubby-prices.mjs): one rule for all three.
//
// Cubby's own "price" on a unit type is the FIRST month, the monthly rent plus the
// one-time administrative fee (the Escondido 5x5 is sent as 10400 for a $79 rent), so it
// is never printed. What is printed comes from the rent (allowedBillingCycles[].rate):
//
//   rent    the monthly rent
//   promo   the rent during a promotion, with the regular rent struck through and how
//           long it lasts ("for 2 months")
//   fee     "+ One-Time $25.00 Administrative Fee" under every price
//
// A unit type is shown with a price only when every figure can be proved from Cubby's own
// numbers: the rent is a whole number of cents billed monthly in dollars, Cubby's price is
// exactly the rent plus OUR fee (ADMIN_FEE, the fee the rest of the site states) or the
// rent, and a promotion's price is exactly what its discount program works out to.
// Anything else (another fee, a discount that cannot be checked, a new shape) is listed
// with no price: Rent still works, and Cubby's checkout shows the real amount due.

// "$79" for whole dollars, "$64.50" when there are cents: exact, never rounded.
export function dollars(cents) {
  const whole = cents % 100 === 0
  return `$${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 })}`
}

const isCents = (n) => Number.isInteger(n) && n > 0

// The figures to print for one of Cubby's pricing groups, or null when they cannot be
// proved. { rent, promo, months } in cents; promo and months are null outside a promotion.
export function provePrice(group, feeCents) {
  if (!group || !isCents(feeCents) || group.currency !== 'USD' || group.marketingBillingCycle !== 'MONTHLY') return null
  const cycles = Array.isArray(group.allowedBillingCycles) ? group.allowedBillingCycles.filter((c) => c && c.billingCycle === 'MONTHLY') : []
  if (cycles.length !== 1 || !isCents(cycles[0].rate)) return null
  const rent = cycles[0].rate
  const { price, strikethroughPrice: strike } = group
  if (!isCents(price)) return null
  if (strike === null || strike === undefined) {
    // No promotion: Cubby's price is the rent plus our fee, or (should Cubby change it) the rent.
    return price === rent + feeCents || price === rent ? { rent, promo: null, months: null } : null
  }
  if (!isCents(strike)) return null
  // A promotion: the struck price is the regular rent (with or without the fee folded in),
  // and the price is the discounted rent, which must be what a discount program gives.
  const withFee = strike === rent + feeCents
  if (!withFee && strike !== rent) return null
  const promo = withFee ? price - feeCents : price
  if (!(promo > 0 && promo < rent)) return null
  const programs = Array.isArray(group.discountPrograms) ? group.discountPrograms : []
  const match = programs.find((p) => {
    if (!p || p.type !== 'PERIODIC' || p.applicationMethod !== 'PERCENT_DEDUCTED') return false
    const pct = Number(p.applicationPercentage)
    return pct > 0 && pct < 100 && Number.isInteger(p.discountedMonths) && p.discountedMonths > 0 && Math.abs((rent * (100 - pct)) / 100 - promo) <= 1
  })
  return match ? { rent, promo, months: match.discountedMonths } : null
}

// Cubby names a unit type "5' x 10' Storage - Interior, Lower". The part after the dash,
// in our words; anything not listed is kept as Cubby wrote it.
const KIND_WORDS = {
  'interior, lower': 'Indoor, ground floor',
  'interior, upper': 'Indoor, upstairs',
  'drive-up': 'Drive-up',
  'gravel, drive-in': 'Gravel, drive-in',
  'asphalt, drive-in': 'Paved, drive-in',
  'asphalt, pull-thru': 'Paved, pull-through',
  'gravel, pull-thru': 'Gravel, pull-through',
  'gravel, covered': 'Gravel, covered',
  'asphalt, covered': 'Paved, covered',
}
const NAME = /^\s*(\d+(?:\.\d+)?)'\s*x\s*(\d+(?:\.\d+)?)'\s*(storage|parking)?\s*(?:-\s*(.+?))?\s*$/i

// The special behind a proved promotion, as Cubby names it ("First 3 Months 60% Off New
// Tenants Only") with its percentage and months, or null. Only a promotion provePrice
// accepted counts, so a special is never advertised on a price that could not be checked.
function specialOf(group, price) {
  if (!price || price.promo === null) return null
  const programs = Array.isArray(group.discountPrograms) ? group.discountPrograms : []
  const p = programs.find((x) => x && x.type === 'PERIODIC' && x.discountedMonths === price.months && typeof x.name === 'string' && x.name.trim())
  return p ? { name: p.name.trim(), percent: Number(p.applicationPercentage), months: p.discountedMonths } : null
}

const FEW_LEFT = 3
const fewLeft = (group) => Number.isInteger(group.displayedUnitsLeft) && group.displayedUnitsLeft > 0 && group.displayedUnitsLeft <= FEW_LEFT

// One row of the list from one pricing group.
function row(group, feeCents) {
  const name = String(group.name || '').trim()
  const parsed = NAME.exec(name)
  const width = Number(group.width) || (parsed && Number(parsed[1])) || 0
  const depth = Number(group.depth) || (parsed && Number(parsed[2])) || 0
  const parking = group.parking === true || /parking/i.test(parsed?.[3] || name)
  const rest = parsed?.[4] || ''
  const features = Array.isArray(group.features) ? group.features : []
  const price = provePrice(group, feeCents)
  const notes = [KIND_WORDS[rest.toLowerCase()] || rest]
  if (features.includes('Climate controlled')) notes.push('Climate controlled')
  if (features.includes('Light in unit')) notes.push('Light inside')
  return {
    id: String(group.extId || ''),
    parking,
    width,
    depth,
    // Parking reads as the longest vehicle it takes, a unit as width by depth.
    size: parking ? `${depth} ft` : `${width}' × ${depth}'`,
    detail: parking ? `${width}' wide · ${notes.filter(Boolean).join(' · ')}` : notes.filter(Boolean).join(' · '),
    price,
    // What the first month comes to with the one-time fee, before coverage (cents), when
    // the price is proved: the figure Cubby's own list called "rate for first month".
    firstMonth: price ? (price.promo ?? price.rent) + feeCents : null,
    // Everything Cubby lists about this kind of space ("Drive-up", "Paved parking", ...).
    features: features.filter((f) => typeof f === 'string' && f.trim()).map((f) => f.trim()),
    special: specialOf(group, price),
    // Cubby says when a unit type is nearly gone (displayedUnitsLeft, the figure its own
    // storefront shows). At 3 or fewer the list says so beside Rent: "Only 2 left!".
    fewLeft: fewLeft(group),
    left: fewLeft(group) ? group.displayedUnitsLeft : null,
    rentable: group.bookingOption === 'RENT' || group.bookingOption === 'RENT_OR_RESERVE',
  }
}

// The facility's list from Cubby's answer: storage units and parking, each smallest first,
// one row per unit type. Cubby repeats a unit type in several collections ("All",
// "Small", "Gravel Drive-In"...); each is listed once and remembers the collections it
// is in, which the page offers as filters. `withheld` names the unit types shown with no
// price; `collections` is Cubby's own names, in Cubby's order, for those with a row.
export function liveRows(data, feeCents) {
  const seen = new Map()
  const memberOf = new Map()
  const names = []
  for (const collection of Array.isArray(data?.collections) ? data.collections : []) {
    const name = String(collection?.name ?? '').trim()
    const filter = name && name.toLowerCase() !== 'all' ? name : ''
    for (const group of Array.isArray(collection?.pricingGroups) ? collection.pricingGroups : []) {
      if (!group || !group.extId || group.occupied === true) continue
      if (!seen.has(group.extId)) seen.set(group.extId, row(group, feeCents))
      if (filter) memberOf.set(group.extId, [...(memberOf.get(group.extId) ?? []), filter])
    }
    if (filter && !names.includes(filter)) names.push(filter)
  }
  const rows = [...seen.values()].filter((r) => r.id && r.width > 0 && r.depth > 0).map((r) => ({ ...r, collections: memberOf.get(r.id) ?? [] }))
  const order = (a, b) => (a.parking ? a.depth - b.depth || a.width - b.width : a.width * a.depth - b.width * b.depth || a.width - b.width)
  const lowest = (r) => (r.price ? (r.price.promo ?? r.price.rent) : Infinity)
  const byPrice = (a, b) => order(a, b) || lowest(a) - lowest(b)
  return {
    units: rows.filter((r) => !r.parking).sort(byPrice),
    spaces: rows.filter((r) => r.parking).sort(byPrice),
    withheld: rows.filter((r) => !r.price),
    collections: names.filter((name) => rows.some((r) => r.collections.includes(name))),
  }
}

// "15x40" for a unit or a garage size, whichever way round its sides are given.
const sizeKey = (a, b) => `${Math.min(a, b)}x${Math.max(a, b)}`

// A storage unit big enough to park in (one of the facility's enclosed garages, as
// src/data/inventory.js lists them) is listed with the parking too, by its length like
// every space, so someone looking for RV or boat storage finds it there. It stays in the
// storage units as well: the same unit type, the same price, the same Rent.
//   lists    liveRows() for the facility
//   garages  the facility's garage sizes, "15x40"
export function withGarages(lists, garages = []) {
  const wanted = new Set(garages.map((g) => String(g).replace(/^(\d+)x(\d+)$/, (_, a, b) => sizeKey(Number(a), Number(b)))))
  const added = lists.units
    .filter((r) => wanted.has(sizeKey(r.width, r.depth)))
    .map((r) => {
      const [narrow, long] = [Math.min(r.width, r.depth), Math.max(r.width, r.depth)]
      return { ...r, parking: true, garage: true, width: narrow, depth: long, size: `${long} ft`, detail: [`${narrow}' wide`, 'Enclosed garage', r.detail].filter(Boolean).join(' · ') }
    })
  if (added.length === 0) return lists
  const lowest = (r) => (r.price ? (r.price.promo ?? r.price.rent) : Infinity)
  const spaces = [...lists.spaces, ...added].sort((a, b) => a.depth - b.depth || a.width - b.width || lowest(a) - lowest(b))
  return { ...lists, spaces }
}

// A facility in a few figures, for the map, the location lists and the cards: the lowest
// monthly rent of a storage unit and of a parking space open to rent today (cents, null
// when there is none with a proved price), its specials, each with the sizes it is on:
//   specials  [{ name, percent, months, units: ["8' × 10'", ...], spaces: [20, 35, ...] }]
// and the sizes on special as prices, for the cards and the map: the regular rent to cross
// out and the special rent under it, each size once (its lowest special), units first:
//   deals     [{ size: "8' × 10'" | "35 ft", parking, rent, promo, months }]   (cents)
// biggest first (the most months times percent off), sizes smallest first and each once.
// The rent is the regular rent, never a promotional one: a special is named beside it in
// Cubby's own words, so a "from" price is never a first-month price.
export function facilitySummary(data, feeCents) {
  const { units, spaces } = liveRows(data, feeCents)
  const lowest = (rows) => {
    const rents = rows.filter((r) => r.price).map((r) => r.price.rent)
    return rents.length ? Math.min(...rents) : null
  }
  const byName = new Map()
  for (const r of [...units, ...spaces].filter((x) => x.special)) {
    const s = byName.get(r.special.name) ?? { ...r.special, units: [], spaces: [] }
    const sizes = r.parking ? s.spaces : s.units
    const size = r.parking ? r.depth : r.size
    byName.set(r.special.name, sizes.includes(size) ? s : { ...s, [r.parking ? 'spaces' : 'units']: [...sizes, size] })
  }
  const weight = (s) => s.percent * s.months
  const specials = [...byName.values()].map((s) => ({ ...s, spaces: s.spaces.toSorted((a, b) => a - b) })).sort((a, b) => weight(b) - weight(a))
  const deals = [...units, ...spaces]
    .filter((r) => r.special && r.price && r.price.promo !== null)
    .map((r) => ({ size: r.size, parking: r.parking, rent: r.price.rent, promo: r.price.promo, months: r.price.months }))
    .reduce((list, deal) => {
      const at = list.findIndex((d) => d.size === deal.size && d.parking === deal.parking)
      if (at < 0) return [...list, deal]
      return deal.promo < list[at].promo ? list.with(at, deal) : list
    }, [])
  return { units: lowest(units), vehicles: lowest(spaces), specials, deals }
}

// Where Rent goes: our checkout page, which hands the unit type to Cubby's checkout.
export const rentHref = (id) => `/checkout/?unit=${encodeURIComponent(id)}`
// A unit type id as Cubby writes it ("pg_Lws5kVNW5Sz"); anything else is refused.
export const isUnitId = (id) => typeof id === 'string' && /^pg_[A-Za-z0-9]{4,40}$/.test(id)
