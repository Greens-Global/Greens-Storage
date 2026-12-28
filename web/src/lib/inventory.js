// Reads src/data/inventory.js (each facility's sizes and web rates) into what the pages
// show: a facility's price list sorted into Small, Medium, Large and Extra large, its lowest
// price, the longest vehicle it takes, and the space that fits a vehicle of a given
// length. Plain JavaScript, unit-tested.
import { ADMIN_FEE, adminFeeLine } from '../data/brand.js'
import { asOf, inventory as inventoryData } from '../data/inventory.js'
import { priceLines } from './priceLines.js'
import { SIZE_GROUPS, describeUnit, parkingGroup, storageGroup } from './units.js'

// What a new customer pays besides rent (the same figures as the FAQ and the footer).
export { ADMIN_FEE }
export const PROTECTION_PLANS = [14, 25]

// 1100 → "$1,100"
// "$79" for whole dollars, "$64.50" when there are cents (web rates often end in .50):
// exact, never rounded.
export const money = (n) => {
  const v = Number(n)
  return `$${v.toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2 })}`
}

// "2026-12-10" → "12/10/2026"
export const usDate = (iso) => {
  const [y, m, d] = String(iso).split('-')
  return `${m}/${d}/${y}`
}
export const pricesAsOf = usDate(asOf)

// How each tag reads on a page. "some-" tags mean only part of that size has it.
const TAG_LABELS = {
  'drive-up': 'Drive-up',
  'some-drive-up': 'Drive-up available',
  climate: 'Climate controlled',
  'some-climate': 'Climate control available',
  upstairs: 'Upstairs',
  'some-upstairs': 'Ground floor or upstairs',
  power: 'Power in the unit',
  'some-power': 'Power available',
  'pull-through': 'Pull-through',
  'some-pull-through': 'Pull-through available',
}
export const tagLabels = (tags = []) => tags.map((t) => TAG_LABELS[t]).filter(Boolean)

const EMPTY = { units: [], garages: [], spaces: [] }
const lowest = (rows) => (rows.length ? Math.min(...rows.map((r) => r.from)) : null)

// One size a facility has. "key" is how the page finds it again (src/scripts/facility-page.js), and
// "measure" is what it is sorted and matched by: floor area for a unit, length for a space.

// A storage unit or garage.
function unitRow(u) {
  const unit = describeUnit({ w: u.w, d: u.d })
  return {
    id: unit.id,
    key: unit.id,
    label: unit.label,
    sqft: unit.sqft,
    measure: unit.sqft,
    holds: unit.holds,
    from: u.from,
    tagKeys: u.tags,
    tags: tagLabels(u.tags),
  }
}

// A garage is sold by the vehicle it takes, so it reads by its depth and door width.
function garageRow(u) {
  const row = unitRow(u)
  return { ...row, garage: true, length: Math.max(u.w, u.d), width: Math.min(u.w, u.d), holds: `Vehicles up to about ${Math.max(u.w, u.d)} ft` }
}

// A parking space as a row: sold by length, in whichever widths the facility has.
function spaceRow(s) {
  const widths = [...s.widths].sort((a, b) => a - b)
  const wide = widths.length > 1 ? `${widths[0]} to ${widths.at(-1)} ft wide` : `${widths[0]} ft wide`
  return {
    id: `${widths.at(-1)}x${s.d}-parking`,
    key: `p${s.d}`,
    label: `${s.d} ft`,
    length: s.d,
    measure: s.d,
    widths,
    wide,
    holds: describeUnit({ w: widths.at(-1), d: s.d, parking: true }).holds,
    from: s.from,
    covered: s.covered,
    // Every space of this length is covered when the covered rate is also the lowest.
    allCovered: s.covered != null && s.covered === s.from,
    tagKeys: s.tags,
    tags: tagLabels(s.tags),
  }
}

// ---- The price list, in four groups ------------------------------------------------
// A facility can have twenty sizes. The page shows them as Small, Medium, Large and Extra
// large, each with the sizes inside it and the lowest price of the group.

// What a group of storage units holds, in a sentence.
const UNIT_HOLDS = {
  Small: 'Boxes and seasonal items, up to one room of furniture.',
  Medium: 'A one or two-bedroom home.',
  Large: 'A three-bedroom home or larger.',
  'Extra large': 'A large home or business stock.',
}
// The features a group can share, in the order they are listed.
const GROUP_TAGS = ['drive-up', 'climate', 'upstairs', 'power', 'pull-through']

const slug = (name) => name.toLowerCase().replace(/\s+/g, '-')
// span(5, 10, 'ft') → "5 to 10 ft"; one value reads as itself.
const span = (low, high, unit) => (low === high ? `${low} ${unit}` : `${low} to ${high} ${unit}`)
const between = (labels) => (labels.length > 1 ? `${labels[0]} to ${labels.at(-1)}` : labels[0])

// A feature every size in the group has reads plainly ("Drive-up"); one only some have
// reads as available ("Drive-up available"). What every size has comes first.
function sharedTags(rows) {
  const has = (tag) => rows.every((r) => r.tagKeys.includes(tag))
  const some = (tag) => !has(tag) && rows.some((r) => r.tagKeys.includes(tag) || r.tagKeys.includes(`some-${tag}`))
  return [...GROUP_TAGS.filter(has), ...GROUP_TAGS.filter(some).map((tag) => `some-${tag}`)]
}

// Rows sorted into the four groups, smallest group first, empty groups left out.
function sortIntoGroups(rows, nameOf) {
  return SIZE_GROUPS.map((name) => rows.filter((r) => nameOf(r) === name).sort((a, b) => a.measure - b.measure || a.from - b.from))
    .filter((list) => list.length > 0)
    .map((list) => ({ name: nameOf(list[0]), list }))
}

const sizesOf = (list) => list.map((r) => ({ key: r.key, label: r.label, measure: r.measure, from: r.from }))

// Storage units by floor area. Enclosed garages are the largest units a facility has, so
// they always sit in "Extra large".
function unitGroups(units, garages) {
  const nameOf = (r) => (r.garage ? SIZE_GROUPS.at(-1) : storageGroup(r.sqft).name)
  return sortIntoGroups([...units, ...garages], nameOf).map(({ name, list }) => {
    const garagesOnly = list.every((r) => r.garage)
    const depths = list.filter((r) => r.garage).map((r) => r.length)
    const areas = list.map((r) => r.sqft)
    return {
      id: `units-${slug(name)}`,
      kind: 'unit',
      name,
      range: garagesOnly ? span(Math.min(...depths), Math.max(...depths), 'ft deep') : span(Math.min(...areas), Math.max(...areas), 'sq ft'),
      holds: depths.length
        ? `Enclosed drive-up garages for an RV, boat or work truck up to about ${Math.max(...depths)} ft. Call us for door height.`
        : UNIT_HOLDS[name],
      // How the request form names the group: "Small unit, 5×5 to 5×10".
      option: `${garagesOnly ? 'Enclosed garage' : `${name} unit`}, ${between(list.map((r) => r.label))}`,
      sizes: sizesOf(list),
      from: lowest(list),
      tags: tagLabels(sharedTags(list)),
    }
  })
}

// Vehicle parking by the longest vehicle a space takes.
function spaceGroups(spaces) {
  return sortIntoGroups(spaces, (r) => parkingGroup(r.length).name).map(({ name, list }) => {
    const lengths = list.map((r) => r.length)
    const widths = list.flatMap((r) => r.widths)
    const covered = list.filter((r) => r.covered != null).map((r) => r.covered)
    const tags = tagLabels(sharedTags(list))
    if (covered.length) tags.push(list.every((r) => r.allCovered) ? 'Covered' : `Covered from ${money(Math.min(...covered))}`)
    return {
      id: `spaces-${slug(name)}`,
      kind: 'space',
      name,
      range: span(Math.min(...lengths), Math.max(...lengths), 'ft long'),
      holds: `${parkingGroup(lengths[0]).holds.replace(' & ', ' and ')}. Spaces ${span(Math.min(...widths), Math.max(...widths), 'ft wide')}.`,
      option: `${name} space, ${span(Math.min(...lengths), Math.max(...lengths), 'ft')}`,
      sizes: sizesOf(list),
      from: lowest(list),
      tags,
    }
  })
}

// Everything a page needs about one facility's inventory.
export function facilityInventory(slug, data = inventoryData) {
  const raw = data[slug] ?? EMPTY
  const units = raw.units.map(unitRow)
  const garages = raw.garages.map(garageRow)
  const spaces = raw.spaces.map(spaceRow)
  const vehicleRows = [...spaces, ...garages]
  return {
    units,
    garages,
    spaces,
    // The same sizes as the price list shows them.
    unitGroups: unitGroups(units, garages),
    spaceGroups: spaceGroups(spaces),
    hasUnits: units.length > 0,
    hasGarages: garages.length > 0,
    hasSpaces: spaces.length > 0,
    hasVehicles: vehicleRows.length > 0,
    // A facility that is mainly parking shows parking first; so does one with nothing else.
    vehicleLed: spaces.length > 0 && (raw.leads === 'parking' || units.length + garages.length === 0),
    // The garage sizes the live list shows under parking too ("15x40"), when the facility says so.
    parkingGarages: raw.garagesAsParking === true ? garages.map((g) => g.id) : [],
    unitsFrom: lowest(units),
    garagesFrom: lowest(garages),
    spacesFrom: lowest(spaces),
    vehiclesFrom: lowest(vehicleRows),
    from: lowest([...units, ...vehicleRows]),
    longest: vehicleRows.length ? Math.max(...vehicleRows.map((r) => r.length)) : 0,
    hasCovered: spaces.some((s) => s.covered != null),
    hasPullThrough: [...raw.spaces, ...raw.garages].some((r) => r.tags.some((t) => t.endsWith('pull-through'))),
    hasClimate: raw.units.some((u) => u.tags.some((t) => t.endsWith('climate'))),
    hasDriveUp: [...raw.units, ...raw.garages].some((u) => u.tags.some((t) => t.endsWith('drive-up'))),
  }
}

// A facility's lowest rates as the map and the location cards show them: the pin's price
// for each kind of storage and the lines of its preview card. Words, not numbers, so the
// browser formats nothing. Web rates only, as on the price list; no counts. vehicleLabel
// and longest go along so src/scripts/live-prices.js can write the same lines with
// Cubby's live rates.
//   priced  false on a site with a Cubby key: the lines name what the facility has, and the
//           saved rates are not printed at all, so an old price is never on a page
export function mapPrices(slug, data = inventoryData, { priced = true } = {}) {
  const stock = facilityInventory(slug, data)
  const price = (n) => (n == null || !priced ? null : money(n))
  const parts = {
    hasUnits: stock.hasUnits || stock.hasGarages,
    hasVehicles: stock.hasVehicles,
    units: price(stock.unitsFrom),
    vehicles: price(stock.vehiclesFrom),
    vehicleLabel: stock.hasSpaces ? 'Vehicle parking' : 'RV garages',
    longest: stock.longest,
  }
  const lines = priceLines(parts)
  return { from: price(stock.from), ...parts, lines, fee: priced && lines.length ? adminFeeLine : '', specials: [] }
}

// What the first month comes to at a given rent, with the lower protection plan.
export function firstMonth(rent) {
  return { rent, admin: ADMIN_FEE, plan: PROTECTION_PLANS[0], total: rent + ADMIN_FEE + PROTECTION_PLANS[0] }
}

// The closest fit for a vehicle of this length at one facility: the shortest open space
// that takes it, the shortest covered one and the shortest enclosed garage (the lowest
// rate where two are the same length), each null when the facility has none long
// enough. src/lib/fit.js applies the same rule in the browser.
export function fitAt(slug, length, data = inventoryData) {
  const raw = data[slug] ?? EMPTY
  const lengthOf = (r) => Math.max(r.d, r.w ?? 0)
  const closest = (rows, price) =>
    rows
      .filter((r) => lengthOf(r) >= length && price(r) != null)
      .sort((a, b) => lengthOf(a) - lengthOf(b) || price(a) - price(b))[0] ?? null
  const open = closest(raw.spaces, (s) => s.from)
  const covered = closest(raw.spaces, (s) => s.covered)
  const garage = closest(raw.garages, (g) => g.from)
  return {
    open: open && { length: open.d, from: open.from },
    covered: covered && { length: covered.d, from: covered.covered },
    garage: garage && { length: Math.max(garage.w, garage.d), width: Math.min(garage.w, garage.d), from: garage.from },
  }
}

// The same data in the small shape the fit finder reads in the browser. With `priced` false
// (a site with a Cubby key) every rate is 0, "not known yet", until Cubby's live ones arrive.
export function fitData(locations, data = inventoryData, { priced = true } = {}) {
  const rate = (n) => (n == null ? null : priced ? n : 0)
  return locations
    .map((l) => {
      const raw = data[l.slug] ?? EMPTY
      return {
        slug: l.slug,
        city: l.city,
        url: l.url,
        phone: l.phone,
        spaces: raw.spaces.map((s) => [s.d, rate(s.from), rate(s.covered)]),
        garages: raw.garages.map((g) => [Math.max(g.w, g.d), rate(g.from), Math.min(g.w, g.d)]),
      }
    })
    .filter((y) => y.spaces.length || y.garages.length)
}

// Each facility's storage units in the small shape the self-storage finder reads
// (src/lib/unitFit.js): the snapshot's sizes and lowest web rates. Garages for vehicles
// are left out; src/scripts/unit-fit.js swaps in Cubby's live units when it can. With
// `priced` false (a site with a Cubby key) the sizes go without their saved rates.
export function unitFitData(locations, data = inventoryData, { priced = true } = {}) {
  return locations.map((l) => {
    const raw = data[l.slug] ?? EMPTY
    return {
      slug: l.slug,
      city: l.city,
      url: l.url,
      cubbyId: l.cubbyId,
      live: false,
      units: raw.units.map((u) => ({ w: u.w, d: u.d, rent: priced ? u.from : null, promo: null, months: null, special: null, id: null })),
    }
  })
}
