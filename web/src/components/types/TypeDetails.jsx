import { reveal } from '../../lib/motion.js'
import { section, wrap } from '../../lib/ui.js'
import Eyebrow from '../Eyebrow.jsx'
import Icon from '../Icon.jsx'
import SplitHeading from '../SplitHeading.jsx'

const POINT_STAGGER = 0.08
// Kept in milliseconds so the delay printed in the markup stays a round number
// however many locations there are (14 x 0.06 is not exactly 0.84).
const LOCATION_STAGGER_MS = 60
const MS_PER_SECOND = 1000
// Address and phone each keep to one line; a long street name is cut with an ellipsis.
const WHERE_LINE = 'truncate text-[13px] text-slate'

// "01", "02"... in front of each selling point.
const pointNumber = (index) => String(index + 1).padStart(2, '0')

// A location that offers this type: small photo, city, address and phone.
function WhereRow({ location }) {
  return (
    <a
      href={location.url}
      className="flex items-center gap-4 rounded-card border border-line bg-white py-[7px] pl-[7px] pr-4 transition-[translate,box-shadow] duration-[400ms] ease-brand hover:translate-x-1.5 hover:shadow-[0_16px_40px_rgba(18,20,24,0.1)]"
    >
      <img className="h-[46px] w-16 rounded-xl object-cover" src={location.photos[0].thumb} alt="" loading="lazy" />
      <div className="grid min-w-0 flex-1">
        <strong className="font-display text-[16.5px]">{location.city}</strong>
        <span className={WHERE_LINE}>{location.address}</span>
        <span className={WHERE_LINE}>{location.phone}</span>
      </div>
      <Icon name="arrow-up-right" size={20} />
    </a>
  )
}

// Selling points across the page, then every location that offers the type: both rows
// use the full width, so a type with one location and one with five look equally finished.
//   type   the storage type
//   where  locations that offer it, with photos
export default function TypeDetails({ type, where }) {
  return (
    <section className={section}>
      <div className={wrap}>
        <div className="mb-[clamp(14px,1.6vw,20px)] grid content-start justify-items-start gap-3">
          <Eyebrow>Why it works</Eyebrow>
          <SplitHeading text={type.short} className="text-h-md" />
        </div>
        <div>
          <div className="grid grid-cols-4 gap-2 max-[1100px]:grid-cols-2 max-[520px]:grid-cols-[1fr]">
            {type.points.map((point, n) => (
              <div className="flex items-center gap-3 rounded-[14px] border border-line bg-white px-4 py-3" key={point} {...reveal(n * POINT_STAGGER)}>
                <span className="font-display text-[13px] font-extrabold text-lime-deep">{pointNumber(n)}</span>
                <strong className="text-[15.5px]">{point}</strong>
              </div>
            ))}
          </div>
          <Eyebrow className="mb-2.5 mt-[22px]">Available at</Eyebrow>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-2">
            {/* The reveal is on the <li> because the row inside it slides on hover. */}
            {where.map((location, n) => (
              <li key={location.slug} {...reveal((n * LOCATION_STAGGER_MS) / MS_PER_SECOND)}>
                <WhereRow location={location} />
              </li>
            ))}
            {where.length === 0 && <li className="text-slate">Call any location to ask about this option.</li>}
          </ul>
        </div>
      </div>
    </section>
  )
}
