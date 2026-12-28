// "Find a unit that fits" on the self-storage page (src/components/types/UnitFinder.jsx):
// the rules behind it, shared by the page as it is printed and by src/scripts/unit-fit.js
// in the browser, like src/lib/fit.js is for vehicles. A facility's units come in one
// small shape, from the snapshot (src/lib/inventory.js, unitFitData) or from Cubby's live
// list (src/scripts/unit-fit.js):
//   { w, d, rent, promo, months, special, id }   dollars; rent is null when it is not known (or
//                                                 not proved); promo, months, special and id only
//                                                 from Cubby, id only when it rents online
// A facility that has storage units but none open to rent right now is `full`.
// Nothing is guessed: an answer is always one of the facility's own units.

// The drawing is to scale: this many square feet fill the width of a lane.
export const SCALE_SQFT = 300

// What people store, as the size that takes it, in the size guide's words (src/data/sizes.js).
export const NEEDS = [
  { id: '5x5', w: 5, d: 5, label: 'Boxes, seasonal things and small furniture', about: 'about a walk-in closet' },
  { id: '5x10', w: 5, d: 10, label: 'A bedroom set and seasonal gear', about: 'about a large shed' },
  { id: '10x10', w: 10, d: 10, label: 'A one-bedroom home', about: 'about half a garage' },
  { id: '10x15', w: 10, d: 15, label: 'A two-bedroom home, appliances included', about: 'about a large bedroom' },
  { id: '10x20', w: 10, d: 20, label: 'A three to four-bedroom home', about: 'about a one-car garage' },
  { id: '10x30', w: 10, d: 30, label: 'A four to five-bedroom home', about: 'about a large garage' },
]
export const DEFAULT_NEED = '10x10'
export const needFor = (id) => NEEDS.find((n) => n.id === id) ?? NEEDS.find((n) => n.id === DEFAULT_NEED)

// "$79" for whole dollars, "$64.50" with cents (this file also runs in the browser).
const money = (n) => {
  const v = Number(n)
  return `$${v.toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2 })}`
}
export const sizeText = (w, d) => `${w}' × ${d}'`
const join = (list) => (list.length < 3 ? list.join(' and ') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const area = (u) => u.w * u.d
// What a unit costs to begin with: the promotional rent during a special, else the rent.
const firstRent = (u) => u.promo ?? u.rent ?? Number.MAX_SAFE_INTEGER

// One facility's answer for this size.
//   fits   whether it has a unit at least this big
//   area   the square feet drawn in its lane: the closest fit, or its largest unit
//   unit   the closest fit (the smallest unit big enough, the cheapest where two tie), or null
//   text   the sentence under the lane
//   full   it has storage units, and none is open to rent
export function answerFor(facility, need) {
  const units = facility.units
  if (facility.full) return { fits: false, area: 0, unit: null, full: true, text: 'No storage unit is available here right now.' }
  if (units.length === 0) return { fits: false, area: 0, unit: null, text: 'No storage units here: this facility is vehicle parking.' }
  const wanted = need.w * need.d
  const unit = units.filter((u) => area(u) >= wanted).sort((a, b) => area(a) - area(b) || firstRent(a) - firstRent(b))[0] ?? null
  if (!unit) {
    const largest = units.reduce((big, u) => (area(u) > area(big) ? u : big))
    return { fits: false, area: area(largest), unit: null, text: `Nothing this big here. The largest unit is ${sizeText(largest.w, largest.d)}.` }
  }
  const size = sizeText(unit.w, unit.d)
  const text =
    unit.promo != null
      ? `A ${size} unit, ${money(unit.promo)} a month for ${unit.months} ${unit.months === 1 ? 'month' : 'months'}, then ${money(unit.rent)}.`
      : unit.rent == null
        ? `A ${size} unit.`
        : `A ${size} unit, ${facility.live ? '' : 'from '}${money(unit.rent)} a month.`
  return { fits: true, area: area(unit), unit, text }
}

// The line over the list: where the closest fit is.
export function summaryFor(facilities, need) {
  const answers = facilities.map((facility) => ({ city: facility.city, ...answerFor(facility, need) }))
  const fitting = answers.filter((a) => a.fits)
  if (fitting.length === 0) return 'No facility has a unit this big. Call us and we will help you find the space.'
  const best = Math.min(...fitting.map((a) => a.area))
  const cities = join(fitting.filter((a) => a.area === best).map((a) => a.city))
  return best === need.w * need.d ? `A ${sizeText(need.w, need.d)} unit is an exact fit, in ${cities}.` : `The closest fit is in ${cities}.`
}

// How much of a lane this many square feet take up, as a CSS width.
export const lanePart = (sqft) => `${Math.min(100, Math.round((sqft / SCALE_SQFT) * 1000) / 10)}%`

// The tag beside a facility's name: how its closest unit compares with the size wanted.
export function fitLabel(answer, need) {
  const wanted = need.w * need.d
  if (answer.full) return 'Full right now'
  if (!answer.fits) return answer.area === 0 ? 'Vehicle parking only' : `${wanted - answer.area} sq ft short`
  return answer.area === wanted ? 'Exact fit' : `${answer.area - wanted} sq ft to spare`
}
