import { ADMIN_FEE, adminFee } from '../../data/brand.js'
import { firstMonth, money, pricesAsOf } from '../../lib/inventory.js'
import { tel } from '../../lib/site.js'
import { button, cx, section, wrap } from '../../lib/ui.js'
import Icon from '../Icon.jsx'
import PriceList from './PriceList.jsx'

// This facility's specials, the same pale green box as the home page and the location cards.
// On a wide screen each special keeps to one line, and the box is as wide as its words.
const SPECIALS_BOX =
  'specials-panel flex w-fit items-start gap-2.5 rounded-card border border-lime/30 bg-lime-wash px-4 py-3 text-[14px] leading-[1.45] min-[1200px]:whitespace-nowrap max-[1199px]:max-w-[34rem] max-[1023px]:max-w-none'
const liveIntro = (desk) => `Live prices for the sizes open to rent today. Rent one online in a few minutes, or ${desk.call} and our team will help you choose.`

// The list itself is drawn in the browser from Cubby's live prices (src/scripts/live-units.js,
// rules in src/lib/cubbyUnits.js): every price to the cent, checked before it is shown,
// Rent straight to the checkout. Until it arrives the box shows the shape of the rows; if
// Cubby does not answer, a way to reach us instead of prices.
const SKELETON_ROW = 'grid grid-cols-[minmax(0,1fr)_9rem_6rem] items-center gap-8 border-b border-line py-5 max-[760px]:grid-cols-[minmax(0,1fr)_8rem]'
const BAR = 'block h-4 animate-pulse rounded bg-line'
//   garages  enclosed garage sizes ("15x40") to list under parking too: stock.parkingGarages
function LiveUnits({ cubbyId, phone, leadsWithParking, garages, desk }) {
  return (
    <div
      data-live-units
      data-facility={cubbyId}
      data-garages={JSON.stringify(garages)}
      data-fee={ADMIN_FEE * 100}
      data-phone={phone}
      data-lead={leadsWithParking ? 'parking' : 'units'}
      className="grid gap-10"
    >
      <div data-live-list aria-busy="true" className="grid gap-10">
        <ul className="border-t border-ink/70" aria-label="Loading live prices">
          {[0, 1, 2, 3].map((i) => (
            <li className={SKELETON_ROW} key={i}>
              <span className="grid gap-2">
                <span className={cx(BAR, 'h-6 w-28')} />
                <span className={cx(BAR, 'w-48')} />
              </span>
              <span className={cx(BAR, 'h-6 justify-self-end max-[760px]:hidden')} />
              <span className={cx(BAR, 'h-10')} />
            </li>
          ))}
        </ul>
      </div>
      <div data-live-failed hidden className="grid max-w-[60ch] gap-3">
        <p>Live prices could not be loaded just now. Check availability below, or {desk.call} and we&apos;ll get right back to you.</p>
        <p className="flex flex-wrap gap-3">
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
function StartCost({ stock, desk }) {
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
        {stock.hasUnits || stock.hasGarages ? `Storage units also need a lock that meets our specifications. ${desk.lock} ` : ''}
        {example}
      </p>
      <p>
        Prices are our online monthly rates on {pricesAsOf} and can change. A size on this list is a size this facility has, not a promise that one
        is open today: {desk.confirms} what is open and the price for your move-in date.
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

// The sizes at this facility. With a Cubby key they come live from Cubby: the sizes open
// to rent today, with prices and online rental. Without one the page lists the facility's sizes in four
// groups with their standard rates, and each group leads to the request form.
//   stock         the facility's sizes and prices (src/lib/inventory.js)
//   hasCubby      whether a Cubby key is set (decided by the page)
//   nearestUnits  the nearest facility with storage units, for one that has none
export default function UnitsSection({ location: l, stock, hasCubby, nearestUnits }) {
  const shown = lists(stock).filter((list) => list.groups.length > 0)
  return (
    <section className={cx(section, 'scroll-mt-[var(--spacing-header)]', hasCubby && 'pt-[clamp(32px,3.4vw,52px)]')} id="units">
      <div className={cx(wrap, 'grid gap-8')}>
        {hasCubby ? (
          // The heading, what the list is and the fee on the left; this facility's specials
          // from Cubby beside them (src/scripts/live-prices.js fills and shows the box).
          <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,auto)] items-end gap-x-10 gap-y-4 max-[1023px]:grid-cols-1">
            <div className="grid gap-2">
              <h2 className="text-h-lg">Sizes and prices in {l.city}</h2>
              <p className="max-w-[62ch] text-slate">{liveIntro(l.desk)}</p>
              <p className="text-[15px] font-semibold">Monthly rent, plus a {adminFee} at move-in.</p>
            </div>
            <p className={SPECIALS_BOX} data-live-special={l.slug} hidden></p>
          </div>
        ) : (
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
            <h2 className="text-h-lg">Sizes and prices in {l.city}</h2>
            {shown.length > 1 && (
              <nav aria-label="Jump to a kind of space" className="flex flex-wrap gap-x-5 gap-y-1 text-[15px] font-semibold">
                {shown.map((g) => (
                  <a href={`#${g.id}`} className="text-lime-deep underline-offset-4 hover:underline" key={g.id}>
                    {g.title}
                  </a>
                ))}
              </nav>
            )}
          </div>
        )}
        {hasCubby ? (
          <LiveUnits cubbyId={l.cubbyId} phone={l.phone} leadsWithParking={stock.vehicleLed} garages={stock.parkingGarages} desk={l.desk} />
        ) : (
          <>
            {/* The fee, once, before the prices: nobody should meet it for the first time at the office. */}
            <p className="max-w-[78ch] text-[15.5px]">
              Online monthly rates, plus a {adminFee} at move-in. Checking availability costs nothing and commits you to nothing.
            </p>
            {shown.map((g) => (
              <PriceList {...g} city={l.city} key={g.id} />
            ))}
            {stock.unitGroups.length === 0 && <NoUnits city={l.city} nearest={nearestUnits} />}
            <StartCost stock={stock} desk={l.desk} />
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
