// The questions people ask about one facility, answered from that facility's own entry in
// src/data/locations.js and its sizes in src/data/inventory.js. Nothing here is typed
// per facility, so an answer can never drift from the hours or prices shown above it.
import { money, pricesAsOf } from './inventory.js'
import { joinList } from './site.js'

const officeLine = (office) => office.map(([days, hours]) => (hours === 'Closed' ? `closed ${days}` : `${days} ${hours}`)).join(', ')

// → [{ question, answer }]
export function facilityQuestions(l, stock) {
  const items = []
  const add = (question, answer) => items.push({ question, answer })

  add(
    `What are the hours at Greens Storage ${l.city}?`,
    `The gate opens with your own code ${l.access.replace('Daily ', 'daily, ')}. ${l.desk.open} ${officeLine(l.office)}.${l.accessExtra ? ` ${l.accessExtra}` : ''}`,
  )

  if (stock.from != null) {
    const parts = []
    if (stock.unitsFrom != null) parts.push(`storage units start at ${money(stock.unitsFrom)} a month`)
    if (stock.spacesFrom != null) parts.push(`vehicle parking starts at ${money(stock.spacesFrom)} a month`)
    if (stock.garagesFrom != null) parts.push(`enclosed garages start at ${money(stock.garagesFrom)} a month`)
    add(
      `How much does storage cost in ${l.city}?`,
      `On ${pricesAsOf}, ${joinList(parts)}. There is a One-Time $25.00 Administrative Fee at move-in, and what you store must be covered: by one of our protection plans, $14 or $25 a month, or by your own insurance. ${l.desk.confirms.replace(/^./, (c) => c.toUpperCase())} the price for your move-in date.`,
    )
  }

  if (stock.hasVehicles) {
    const kinds = []
    if (stock.hasSpaces) kinds.push(stock.hasCovered ? 'open and covered parking spaces' : 'open parking spaces')
    if (stock.hasGarages) kinds.push('enclosed drive-up garages')
    const extra = stock.hasPullThrough ? ' Some are pull-through, so there is no backing in.' : ''
    add(
      `How long an RV, boat or trailer can I store in ${l.city}?`,
      `Up to about ${stock.longest} feet. This facility has ${joinList(kinds)}.${extra} Measure bumper to hitch, including the tongue, ladder and spare, and pick the next length up.`,
    )
  } else {
    add(`Can I park an RV or boat in ${l.city}?`, 'This facility has storage units only. Our other facilities have vehicle parking: see RV and boat storage for lengths and prices.')
  }

  if (stock.hasUnits) {
    add(
      `Is there climate-controlled storage in ${l.city}?`,
      stock.hasClimate
        ? 'Yes. The price list marks which sizes are climate controlled.'
        : 'No, the units at this facility are not climate controlled. Our Escondido facility has climate-controlled units.',
    )
  }

  add(
    `What do I need to rent in ${l.city}?`,
    'A government-issued ID such as a driver’s license, state ID or passport. Leases are month-to-month, and we ask for 10 days’ notice before you move out.',
  )
  return items
}
