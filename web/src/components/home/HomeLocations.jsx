import { reveal } from '../../lib/motion.js'
import { cx, wrap } from '../../lib/ui.js'
import Icon from '../Icon.jsx'
import LocationsMap from '../LocationsMap.jsx'
import SplitHeading from '../SplitHeading.jsx'

const ROW_STAGGER = 0.05

// One row of the list. A paper-coloured fill sweeps in from the left on hover, and
// while the matching pin is hovered on the map: src/scripts/home.js finds the rows by
// "loc-row" and data-slug and adds "on".
const ROW =
  "loc-row group/row relative isolate grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 overflow-hidden border-b border-line px-4 py-[13px] [grid-template-areas:'city_arrow'_'meta_arrow'] " +
  "before:absolute before:inset-0 before:z-[-1] before:origin-left before:scale-x-0 before:bg-paper before:content-[''] before:[transition:scale_0.5s_var(--ease-brand)] " +
  'hover:before:scale-x-100 [&.on]:before:scale-x-100'
const DETAIL = 'inline-flex items-center gap-1.5 text-[14px] text-slate'
const DETAIL_ICON = 'text-lime-deep'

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
        {l.fromLine && <span className="text-[14px] font-semibold text-lime-deep">{l.fromLine}</span>}
      </span>
      <Icon
        name="arrow-right"
        size={20}
        className="self-center [grid-area:arrow] [transition:translate_0.4s_var(--ease-brand),rotate_0.4s_var(--ease-brand)] group-hover/row:translate-x-1.5 group-hover/row:-rotate-45 group-hover/row:text-lime-deep"
      />
    </a>
  )
}

// Every location as a list on the left, each with its lowest monthly rate (fromLine),
// and on a map on the right; hovering one highlights the other. It follows the three steps directly, so its top padding is
// set here instead of using the standard section spacing.
export default function HomeLocations({ locations, network }) {
  return (
    <section className="relative bg-white pb-section pt-[clamp(28px,3vw,40px)]" data-locs="">
      <div className={cx(wrap, 'grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-stretch gap-[clamp(28px,4vw,56px)] max-[960px]:grid-cols-[1fr]')}>
        <div className="grid gap-3">
          <SplitHeading text={`${network.CountWord} yards. One standard.`} className="text-h-lg" highlight={[3, 4]} />
          <ul className="border-t border-line">
            {locations.map((l, i) => (
              <li key={l.slug} {...reveal(Math.round(i * ROW_STAGGER * 100) / 100)}>
                <LocationRow location={l} />
              </li>
            ))}
          </ul>
        </div>
        <div className="relative flex min-h-[420px] max-[600px]:min-h-[320px]">
          {/* The map has a pin for every yard to tab through; this steps over it. */}
          <a
            href="#storage-types"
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
