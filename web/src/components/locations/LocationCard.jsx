import { money, yardInventory } from '../../lib/inventory.js'
import { tel } from '../../lib/site.js'
import Icon from '../Icon.jsx'

// The whole card clicks through to the location (the "View location" link stretches
// over it); the phone link sits above that. The card lifts on hover, which is why the
// scroll-in reveal is on the <li> around it and not on the card.
const CARD =
  'group/card relative grid grid-cols-[132px_minmax(0,1fr)] overflow-hidden rounded-card border border-line bg-white ' +
  '[transition:translate_0.5s_var(--ease-brand),box-shadow_0.5s_var(--ease-brand),border-color_0.3s] ' +
  'hover:-translate-y-0.5 hover:border-lime-deep/35 hover:shadow-[0_14px_32px_rgba(18,20,24,0.1)] ' +
  'max-[640px]:grid-cols-[96px_minmax(0,1fr)]'
const META_ITEM = 'inline-flex items-center gap-1.5'
const META_ICON = 'flex-none text-lime-deep'

// "Storage units from $79 · Vehicle parking from $159, up to 50 ft": what the yard has
// and its lowest monthly rates, from its own price list.
function offerLine(stock) {
  const parts = []
  if (stock.unitsFrom != null) parts.push(`Storage units from ${money(stock.unitsFrom)}`)
  if (stock.vehiclesFrom != null) parts.push(`${stock.hasSpaces ? 'Vehicle parking' : 'RV garages'} from ${money(stock.vehiclesFrom)}, up to ${stock.longest} ft`)
  return parts.join(' · ')
}

// A location as one slim row: photo, name and county, address and gate hours on a
// line, then what it has and what it costs, with the link. Five rows fit beside the map.
export default function LocationCard({ location: l }) {
  const offer = offerLine(yardInventory(l.slug))
  return (
    <div className={CARD}>
      <div className="relative overflow-hidden bg-paper-2">
        <img
          className="absolute inset-0 h-full w-full object-cover [transition:scale_1.2s_var(--ease-brand)] group-hover/card:scale-[1.08]"
          src={l.photos[0].thumb}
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
        </p>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
          <p className="text-[13.5px] font-semibold">{offer}</p>
          <a
            href={l.url}
            className="inline-flex items-center gap-1.5 text-[14px] font-bold text-lime-deep after:absolute after:inset-0 after:content-['']"
          >
            Sizes and prices<span className="sr-only"> in {l.city}</span>
            <Icon name="arrow-right" size={15} className="[transition:translate_0.4s_var(--ease-brand)] group-hover/card:translate-x-[5px]" />
          </a>
        </div>
      </div>
    </div>
  )
}
