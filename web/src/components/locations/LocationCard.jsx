import { tel } from '../../lib/site.js'
import Icon from '../Icon.jsx'

const TAGS_SHOWN = 4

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

// A location as one slim row: photo, name and county, address and gate hours on a
// line, then its top features with the link. Five rows fit beside the map.
export default function LocationCard({ location: l }) {
  return (
    <div className={CARD}>
      <div className="relative overflow-hidden bg-paper-2">
        <img
          className="absolute inset-0 h-full w-full object-cover [transition:scale_1.2s_var(--ease-brand)] group-hover/card:scale-[1.08]"
          src={l.photos[0].thumb}
          alt={`Greens Storage ${l.city}`}
          loading="lazy"
        />
      </div>
      <div className="grid content-center gap-1.5 py-3 pl-4 pr-3.5">
        <div className="flex items-center gap-2.5 max-[640px]:flex-wrap max-[640px]:gap-x-2.5 max-[640px]:gap-y-1.5">
          <h2 className="text-[20px] leading-[1.15]">{l.city}</h2>
          <span className="whitespace-nowrap rounded-full bg-lime-wash px-[9px] py-[3px] text-[11.5px] font-bold text-lime-deep">{l.region}</span>
          {/* Filled in by src/scripts/locations.js after a ZIP code or town search. */}
          <span className="whitespace-nowrap text-[13.5px] font-semibold text-lime-deep" data-miles="" hidden></span>
          <a
            href={tel(l.phone)}
            className="relative z-[1] ml-auto inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-ink px-3 py-1.5 text-[13.5px] font-semibold text-white max-[640px]:ml-0"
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
          <div className="flex flex-wrap gap-[5px]">
            {l.features.slice(0, TAGS_SHOWN).map((feature) => (
              <span className="rounded-full bg-paper px-[9px] py-[3px] text-[12px] font-semibold" key={feature}>
                {feature}
              </span>
            ))}
          </div>
          <a
            href={l.url}
            className="inline-flex items-center gap-1.5 text-[14px] font-bold text-lime-deep after:absolute after:inset-0 after:content-['']"
          >
            View location
            <Icon name="arrow-right" size={15} className="[transition:translate_0.4s_var(--ease-brand)] group-hover/card:translate-x-[5px]" />
          </a>
        </div>
      </div>
    </div>
  )
}
