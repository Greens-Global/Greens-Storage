import { money } from '../../lib/inventory.js'
import { facilityLine } from '../../lib/priceLines.js'
import { tel } from '../../lib/site.js'
import { cx, lede, wrap } from '../../lib/ui.js'
import Button from '../Button.jsx'
import FeeNote from '../FeeNote.jsx'
import Icon from '../Icon.jsx'
import Gallery from './Gallery.jsx'

const FACT = 'flex items-start gap-2.5 text-[15.5px]'
const FACT_ICON = 'mt-[3px] flex-none text-lime-deep'
// Directions and the phone number share a line on a phone.
const HALF = 'max-[560px]:flex-auto max-[560px]:justify-center max-[560px]:gap-1.5 max-[560px]:px-3 max-[560px]:text-[14px]'
const FACTS_BOX = 'mt-2 grid w-full gap-4 rounded-card border border-line bg-paper p-[clamp(18px,2vw,26px)]'

// "Storage units from $79 a month. Vehicle parking from $289.50." With a Cubby key it is
// today's, written by src/scripts/live-prices.js; the page itself is printed with no price.
function PriceLine({ slug, stock, live }) {
  if (live) {
    return (
      <span className="live-slot" data-live-top={slug}>
        Call us for today’s prices.
      </span>
    )
  }
  const price = (n) => (n == null ? null : money(n))
  return facilityLine({ units: price(stock.unitsFrom), vehicles: price(stock.vehiclesFrom), garagesOnly: !stock.hasSpaces })
}

// Today's hours as two lines, because they are different things: the office is when
// someone is there to help, the gate is when your code works. The page prints the
// standing hours; src/scripts/facility-page.js rewrites them for the moment it is read
// ("Open until 5:30 PM"), changes the label to "Today's hours" and puts "Open now" (or
// "Closed now") beside it, in bold green like the "All hours" link.
//   hours  { gate, office }: each a seven-day week from src/lib/hours.js
function TodaysHours({ location: l, hours }) {
  const office = l.office.filter(([, time]) => !/closed/i.test(time)).map(([days, time]) => `${days}, ${time}`)
  return (
    <div data-open-now="" data-gate={JSON.stringify(hours.gate)} data-office={JSON.stringify(hours.office)} data-has-office={String(l.hasOffice)}>
      <p>
        <strong data-hours-title="">Hours</strong>
        <span data-open-state="" hidden>
          {' · '}
          <strong data-open-text="" className="text-lime-deep"></strong>
        </span>
        {' · '}
        <a href="#hours" className="font-semibold text-lime-deep underline-offset-4 hover:underline">
          All hours
        </a>
      </p>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3">
        <dt className="text-slate">{l.desk.hours}</dt>
        <dd data-hours-line="office">{office.join('; ')}</dd>
        <dt className="text-slate">Gate</dt>
        <dd data-hours-line="gate">{l.access}</dd>
      </dl>
      {l.accessExtra && <p className="text-[14.5px] text-slate">{l.accessExtra}</p>}
    </div>
  )
}

// Top of a facility's page: where you are across the top, then the facility's name, one
// sentence on what is here, the three facts people come for (is it open, where is it, what
// does it cost) and the three things they do next (see prices, call, get directions).
// Photos on the right, as tall as the left side, so both columns start at the name and end
// at the buttons.
//   stock          the facility's sizes and prices (src/lib/inventory.js)
//   live           the site has a Cubby key, so its prices come from Cubby
//   hours          { gate, office }: each a seven-day week from src/lib/hours.js
//   fullAddress    street, city, state and ZIP on one line
//   directionsUrl  Google Maps directions to the facility
export default function FacilityTop({ location: l, stock, live, hours, fullAddress, directionsUrl }) {
  return (
    <section className="relative overflow-hidden bg-white pb-[clamp(28px,3vw,44px)] pt-[calc(var(--spacing-header)_+_clamp(28px,3.5vw,48px))]">
      <nav aria-label="Breadcrumb" className={cx(wrap, 'pb-3')}>
        <ol className="flex items-center text-[14px] font-semibold text-slate">
          <li>
            {/* py-3: a taller tap area that does not move the line. */}
            <a href="/locations/" className="py-3 hover:text-ink">
              Locations
            </a>
          </li>
          <li className="before:mx-2.5 before:text-mute before:content-['/']">
            <a href={l.url} aria-current="page" className="py-3 text-ink">
              {l.city}
            </a>
          </li>
        </ol>
      </nav>
      <div
        className={cx(
          wrap,
          'relative grid grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] items-stretch gap-x-[clamp(28px,4vw,56px)] gap-y-7',
          'max-[1000px]:grid-cols-1 max-[1000px]:items-start',
        )}
      >
        <div className="grid min-w-0 content-start justify-items-start gap-3">
          <h1 className="text-[clamp(30px,3.4vw,48px)]">Greens Storage {l.city}</h1>
          <p className="-mt-1 text-[15px] font-semibold text-slate">{l.headline}</p>
          {/* For someone who looked at a size before coming here: filled in, and shown, by
              src/scripts/facility-page.js. The facility's name always comes first. */}
          <p className="text-[15px]" data-size-here="" data-city={l.city} hidden>
            <span data-size-words=""></span>{' '}
            <a href="#units" className="font-semibold text-lime-deep underline underline-offset-4">See it</a>
          </p>
          {l.intro && <p className={lede}>{l.intro}</p>}
          {l.rating && (
            <p className="text-[15px] font-semibold">
              <span aria-hidden="true" className="text-star">
                ★{' '}
              </span>
              <a href="#reviews" className="underline decoration-line underline-offset-4 hover:decoration-lime-deep">
                {l.rating.value} from {l.rating.count} {l.rating.source} reviews
              </a>
            </p>
          )}
          {/* The facts and the three next steps in one box, apart from the name and intro above. */}
          <div className={FACTS_BOX}>
            <ul className="grid gap-2.5">
              <li className={FACT}>
                <Icon name="clock" size={18} className={FACT_ICON} />
                <TodaysHours location={l} hours={hours} />
              </li>
              <li className={FACT}>
                <Icon name="map-pin" size={18} className={FACT_ICON} />
                <a href={directionsUrl} target="_blank" rel="noreferrer" className="underline-offset-4 hover:underline">
                  {fullAddress}
                </a>
              </li>
              {stock.from != null && (
                <li className={FACT}>
                  <Icon name="credit-card" size={18} className={FACT_ICON} />
                  <span>
                    <PriceLine slug={l.slug} stock={stock} live={live} />
                    <FeeNote className="pt-0.5" />
                  </span>
                </li>
              )}
            </ul>
            {/* On a phone: sizes across the card, then Directions and the phone number side by side
                under it (stacked where the two do not fit). */}
            <div className="flex flex-wrap gap-3 border-t border-line pt-4 max-[560px]:gap-2.5">
              {/* data-bar-twin: the phone bar's Sizes and prices waits while this one is on screen. */}
              <Button href="#units" data-bar-twin="" className="max-[560px]:w-full max-[560px]:justify-center">
                See sizes and prices <Icon name="arrow-right" size={18} />
              </Button>
              <Button href={tel(l.phone)} variant="ghost" aria-label={`Call Greens Storage ${l.city} at ${l.phone}`} className={cx(HALF, 'max-[560px]:order-1')}>
                <Icon name="phone" size={18} /> {l.phone}
              </Button>
              <Button href={directionsUrl} variant="ghost" target="_blank" rel="noreferrer" className={HALF}>
                <Icon name="navigation" size={18} /> Directions
              </Button>
            </div>
          </div>
        </div>
        <div className="min-w-0">
          <Gallery photos={l.photos} city={l.city} fill />
        </div>
      </div>
    </section>
  )
}
