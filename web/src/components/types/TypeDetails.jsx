import { cx, section, wrap } from '../../lib/ui.js'
import FeeNote from '../FeeNote.jsx'
import Icon from '../Icon.jsx'
import LiveRate from '../LiveRate.jsx'

// Address and price each keep to one line; a long street name is cut with an ellipsis.
const WHERE_LINE = 'truncate text-[13.5px] text-slate'

// A location that offers this type: small photo, city, address and its lowest price.
function WhereRow({ location, live, rateKind }) {
  return (
    <a
      href={`${location.url}#units`}
      className="flex items-center gap-4 rounded-card border border-line bg-white py-[7px] pl-[7px] pr-4 transition-colors duration-150 hover:border-ink/40 hover:bg-paper"
    >
      <img className="h-[52px] w-[72px] rounded-xl object-cover" src={location.photos[0].thumb} alt="" width="72" height="52" loading="lazy" />
      <div className="grid min-w-0 flex-1">
        <strong className="font-display text-[16.5px]">{location.city}</strong>
        <span className={WHERE_LINE}>{location.address}</span>
        <span className={cx(WHERE_LINE, location.fromLine && 'font-semibold text-lime-deep')}>
          {location.fromLine ? (
            <LiveRate live={live} slugs={[location.slug]} kind={rateKind} text="From {} a month" fallback="Sizes and prices" saved={location.fromLine} />
          ) : (
            location.phone
          )}
        </span>
      </div>
      <Icon name="arrow-up-right" size={20} />
    </a>
  )
}

// What the type is, in four short facts, then every location that offers it with its
// lowest price. Both rows use the full width, so a type with one location and one with
// five look equally finished.
//   type   the storage type
//   where  locations that offer it, with photos and a "from" line
//   live, rateKind  with a Cubby key the line is today's lowest rate of this kind (LiveRate)
export default function TypeDetails({ type, where, live, rateKind }) {
  return (
    <section className={section}>
      <div className={cx(wrap, 'grid gap-[clamp(22px,2.4vw,32px)]')}>
        <div className="grid gap-4">
          <h2 className="text-h-md">{type.short}</h2>
          <ul className="flex flex-wrap gap-x-8 gap-y-2 text-[15.5px] font-semibold">
            {type.points.map((point) => (
              <li className="flex items-center gap-2" key={point}>
                <Icon name="check" size={16} className="flex-none text-lime-deep" /> {point}
              </li>
            ))}
          </ul>
        </div>
        <div className="grid gap-3">
          <h2 className="text-h-sm">Facilities that have it</h2>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-2">
            {where.map((location) => (
              <li key={location.slug}>
                <WhereRow location={location} live={live} rateKind={rateKind} />
              </li>
            ))}
            {where.length === 0 && <li className="text-slate">Call any facility to ask about this option.</li>}
          </ul>
          {where.some((location) => location.fromLine) && <FeeNote />}
        </div>
      </div>
    </section>
  )
}
