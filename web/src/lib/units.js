// Turns any unit footprint (width × depth, storage or parking) into everything the
// pages show: tier, comparison, what fits, stats, illustration. A new size like 10×40
// renders without anyone writing copy for it. Hand-written fields in src/data/sizes.js
// win over the generated ones.
import { sizes as sizeData } from '../data/sizes.js'

const CEILING_FT = 8
const MAX_SIDE_FT = 60

// Each tier applies up to "max" square feet; the last one has no limit.
const STORAGE_TIERS = [
  {
    max: 35, tier: 'Small', compare: 'A walk-in closet', holds: 'Seasonal items & small furniture', truck: 'Car or SUV',
    fits: ['Boxes & seasonal decor', 'Small furniture', 'Garden tools & camping gear', 'Files & office supplies'],
  },
  {
    max: 65, tier: 'Small', compare: 'A large shed', holds: 'One room of furniture', truck: 'Cargo van',
    fits: ['A bedroom set', 'Bikes & sports gear', 'Small appliances', 'Business files & stock'],
  },
  {
    max: 115, tier: 'Medium', compare: 'Half a standard garage', holds: 'A one-bedroom home', truck: '12 ft truck',
    fits: ['Sofa, table & mattress set', 'Electronics & instruments', 'Bikes & garden tools', 'Office furniture'],
  },
  {
    max: 170, tier: 'Medium', compare: 'A spacious bedroom', holds: 'A two-bedroom home', truck: '16 ft truck',
    fits: ['Two bedrooms of furniture', 'Washer, dryer & fridge', 'Outdoor gear', 'Business inventory'],
  },
  {
    max: 230, tier: 'Large', compare: 'A one-car garage', holds: 'A three to four-bedroom home', truck: '20 ft truck',
    fits: ['Sectionals & dining sets', 'Pianos & televisions', 'Grills, bikes & small boats', 'Major appliances'],
  },
  {
    max: 330, tier: 'Large', compare: 'A large garage', holds: 'A four to five-bedroom home', truck: '26 ft truck',
    fits: ['Oversized furniture', 'Major appliances', 'Small boats & canoes', 'Pallets of inventory'],
  },
  {
    max: 500, tier: 'Extra large', compare: 'A two-car garage', holds: 'A large home or business stock', truck: 'Two or more truckloads',
    fits: ['A whole house of furniture', 'Vehicles & project cars', 'Contractor tools & materials', 'Pallets of business stock'],
  },
  {
    max: Infinity, tier: 'Warehouse', compare: 'A small warehouse bay', holds: 'Business inventory or equipment', truck: 'Box trucks & forklifts',
    fits: ['Pallet racking & stock', 'Contractor equipment', 'Vehicles & machinery', 'Event or retail inventory'],
  },
]

// Parking tiers go by length in feet.
const PARKING_TIERS = [
  {
    max: 20, tier: 'Small', compare: 'A standard driveway space', holds: 'Cars, motorcycles & ATVs', vehicle: 'car',
    fits: ['Cars & project vehicles', 'Motorcycles & ATVs', 'Jet skis on a trailer', 'Small utility trailers'],
  },
  {
    max: 30, tier: 'Medium', compare: 'A long driveway', holds: 'Boats, trailers & trucks', vehicle: 'boat',
    fits: ['Boats on trailers', 'Pickup trucks & vans', 'Camper trailers', 'Utility & cargo trailers'],
  },
  {
    max: 40, tier: 'Large', compare: 'A class C RV pad', holds: 'Class C RVs, fifth wheels & boats', vehicle: 'rv',
    fits: ['Class C motorhomes', 'Fifth wheels', 'Travel trailers', 'Large boats on trailers'],
  },
  {
    max: Infinity, tier: 'Extra large', compare: 'A full-length RV pad', holds: 'Class A RVs & long trailers', vehicle: 'rv',
    fits: ['Class A motorhomes', 'Toy haulers', 'Long travel trailers', 'Boats with long trailers'],
  },
]

// Illustrations we have (in public/img/units), by floor area; any other size uses the closest one.
const ILLUSTRATIONS = [
  [25, '5x5.png'],
  [50, '5x10.png'],
  [100, '10x10.png'],
  [150, '10x15.png'],
  [200, '10x20.png'],
  [300, '10x30.png'],
]

export const unitImg = (file) => `/img/units/${file}`

function closestImg(sqft) {
  const [, file] = ILLUSTRATIONS.reduce((best, entry) => (Math.abs(entry[0] - sqft) < Math.abs(best[0] - sqft) ? entry : best))
  return unitImg(file)
}

const findTier = (tiers, value) => tiers.find((t) => value <= t.max) ?? tiers.at(-1)

// The four groups a price list sorts its sizes into, smallest first.
export const SIZE_GROUPS = ['Small', 'Medium', 'Large', 'Extra large']

// Which group a storage unit belongs to, by floor area: { name, max } where max is the
// largest area (sq ft) the group takes. Anything past "Large" is "Extra large".
export function storageGroup(sqft) {
  const name = SIZE_GROUPS.includes(findTier(STORAGE_TIERS, sqft).tier) ? findTier(STORAGE_TIERS, sqft).tier : SIZE_GROUPS.at(-1)
  const last = STORAGE_TIERS.filter((t) => t.tier === name).at(-1)
  return { name, max: name === SIZE_GROUPS.at(-1) ? Infinity : last.max }
}

// Which group a parking space belongs to, by the longest vehicle it takes (feet), with
// the kinds of vehicle that length suits.
export function parkingGroup(length) {
  const t = findTier(PARKING_TIERS, length)
  return { name: t.tier, max: t.max, holds: t.holds }
}

function describeParking(raw, w, d, sqft, label) {
  const t = findTier(PARKING_TIERS, d)
  return {
    id: `${w}x${d}-parking`,
    label,
    sqft,
    kind: 'parking',
    tier: 'Parking',
    compare: t.compare,
    holds: t.holds,
    vehicle: t.vehicle,
    fits: t.fits,
    copy: `An open, gated ${label} space for vehicles up to about ${d} ft long. Drive in, park, and lock up.`,
    stats: [
      ['Space', `${sqft} sq ft`],
      ['Vehicle length', `Up to ~${d} ft`],
      ['Best for', t.holds],
      ['Type', 'Open-air, gated lot'],
    ],
    img: unitImg('vehicle.png'),
    ...raw,
    w,
    d,
  }
}

// { w, d, parking?, ...hand-written fields } → the full unit.
export function describeUnit(raw) {
  const w = Math.min(raw.w, raw.d)
  const d = Math.max(raw.w, raw.d)
  const sqft = w * d
  const label = `${w}×${d}`
  if (raw.parking) return describeParking(raw, w, d, sqft, label)

  const t = findTier(STORAGE_TIERS, sqft)
  const cuft = sqft * CEILING_FT
  const unit = {
    id: `${w}x${d}`,
    label,
    sqft,
    cuft,
    kind: 'storage',
    tier: t.tier,
    compare: t.compare,
    holds: t.holds,
    truck: t.truck,
    fits: t.fits,
    copy: `About the size of ${t.compare.toLowerCase()}, a ${label} gives you ${sqft} sq ft, enough for ${t.holds.toLowerCase()}.`,
    img: closestImg(sqft),
    ...raw,
    w,
    d,
  }
  return {
    ...unit,
    stats: [
      ['Floor', `${sqft} sq ft`],
      ['Volume', `~${cuft.toLocaleString('en-US')} cu ft`],
      ['Holds', unit.holds],
      ['Move with', unit.truck],
    ],
  }
}

// "10x40" or "12x40-parking" → unit, or null if it is not a size.
export function parseSize(str) {
  const m = /^(\d{1,3})x(\d{1,3})(-parking)?$/.exec(str ?? '')
  if (!m) return null
  const w = Number(m[1])
  const d = Number(m[2])
  if (!w || !d || w > MAX_SIDE_FT || d > MAX_SIDE_FT) return null
  return describeUnit({ w, d, parking: Boolean(m[3]) })
}

// Sizes shown in the size guide and picker.
export const sizes = sizeData.map(describeUnit)
export const findSize = (id) => sizes.find((s) => s.id === id) ?? parseSize(id)
