import { wrap } from '../../lib/ui.js'
import FeeNote from '../FeeNote.jsx'
import Icon from '../Icon.jsx'

const CARD =
  'group/card flex items-center gap-3.5 rounded-card border border-line bg-white p-2 pr-3.5 ' +
  '[transition:border-color_0.2s,box-shadow_0.2s] hover:border-ink/30 hover:shadow-[0_8px_22px_-14px_rgb(16_18_14/0.35)]'
// A small "Special" pill beside the city, shown by src/scripts/live-prices.js when Cubby has one there.
const SPECIAL_TAG = 'rounded-full bg-special px-2 py-0.5 text-[10.5px] font-bold uppercase leading-[1.4] tracking-[0.04em] text-marigold'

// The other facilities as small cards at the foot of a location page: a photo, the city
// and its region, and the lowest monthly rate. The rate starts as the snapshot's and
// src/scripts/live-prices.js puts Cubby's live one in its place, with a "Special" pill
// beside the city when the facility has a special.
//   locations  every facility except the one being shown, each with a "from" line
export default function OtherLocations({ locations }) {
  if (locations.length === 0) return null
  return (
    <section className="relative pb-section pt-[clamp(8px,1.5vw,20px)]">
      <div className={wrap}>
        <h2 className="text-h-sm">Other facilities</h2>
        <div className="mt-4 grid grid-cols-4 gap-3 max-[1100px]:grid-cols-2 max-[560px]:grid-cols-1">
          {locations.map((other) => (
            <a href={other.url} className={CARD} key={other.slug}>
              <img
                src={other.photos[0].thumb}
                alt=""
                width="76"
                height="76"
                loading="lazy"
                className="size-[76px] flex-none rounded-xl object-cover"
              />
              <div className="grid min-w-0 flex-1 leading-[1.3]">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <strong className="font-display text-[17px]">{other.city}</strong>
                  <span className={SPECIAL_TAG} data-live-special-tag={other.slug} hidden></span>
                </span>
                <span className="text-[13px] text-slate">{other.region}</span>
                {other.fromLine && (
                  <span className="text-[13.5px] font-semibold text-lime-deep" data-live-from={other.slug}>
                    {other.fromLine}
                  </span>
                )}
              </div>
              <Icon name="arrow-right" size={18} className="flex-none text-lime-deep [transition:translate_0.2s_var(--ease-brand)] group-hover/card:translate-x-1" />
            </a>
          ))}
        </div>
        {locations.some((other) => other.fromLine) && <FeeNote className="pt-3" />}
      </div>
    </section>
  )
}
