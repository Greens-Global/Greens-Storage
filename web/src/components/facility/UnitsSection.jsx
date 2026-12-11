import { adminFee } from '../../data/brand.js'
import { firstMonth, money, pricesAsOf } from '../../lib/inventory.js'
import { tel } from '../../lib/site.js'
import { button, cx, section, wrap } from '../../lib/ui.js'
import Icon from '../Icon.jsx'
import PriceList from './PriceList.jsx'

const LIVE_INTRO =
  'Live prices and availability. Pick a size and rent or reserve it online in a few minutes, or call the office and our team will help you choose.'

// Cubby draws the unit list and runs the rental. The box keeps room for it while its
// script loads, so the page below does not jump; the fallback shows only if the script
// never arrives (src/styles/cubby.css).
function LiveUnits({ cubbyId, phone }) {
  return (
    <div className="cubby-box relative min-h-[320px]">
      <cubby-facility facility={cubbyId} layout="list"></cubby-facility>
      <div className="cubby-fallback">
        <p>Live prices are taking longer than usual to load. Check availability below, or call the office and we&apos;ll get right back to you.</p>
        <p className="flex flex-wrap gap-3 pt-2">
          <a href="#request" className={button({ size: 'sm' })}>
            Check availability
          </a>
          <a href={tel(phone)} className={button({ variant: 'ghost', size: 'sm' })}>
            <Icon name="phone" size={16} /> {phone}
          </a>
        </p>
      </div>
    </div>
  )
}

// The two kinds of space a facility can have, each sorted into Small, Medium, Large and
// Extra large, in the order this facility should show them: a facility that is mainly parking
// leads with parking.
function lists(stock) {
  const units = {
    id: 'storage-units',
    title: 'Storage units',
    groups: stock.unitGroups,
    note: 'Width × depth in feet. Sizes are approximate.',
  }
  const spaces = {
    id: 'vehicle-parking',
    title: 'RV, boat and vehicle parking',
    groups: stock.spaceGroups,
    note: 'By the longest vehicle a space takes. Measure bumper to hitch, with the tongue, ladder and spare.',
    aside: stock.hasGarages && (
      <>
        Rather park indoors? The enclosed garages are under{' '}
        <a href="#storage-units" className="font-semibold text-lime-deep underline-offset-4 hover:underline">
          Extra large storage units
        </a>
        .
      </>
    ),
  }
  return stock.vehicleLed ? [spaces, units] : [units, spaces]
}

// "A 5×5" but "An 8×10": eight, eleven and eighteen start with a vowel sound.
const article = (label) => (/^(8|11\D|18\D)/.test(label) ? 'An' : 'A')

// What a new customer pays in the first month, worked from this facility's lowest price.
function StartCost({ stock }) {
  const unit = stock.units[0]
  const space = stock.spaces[0] ?? stock.garages[0]
  const example = unit
    ? `${article(unit.label)} ${unit.label} unit at ${money(unit.from)} comes to ${money(firstMonth(unit.from).total)} to start, with the $${firstMonth(unit.from).plan} plan.`
    : space
      ? `${article(space.label)} ${space.label} space at ${money(space.from)} comes to ${money(space.from + firstMonth(space.from).admin)} to start, plus coverage.`
      : ''
  return (
    <div className="grid max-w-[78ch] gap-2 text-[15px] text-slate">
      <h3 className="text-[17px] text-ink">What the first month costs</h3>
      <p>
        The monthly rent, a {adminFee} at move-in, and coverage for what you store: one of our protection plans, $14 or $25 a month,
        or proof of your own insurance.{' '}
        {stock.hasUnits || stock.hasGarages ? 'Storage units also need a lock that meets our specifications. Bring one or buy it at the office. ' : ''}
        {example}
      </p>
      <p>
        Prices are our standard monthly rates on {pricesAsOf} and can change. A size on this list is a size this facility has, not a promise that one
        is open today: the office confirms what is open and the price for your move-in date.
      </p>
    </div>
  )
}

// A facility with parking only: say so where the unit list would be, and name the
// nearest facility that has units.
//   nearest  { city, url, miles } or null
function NoUnits({ city, nearest }) {
  return (
    <p className="max-w-[70ch] text-[15.5px]">
      There are no storage units in {city}.
      {nearest && (
        <>
          {' '}
          The nearest are in{' '}
          <a href={`${nearest.url}#units`} className="font-semibold text-lime-deep underline-offset-4 hover:underline">
            {nearest.city}
          </a>
          , {nearest.miles} away.
        </>
      )}
    </p>
  )
}

// The sizes at this facility. With a Cubby key they come live from Cubby, with prices,
// availability and online rental. Without one the page lists the facility's sizes in four
// groups with their standard rates, and each group leads to the request form.
//   stock         the facility's sizes and prices (src/lib/inventory.js)
//   hasCubby      whether a Cubby key is set (decided by the page)
//   nearestUnits  the nearest facility with storage units, for one that has none
export default function UnitsSection({ location: l, stock, hasCubby, nearestUnits }) {
  const shown = lists(stock).filter((list) => list.groups.length > 0)
  return (
    <section className={cx(section, 'scroll-mt-[var(--spacing-header)]')} id="units">
      <div className={cx(wrap, 'grid gap-8')}>
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
          <h2 className="text-h-lg">Sizes and prices in {l.city}</h2>
          {hasCubby ? (
            <p className="max-w-[46ch] text-slate">{LIVE_INTRO}</p>
          ) : (
            shown.length > 1 && (
              <nav aria-label="Jump to a kind of space" className="flex flex-wrap gap-x-5 gap-y-1 text-[15px] font-semibold">
                {shown.map((g) => (
                  <a href={`#${g.id}`} className="text-lime-deep underline-offset-4 hover:underline" key={g.id}>
                    {g.title}
                  </a>
                ))}
              </nav>
            )
          )}
        </div>
        {hasCubby ? (
          <>
            {/* Cubby's list prints the first month (rent plus the fee) as "/ month", and its
                cards cannot be changed from here, so the page says what the figure is. */}
            <p className="max-w-[78ch] text-[15.5px]">
              Prices shown are your first month: the monthly rent plus a {adminFee} at move-in.
            </p>
            <LiveUnits cubbyId={l.cubbyId} phone={l.phone} />
          </>
        ) : (
          <>
            {/* The fee, once, before the prices: nobody should meet it for the first time at the office. */}
            <p className="max-w-[78ch] text-[15.5px]">
              Standard monthly rates, plus a {adminFee} at move-in. Checking availability costs nothing and commits you to nothing.
            </p>
            {shown.map((g) => (
              <PriceList {...g} city={l.city} key={g.id} />
            ))}
            {stock.unitGroups.length === 0 && <NoUnits city={l.city} nearest={nearestUnits} />}
            <StartCost stock={stock} />
          </>
        )}
        <p className="text-[15px]">
          Not sure what fits?{' '}
          <a href="/size-guide/" className="font-semibold text-lime-deep underline-offset-4 hover:underline">
            Open the size guide
          </a>
          {stock.hasVehicles && (
            <>
              {' '}
              or{' '}
              <a href="/storage-types/rv-boat/#fit" className="font-semibold text-lime-deep underline-offset-4 hover:underline">
                find a space for your RV or boat
              </a>
            </>
          )}
          .
        </p>
      </div>
    </section>
  )
}
