import { reveal } from '../../lib/motion.js'
import { tel } from '../../lib/site.js'
import { cx, panelLime } from '../../lib/ui.js'
import Eyebrow from '../Eyebrow.jsx'
import Icon from '../Icon.jsx'

// Each row follows the one above it by this much. Kept in milliseconds so the delay
// printed in the markup stays a round number (3 x 0.05 is not exactly 0.15).
const STAGGER_MS = 50
const MS_PER_SECOND = 1000
const CORPORATE_LINK = 'inline-flex items-center gap-2.5 text-[18px] font-semibold'
// Small rounded phone button; it keeps its width so a long address wraps instead.
const PILL =
  'inline-flex flex-none items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-white px-3.5 py-[7px] ' +
  'text-[14px] font-semibold transition-all duration-300 ease-brand hover:border-lime-deep'

// Highlighted card with the head office phone and email.
function CorporateOffice({ brand }) {
  return (
    <div className={cx(panelLime, 'grid gap-3 rounded-[20px] px-[22px] py-5')} {...reveal()}>
      <Eyebrow>Corporate office</Eyebrow>
      <a href={brand.phoneHref} className={CORPORATE_LINK}>
        <Icon name="phone" size={18} className="text-lime-deep" /> {brand.phone}
      </a>
      <a href={`mailto:${brand.email}`} className={CORPORATE_LINK}>
        <Icon name="mail" size={18} className="text-lime-deep" /> {brand.email}
      </a>
    </div>
  )
}

// One location: city and address, with its phone number to tap.
function LocationRow({ location, index }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-white py-3 pl-[18px] pr-3.5" {...reveal((index * STAGGER_MS) / MS_PER_SECOND)}>
      <div className="grid min-w-0">
        <strong className="font-display text-[18px]">{location.city}</strong>
        <span className="inline-flex items-center gap-1 text-[13px] text-slate">
          <Icon name="map-pin" size={13} /> {`${location.address}, ${location.cityLine}`}
        </span>
      </div>
      <a href={tel(location.phone)} className={PILL}>
        <Icon name="phone" size={14} /> {location.phone}
      </a>
    </div>
  )
}

// Who to call: the corporate office first, then each location.
export default function ContactSide({ brand, locations }) {
  return (
    <div className="grid gap-2.5">
      <CorporateOffice brand={brand} />
      {locations.map((location, index) => (
        <LocationRow location={location} index={index} key={location.slug} />
      ))}
    </div>
  )
}
