import { tel } from '../../lib/site.js'
import Icon from '../Icon.jsx'

const CALL =
  'inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-[13px] font-semibold text-slate ' +
  '[transition:border-color_0.3s,color_0.3s] hover:border-lime-deep hover:text-lime-deep'
// The arrow slides right while its link is hovered.
const ARROW = 'transition-transform duration-[400ms] ease-brand group-hover/cta:translate-x-[5px]'

// The contact page fills in its form from these two query fields.
function contactUrl(city, size) {
  const query = [
    ['facility', city],
    ['unit', size],
  ]
    .filter(([, value]) => value)
    .map(([field, value]) => `${field}=${encodeURIComponent(value)}`)
    .join('&')
  return `/contact/?${query}#form`
}

// "Check availability" opens the contact form with this yard and size filled in, so it
// works on a computer too; the call link stays for people on a phone.
//   size  a unit id such as "10x10" or "vehicle"; leave out to ask about the yard in general
export default function UnitCtas({ city, phone, size = '' }) {
  return (
    <div className="mt-1.5 flex items-center justify-between gap-3">
      <a href={contactUrl(city, size)} className="group/cta inline-flex items-center gap-1.5 font-bold text-lime-deep">
        Check availability <Icon name="arrow-right" size={16} className={ARROW} />
      </a>
      <a href={tel(phone)} className={CALL} aria-label={`Call Greens Storage ${city}`}>
        <Icon name="phone" size={14} /> Call
      </a>
    </div>
  )
}
