import { cx, section, wrap } from '../../lib/ui.js'
import FeeNote from '../FeeNote.jsx'
import Icon from '../Icon.jsx'
import LocationsMap from '../LocationsMap.jsx'

// One row of the list. It takes the paper colour on hover, and while the matching pin
// is hovered on the map: src/scripts/home.js finds the rows by "loc-row" and data-slug
// and adds "on".
const ROW =
  "loc-row group/row grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 border-b border-line px-4 py-[13px] [grid-template-areas:'city_arrow'_'meta_arrow'] " +
  // On a phone the arrow sits beside the name, and the rest takes the whole width.
  "max-[560px]:[grid-template-areas:'city_arrow'_'meta_meta'] " +
  'transition-colors duration-150 hover:bg-paper [&.on]:bg-paper'
const DETAIL = 'inline-flex items-center gap-1.5 text-[14px] text-slate'
const DETAIL_ICON = 'text-lime-deep'
// The sizes on special as price tags (filled in by src/scripts/live-prices.js).
const SPECIAL = 'mt-1.5 basis-full'

function LocationRow({ location: l }) {
  return (
    <a href={l.url} className={ROW} data-slug={l.slug}>
      <span className="font-display text-[clamp(21px,1.9vw,26px)] font-extrabold leading-[1.1] [grid-area:city]">{l.city}</span>
      {/* Address and phone share a line where there is room, and wrap where there isn't. */}
      <span className="flex flex-wrap gap-x-[18px] gap-y-0.5 [grid-area:meta]">
        <span className={DETAIL}>
          <Icon name="map-pin" size={14} className={DETAIL_ICON} /> {l.address}, {l.cityLine}
        </span>
        <span className={DETAIL}>
          <Icon name="phone" size={14} className={DETAIL_ICON} /> {l.phone}
        </span>
        {/* The snapshot's rate; src/scripts/live-prices.js puts Cubby's live one in its place. */}
        {l.fromLine && (
          <span className="text-[14px] font-semibold text-lime-deep" data-live-from={l.slug}>
            {l.fromLine}
          </span>
        )}
        {l.rating && (
          <span className={DETAIL}>
            <span aria-hidden="true" className="text-star">
              ★
            </span>
            {l.rating.value} from {l.rating.count} {l.rating.source} reviews
          </span>
        )}
        {/* Filled in, and shown, by src/scripts/live-prices.js when Cubby has a special here. */}
        <span className={SPECIAL} data-live-deals={l.slug} hidden></span>
      </span>
      <Icon
        name="arrow-right"
        size={20}
        className="self-center [grid-area:arrow] [transition:translate_0.2s_var(--ease-brand)] group-hover/row:translate-x-1 group-hover/row:text-lime-deep"
      />
    </a>
  )
}

// Every location as a list on the left, each with its lowest monthly rate (fromLine),
// and on a map on the right; pointing at one marks the other. Its own section after the
// band of steps, with the heading centred over both.
export default function HomeLocations({ locations }) {
  return (
    <section className={cx(section, 'bg-white')} data-locs="">
      <h2 className={cx(wrap, 'mb-[clamp(20px,2.4vw,32px)] text-center text-h-md')}>Our storage facilities</h2>
      <div className={cx(wrap, 'grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-stretch gap-[clamp(28px,4vw,56px)] max-[960px]:grid-cols-[1fr]')}>
        <div className="grid content-start gap-3">
          <ul className="border-t border-line">
            {locations.map((l) => (
              <li key={l.slug}>
                <LocationRow location={l} />
              </li>
            ))}
          </ul>
          <FeeNote />
        </div>
        <div className="relative flex min-h-[420px] max-[600px]:min-h-[320px]">
          {/* The map has a pin for every facility to tab through; this steps over it. */}
          <a
            href="#home-reviews"
            className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-[500] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-[14px] focus:font-bold focus:text-white"
          >
            Skip the map
          </a>
          <LocationsMap fit="flex" />
        </div>
      </div>
    </section>
  )
}
