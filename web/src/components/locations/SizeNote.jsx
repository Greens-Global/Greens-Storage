import { reveal } from '../../lib/motion.js'
import { cx, panelLime } from '../../lib/ui.js'
import Icon from '../Icon.jsx'

// Note shown when someone arrives from the size guide with ?size=10x10 in the address.
// The page is built once for everyone, so it is printed hidden and empty;
// src/scripts/locations.js puts the picture into data-size-pic (it makes the image
// itself, since an image printed here would have no address yet), fills in the size
// name (data-size-label) and the dismiss link (data-size-dismiss), then shows it.
export default function SizeNote() {
  return (
    <div
      className={cx(panelLime, 'mb-7 flex items-center gap-[18px] rounded-card px-[18px] py-3.5 text-ink')}
      data-size-note=""
      hidden
      {...reveal(0, { y: -10 })}
    >
      <span className="contents" data-size-pic=""></span>
      <p className="flex-1 text-slate">
        Looking for a <strong className="text-lime-deep" data-size-label=""></strong>? Availability varies by location and changes
        daily, so call the facility to check and hold one.
      </p>
      {/* A 44px square around the small X, so it is easy to tap. */}
      <a href="/locations/" className="-mr-2 grid size-11 flex-none place-items-center rounded-full" aria-label="Dismiss" data-size-dismiss="">
        <Icon name="x" size={18} />
      </a>
    </div>
  )
}
