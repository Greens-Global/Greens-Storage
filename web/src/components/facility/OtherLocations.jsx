import { wrap } from '../../lib/ui.js'
import FeeNote from '../FeeNote.jsx'
import Icon from '../Icon.jsx'

const CARD =
  'group/card flex items-center gap-3.5 rounded-card border border-line py-2.5 pl-2.5 pr-4 transition-colors duration-150 hover:bg-white'

// Row of small links to the other facilities, at the foot of a location page.
//   locations  every facility except the one being shown, each with a "from" line
export default function OtherLocations({ locations }) {
  if (locations.length === 0) return null
  return (
    <section className="relative pb-section pt-[clamp(28px,3vw,40px)]">
      <div className={wrap}>
        <h2 className="text-h-sm">Other facilities</h2>
        <div className="mt-5 grid grid-cols-4 gap-3.5 max-[1000px]:grid-cols-2 max-[600px]:grid-cols-[1fr]">
          {locations.map((other) => (
            <a href={other.url} className={CARD} key={other.slug}>
              <img src={other.photos[0].thumb} alt="" width="64" height="64" loading="lazy" className="size-16 rounded-xl object-cover" />
              <div className="grid flex-1 leading-[1.3]">
                <strong className="font-display text-[18px]">{other.city}</strong>
                <span className="text-[13px] text-slate">{other.fromLine || other.region}</span>
              </div>
              <Icon name="arrow-right" size={18} className="text-lime-deep [transition:translate_0.2s_var(--ease-brand)] group-hover/card:translate-x-1" />
            </a>
          ))}
        </div>
        {locations.some((other) => other.fromLine) && <FeeNote className="pt-3" />}
      </div>
    </section>
  )
}
