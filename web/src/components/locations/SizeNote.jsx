import { reveal } from '../../lib/motion.js'
import { cx, panelLime } from '../../lib/ui.js'
import Icon from '../Icon.jsx'

// Note shown when someone arrives from the size guide with ?size=10x10 in the address.
// The page is built once for everyone, so it is printed hidden and empty;
// src/scripts/locations.js fills in the picture (data-size-img), the size name
// (data-size-label) and the dismiss link (data-size-dismiss), then shows it.
export default function SizeNote() {
  return (
    <div
      className={cx(panelLime, 'mb-7 flex items-center gap-[18px] rounded-card px-[18px] py-3.5 text-ink')}
      data-size-note=""
      hidden
      {...reveal(0, { y: -10 })}
    >
      <img className="w-[72px] rounded-xl bg-white p-1" alt="" data-size-img="" />
      <p className="flex-1 text-slate">
        Looking for a <strong className="text-lime-deep" data-size-label=""></strong>? Availability varies by location and changes
        daily, so call the facility to check and hold one.
      </p>
      <a href="/locations/" aria-label="Dismiss" data-size-dismiss="">
        <Icon name="x" size={18} />
      </a>
    </div>
  )
}
