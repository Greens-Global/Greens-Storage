// Every "from" price the site shows outside a facility's own price list, worked out from
// Cubby's answer for that facility: the lowest rent of each kind of space open to rent right
// now, the lowest in each size group of the request form, and the spaces the RV fit finder
// picks from. Used by src/scripts/live-prices.js; every figure comes through liveRows()
// (src/lib/cubbyUnits.js), so a price that cannot be proved is never the "from" price.
import { liveRows, withGarages } from './cubbyUnits.js'
import { parkingGroup, storageGroup } from './units.js'

const lowest = (rows) => {
  const rents = rows.filter((r) => r.price).map((r) => r.price.rent)
  return rents.length ? Math.min(...rents) : null
}
const has = (feature) => (r) => r.features.includes(feature)
const isCovered = (r) => /\bcovered\b/i.test(r.detail)
// The ids of the size groups in src/lib/inventory.js: "units-small", "spaces-extra-large".
const groupId = (kind, name) => `${kind}-${name.toLowerCase().replace(/\s+/g, '-')}`

// The rows in each size group, sorted the way the saved price list is: units by floor area
// with garages always in the largest group, parking by length.
function groupRows(units, spaces, garageIds) {
  const unitGroup = (r) => groupId('units', garageIds.has(r.id) ? 'Extra large' : storageGroup(r.width * r.depth).name)
  const spaceGroup = (r) => groupId('spaces', parkingGroup(r.depth).name)
  const named = [...units.map((r) => [unitGroup(r), r]), ...spaces.map((r) => [spaceGroup(r), r])]
  const ids = [...new Set(named.map(([id]) => id))]
  return Object.fromEntries(ids.map((id) => [id, named.filter(([other]) => other === id).map(([, r]) => r)]))
}

// One facility's figures.
//   data         Cubby's answer for the facility
//   feeCents     our one-time fee, in cents
//   garageSizes  the facility's enclosed garage sizes, "15x40" (src/lib/inventory.js)
// →
//   rates     the lowest regular rent in cents by kind, null (or missing, for a size group)
//             when there is none: units, garages, spaces (all parking), open, covered,
//             vehicles (parking and garages), drive-up, climate-controlled, and each size group
//   unpriced  the kinds that are open to rent though no price of theirs could be proved: they
//             have no rate, and are never called full
//   fit       { spaces: [[length, open rate, covered rate]], garages: [[length, rate, width]] }
//             in dollars, 0 for a price that could not be proved: the shape src/lib/fit.js reads
export function liveFigures(data, feeCents, garageSizes = []) {
  const lists = withGarages(liveRows(data, feeCents), garageSizes)
  const { units } = lists
  const spaces = lists.spaces.filter((r) => !r.garage)
  const garages = lists.spaces.filter((r) => r.garage)
  const open = spaces.filter((r) => !isCovered(r))
  const covered = spaces.filter(isCovered)
  const kinds = {
    units,
    garages,
    spaces,
    open,
    covered,
    vehicles: [...spaces, ...garages],
    'drive-up': units.filter(has('Drive-up')),
    'climate-controlled': units.filter(has('Climate controlled')),
    ...groupRows(units, spaces, new Set(garages.map((r) => r.id))),
  }
  const dollarsOf = (r) => (r.price ? r.price.rent / 100 : 0)
  return {
    rates: Object.fromEntries(Object.entries(kinds).map(([kind, rows]) => [kind, lowest(rows)])),
    unpriced: Object.keys(kinds).filter((kind) => kinds[kind].length && lowest(kinds[kind]) === null),
    fit: {
      spaces: [...open.map((r) => [r.depth, dollarsOf(r), null]), ...covered.map((r) => [r.depth, null, dollarsOf(r)])],
      garages: garages.map((r) => [r.depth, dollarsOf(r), r.width]),
    },
  }
}

// The lowest rent of one kind of space across several facilities, in cents, or null. `full`
// says that every one of them answered and none has it open to rent.
//   answers  liveFigures() per facility, or null for one Cubby did not answer for
export function lowestAcross(answers, kind) {
  const rents = answers.map((a) => a?.rates[kind]).filter((rent) => rent != null)
  return { rent: rents.length ? Math.min(...rents) : null, full: rents.length === 0 && noneOpen(answers, (a) => a.unpriced.includes(kind)) }
}

// Every facility answered, and none has what is asked for.
const noneOpen = (answers, hasIt) => answers.length > 0 && answers.every((a) => a && !hasIt(a))

// The closest open space for a vehicle of this length at any facility: the shortest that takes
// it and has a price, the cheapest where two are the same length. { space: { length, from } in
// feet and dollars, or null; full: every facility answered and none has one that long }.
export function closestSpace(answers, length) {
  const takesIt = ([feet, rate]) => feet >= length && rate != null
  const [best] = answers
    .flatMap((a) => a?.fit.spaces ?? [])
    .filter((s) => takesIt(s) && s[1] > 0)
    .toSorted((a, b) => a[0] - b[0] || a[1] - b[1])
  return { space: best ? { length: best[0], from: best[1] } : null, full: noneOpen(answers, (a) => a.fit.spaces.some(takesIt)) }
}
