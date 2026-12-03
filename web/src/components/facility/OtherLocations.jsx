import { wrap } from '../../lib/ui.js'
import Eyebrow from '../Eyebrow.jsx'
import Icon from '../Icon.jsx'

const CARD =
  'flex items-center gap-3.5 rounded-card border border-line py-2.5 pl-2.5 pr-4 ' +
  '[transition:background-color_0.3s,translate_0.4s_var(--ease-brand)] hover:-translate-y-[3px] hover:bg-paper'

// Row of small cards linking to the other yards, at the foot of a location page.
// On the page tone, not white: the section above it is white.
//   locations  every yard except the one being shown
export default function OtherLocations({ locations }) {
  if (locations.length === 0) return null
  return (
    <section className="relative pb-section pt-[clamp(28px,3vw,40px)]">
      <div className={wrap}>
        <Eyebrow>Other locations</Eyebrow>
        <div className="mt-6 grid grid-cols-4 gap-3.5 max-[1000px]:grid-cols-2 max-[600px]:grid-cols-[1fr]">
          {locations.map((other) => (
            <a href={other.url} className={CARD} key={other.slug}>
              <img src={other.photos[0].thumb} alt="" loading="lazy" className="size-16 rounded-xl object-cover" />
              <div className="grid flex-1 leading-[1.3]">
                <strong className="font-display text-[18px]">{other.city}</strong>
                <span className="text-[13px] text-slate">{other.region}</span>
              </div>
              <Icon name="arrow-up-right" size={20} />
            </a>
          ))}
        </div>
      </div>
    </section>
  )
}
