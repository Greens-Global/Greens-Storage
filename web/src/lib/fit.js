// "Find a space that fits" (src/components/types/FitFinder.jsx): the rules behind it,
// shared by the page as it is printed and by src/scripts/fit.js in the browser. They
// read each facility's price list in the small shape fitData() makes
// (src/lib/inventory.js): spaces as [length, rate, covered rate] and garages as
// [length, rate, width]. Nothing is guessed: an answer is always a row of the list.

// The drawing is to scale: this many feet fill the width of a lane.
export const SCALE_FT = 60

// The same as money in src/lib/inventory.js (this file also runs in the browser).
const money = (n) => {
  const v = Number(n)
  return `$${v.toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2 })}`
}
// ['a'] → "a"; ['a', 'b'] → "a and b"; ['a', 'b', 'c'] → "a, b and c"
const join = (list) => (list.length < 3 ? list.join(' and ') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)

// The closest fit: the shortest row long enough that has the price `at` picks out, and
// the lowest price where two are the same length.
function closest(rows, length, at) {
  return rows.filter((r) => r[0] >= length && r[at] != null).sort((a, b) => a[0] - b[0] || a[at] - b[at])[0] ?? null
}

// One facility's answer for a vehicle of this length.
//   fits     whether anything here takes it
//   space    the length drawn in its lane: the closest fit, or its longest space when nothing fits
//   text     the sentence under the lane
//   options  the same answer in pieces, one per kind of space: { kind, size, price }
export function answerFor(facility, length) {
  const open = closest(facility.spaces, length, 1)
  const covered = closest(facility.spaces, length, 2)
  const garage = closest(facility.garages, length, 1)
  const longest = Math.max(0, ...facility.spaces.map((s) => s[0]), ...facility.garages.map((g) => g[0]))
  const parts = []
  if (open) parts.push(`A ${open[0]} ft open space, from ${money(open[1])} a month.`)
  if (covered) parts.push(`Covered, from ${money(covered[2])}.`)
  if (garage) parts.push(`An enclosed ${garage[2]}×${garage[0]} garage, from ${money(garage[1])}.`)
  const found = [open, covered, garage].filter(Boolean)
  const options = [
    open && { kind: 'Open', size: `${open[0]} ft`, price: money(open[1]) },
    covered && { kind: 'Covered', size: `${covered[0]} ft`, price: money(covered[2]) },
    garage && { kind: 'Enclosed garage', size: `${garage[2]}×${garage[0]}`, price: money(garage[1]) },
  ].filter(Boolean)
  return {
    fits: found.length > 0,
    space: found.length ? Math.min(...found.map((r) => r[0])) : longest,
    text: parts.join(' ') || `Nothing this long here. The longest space is ${longest} ft.`,
    options,
  }
}

// The tag beside a facility's name: how its closest space compares with the vehicle.
export function fitLabel(answer, length) {
  if (!answer.fits) return `${length - answer.space} ft too long`
  return answer.space === length ? 'Exact fit' : `${answer.space - length} ft to spare`
}

// The line over the list: which facilities have the closest fit.
export function summaryFor(facilities, length) {
  const answers = facilities.map((facility) => ({ city: facility.city, ...answerFor(facility, length) }))
  const fitting = answers.filter((a) => a.fits)
  if (fitting.length === 0) {
    const longest = Math.max(0, ...answers.map((a) => a.space))
    return `No facility has a space this long. The longest is ${longest} ft, in ${join(answers.filter((a) => a.space === longest).map((a) => a.city))}.`
  }
  const best = Math.min(...fitting.map((a) => a.space))
  const cities = join(fitting.filter((a) => a.space === best).map((a) => a.city))
  return best === length ? `A ${best} ft space is an exact fit, in ${cities}.` : `The closest fit is a ${best} ft space, in ${cities}.`
}

// How much of a lane this many feet take up, as a CSS width.
export const lanePart = (feet) => `${Math.min(100, Math.round((feet / SCALE_FT) * 1000) / 10)}%`


// One answer chip (a kind of space, its size, its rate), for the page and the script alike.
export const CHIP = 'inline-flex items-baseline gap-1.5 rounded-full border border-line bg-paper px-3 py-1.5 text-[14px]'
