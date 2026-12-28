// The words a facility's lowest rates are shown in, on the map's preview card and the
// location cards. One function for the build (from the snapshot in src/data/inventory.js)
// and the browser (from Cubby's live prices, src/scripts/live-prices.js), so the two
// always read the same. Prices come in already written ("$79", "$499.50").
//   units         lowest storage unit rate, or null
//   vehicles      lowest vehicle rate, or null
//   vehicleLabel  'Vehicle parking', or 'RV garages' at a facility with no open spaces
//   longest       the longest vehicle the facility takes, in feet
//   hasUnits      the facility has storage units; with no rate, the line only names them
//   hasVehicles   the same for vehicle spaces and garages
export function priceLines({ units, vehicles, vehicleLabel, longest, hasUnits = false, hasVehicles = false }) {
  const from = (rate) => (rate ? ` from ${rate}` : '')
  const lines = []
  if (units || hasUnits) lines.push(`Storage units${from(units)}`)
  if (vehicles || hasVehicles) lines.push(`${vehicleLabel}${from(vehicles)}, up to ${longest} ft`)
  return lines
}

// "Storage units from $79 a month. Vehicle parking from $289.50.", at the top of a facility's
// page. Only the kinds with a rate; '' when there is none.
//   garagesOnly  the vehicle rate is for an enclosed garage, not a parking space
export function facilityLine({ units, vehicles, garagesOnly = false }) {
  const parts = []
  if (units) parts.push(`Storage units from ${units} a month`)
  if (vehicles) parts.push(`${garagesOnly ? 'Enclosed RV garages' : 'Vehicle parking'} from ${vehicles}${parts.length ? '' : ' a month'}`)
  return parts.length ? `${parts.join('. ')}.` : ''
}

// "storage units start at $79 a month and vehicle parking starts at $84 a month", for the
// answer to "How much does storage cost?".
export function costWords({ units, spaces, garages }) {
  return listed(
    [
      units && `storage units start at ${units} a month`,
      spaces && `vehicle parking starts at ${spaces} a month`,
      garages && `enclosed garages start at ${garages} a month`,
    ].filter(Boolean),
  )
}

// A size group as the request form offers it: "Small unit, 5×5 to 5×10 (from $79 a month)".
// With no rate, a group that is full, it is still there to ask about.
export const groupOption = (label, rate) => (rate ? `${label} (from ${rate} a month)` : label)

// "a", "a and b", "a, b and c"
const listed = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`)

// The sizes a special is on: "8' × 10' and 10' × 10' units", "20, 35 and 40 ft parking spaces".
export function specialSizes({ units = [], spaces = [] }) {
  const parts = []
  if (units.length) parts.push(`${listed(units)} ${units.length === 1 ? 'unit' : 'units'}`)
  if (spaces.length) parts.push(`${listed(spaces)} ft parking ${spaces.length === 1 ? 'space' : 'spaces'}`)
  return listed(parts)
}

// Each special as its two parts, for the boxed list on the home page and the cards:
// { name: "First 3 Months 60% Off New Tenants Only", sizes: "on 8' × 10' and 10' × 10' units" }
export const specialParts = (specials = []) => specials.map((s) => ({ name: s.name, sizes: `on ${specialSizes(s)}` }))

// One line per special, Cubby's own name for it and the sizes it is on:
// "Special: First 3 Months 60% Off New Tenants Only, on 8' × 10' and 10' × 10' units".
export const specialLines = (specials = []) => specials.map((s) => `Special: ${s.name}, on ${specialSizes(s)}`)
