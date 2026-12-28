// The questions people ask about one facility, answered from that facility's own entry in
// src/data/locations.js and its sizes in src/data/inventory.js. Nothing here is typed
// per facility, so an answer can never drift from the hours or prices shown above it.
import { money, pricesAsOf } from './inventory.js'
import { costWords } from './priceLines.js'
import { joinList } from './site.js'

const officeLine = (office) => office.map(([days, hours]) => (hours === 'Closed' ? `closed ${days}` : `${days} ${hours}`)).join(', ')

// → [{ question, answer, lead }]
//   live  the site has a Cubby key: the cost answer opens with a sentence of its own (lead),
//         which src/scripts/live-prices.js rewrites with today's rents
//   lead  { slug, text }, only on that answer
export function facilityQuestions(l, stock, { live = false } = {}) {
  const items = []
  const add = (question, answer, lead) => items.push({ question, answer, ...(lead && { lead }) })

  add(
    `What are the hours at Greens Storage ${l.city}?`,
    `The gate opens with your own code ${l.access.replace('Daily ', 'daily, ')}. ${l.desk.open} ${officeLine(l.office)}.${l.accessExtra ? ` ${l.accessExtra}` : ''}`,
  )

  if (stock.from != null) {
    const price = (n) => (n == null ? null : money(n))
    const saved = costWords({ units: price(stock.unitsFrom), spaces: price(stock.spacesFrom), garages: price(stock.garagesFrom) })
    add(
      `How much does storage cost in ${l.city}?`,
      `${live ? '' : `On ${pricesAsOf}, ${saved}. `}There is a One-Time $25.00 Administrative Fee at move-in, and what you store must be covered: by one of our protection plans, $14 or $25 a month, or by your own insurance. ${l.desk.confirms.replace(/^./, (c) => c.toUpperCase())} the price for your move-in date.`,
      live && { slug: l.slug, text: 'The monthly rent depends on the size and the kind of space.' },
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
