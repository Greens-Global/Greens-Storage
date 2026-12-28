import { mapPrices } from '../../lib/inventory.js'
import { tel } from '../../lib/site.js'
import FeeNote from '../FeeNote.jsx'
import Icon from '../Icon.jsx'

// The whole card clicks through to the facility (the "Sizes and prices" link stretches
// over it); the phone link sits above that. Hovering the card, or its pin on the map
// (src/scripts/locations.js adds "on"), darkens its border.
const CARD =
  'loc-card group/card relative grid grid-cols-[132px_minmax(0,1fr)] overflow-hidden rounded-card border border-line bg-white ' +
  'transition-colors duration-150 hover:border-ink/40 ' +
  'max-[640px]:grid-cols-1'
const META_ITEM = 'inline-flex items-center gap-1.5'
const META_ICON = 'flex-none text-lime-deep'

// A facility as one slim row: photo, name and county, address and gate hours on a
// line, then what it has and what it costs, with the link. Five rows fit beside the map.
//   live  the site has a Cubby key, so its prices come from Cubby
export default function LocationCard({ location: l, live }) {
  // "Storage units from $79 · Vehicle parking from $289.50, up to 50 ft": what the facility has
  // and its lowest monthly rates, the same lines as its map card. With a Cubby key it is
  // printed without the rates; src/scripts/live-prices.js adds them, and the sizes on special.
  const offer = mapPrices(l.slug, undefined, { priced: !live }).lines.join(' · ')
  return (
    <div className={CARD}>
      {/* Beside the details on a computer; on a phone a short band across the top, so the
          name, prices and specials get the full width. */}
      <div className="relative overflow-hidden bg-paper-2 max-[640px]:h-[120px]">
        <img
          className="absolute inset-0 h-full w-full object-cover"
          src={l.photos[0].thumb}
          srcSet={l.photos[0].srcset || undefined}
          sizes={l.photos[0].srcset ? '(max-width: 640px) calc(100vw - 40px), 132px' : undefined}
          alt=""
          width="132"
          height="110"
          loading="lazy"
        />
      </div>
      <div className="grid content-center gap-1.5 py-3 pl-4 pr-3.5">
        <div className="flex items-center gap-2.5 max-[640px]:flex-wrap max-[640px]:gap-x-2.5 max-[640px]:gap-y-1.5">
          <h2 className="text-[20px] leading-[1.15]">{l.city}</h2>
          <span className="whitespace-nowrap text-[13.5px] font-semibold text-lime-deep">{l.region}</span>
          {/* Filled in by src/scripts/locations.js after a ZIP code or town search. */}
          <span className="whitespace-nowrap text-[13.5px] font-semibold text-lime-deep" data-miles="" hidden></span>
          <a
            href={tel(l.phone)}
            className="relative z-[1] ml-auto inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-full bg-ink px-3.5 py-1.5 text-[13.5px] font-semibold text-white max-[640px]:ml-0 max-[640px]:min-h-11"
            aria-label={`Call Greens Storage ${l.city} at ${l.phone}`}
          >
            <Icon name="phone" size={14} className="text-lime" /> {l.phone}
          </a>
        </div>
        <p className="flex flex-wrap gap-x-4 gap-y-0.5 text-[13.5px] text-slate">
          <span className={META_ITEM}>
            <Icon name="map-pin" size={14} className={META_ICON} /> {l.address}, {l.cityLine}
          </span>
          <span className={META_ITEM}>
            <Icon name="clock" size={14} className={META_ICON} /> Gate {l.access.replace('Daily ', '')}
          </span>
          {l.rating && (
            <span className={META_ITEM}>
              <span aria-hidden="true" className="flex-none text-star">
                ★
              </span>
              {l.rating.value} from {l.rating.count} {l.rating.source} reviews
            </span>
          )}
        </p>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
          <div>
            {/* The sizes on special as price tags: the regular rent crossed out, the special
                rent under it (filled in by src/scripts/live-prices.js). */}
            <p className="mb-1.5" data-live-deals={l.slug} hidden></p>
            <p className="text-[13.5px] font-semibold" data-live-offer={l.slug}>
              {offer}
            </p>
            {/* On every card, as the old site had it under each store's prices. */}
            {offer && <FeeNote className="text-[12.5px]" />}
          </div>
          <a
            href={l.url}
            className="inline-flex min-h-11 items-center gap-1.5 text-[14px] font-bold text-lime-deep after:absolute after:inset-0 after:content-['']"
          >
            Sizes and prices<span className="sr-only"> in {l.city}</span>
            <Icon name="arrow-right" size={15} />
          </a>
        </div>
      </div>
    </div>
  )
}
