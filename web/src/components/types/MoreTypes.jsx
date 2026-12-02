import { cx, section, wrap } from '../../lib/ui.js'
import Eyebrow from '../Eyebrow.jsx'
import Icon from '../Icon.jsx'

// Icon and name on the first line, the one-line description under both.
const CARD =
  'grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2.5 gap-y-0.5 rounded-2xl border border-line px-4 py-3.5 ' +
  '[transition:border-color_0.3s,background-color_0.3s,translate_0.4s_var(--ease-brand)] ' +
  'hover:-translate-y-[3px] hover:border-lime-deep hover:bg-paper'

// The other storage types as one row of small cards, at the foot of a type page.
export default function MoreTypes({ types }) {
  return (
    <section className={cx(section, 'bg-white')}>
      <div className={wrap}>
        <Eyebrow>Explore more</Eyebrow>
        <div className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-2.5">
          {types.map((type) => (
            <a href={type.url} className={CARD} key={type.slug}>
              <Icon name={type.icon} size={22} className="text-lime-deep" />
              <strong className="text-[15px]">{type.name}</strong>
              <span className="col-span-full text-[13px] leading-[1.4] text-slate">{type.short}</span>
            </a>
          ))}
        </div>
      </div>
    </section>
  )
}
