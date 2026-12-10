import { tel } from '../../lib/site.js'
import Icon from '../Icon.jsx'

const LINK = 'inline-flex min-h-11 items-center gap-2.5 text-[17px] font-semibold hover:text-lime-deep'
const PHONE = 'inline-flex min-h-11 flex-none items-center gap-1.5 whitespace-nowrap text-[15.5px] font-semibold hover:text-lime-deep'

// One facility: city and address, with its phone number to tap.
function StoreRow({ location }) {
  return (
    <li className="flex items-center justify-between gap-3 border-t border-line py-2.5">
      <div className="grid min-w-0">
        <a href={location.url} className="font-display text-[17px] font-bold hover:text-lime-deep">
          {location.city}
        </a>
        <span className="text-[13.5px] text-slate">{`${location.address}, ${location.cityLine}`}</span>
      </div>
      <a href={tel(location.phone)} className={PHONE} aria-label={`Call the ${location.city} store at ${location.phone}`}>
        <Icon name="phone" size={15} className="text-lime-deep" /> {location.phone}
      </a>
    </li>
  )
}

// Who to call: each store first, since most questions are about one of them, then the
// corporate office.
export default function ContactSide({ brand, locations }) {
  return (
    <div className="grid gap-7">
      <div>
        <h2 className="mb-1 text-h-sm">Call a store</h2>
        <p className="mb-3 text-[15px] text-slate">The store&apos;s own office answers during office hours.</p>
        <ul className="border-b border-line">
          {locations.map((location) => (
            <StoreRow location={location} key={location.slug} />
          ))}
        </ul>
      </div>
      <div>
        <h2 className="mb-1 text-h-sm">Corporate office</h2>
        <div className="grid justify-items-start">
          <a href={brand.phoneHref} className={LINK}>
            <Icon name="phone" size={18} className="text-lime-deep" /> {brand.phone}
          </a>
          <a href={`mailto:${brand.email}`} className={LINK}>
            <Icon name="mail" size={18} className="text-lime-deep" /> {brand.email}
          </a>
        </div>
      </div>
    </div>
  )
}
