import { money } from '../../lib/inventory.js'
import { cx, wrap } from '../../lib/ui.js'
import FeeNote from '../FeeNote.jsx'
import Icon from '../Icon.jsx'

// The whole half is the link: its heading carries the link and ::after stretches it
// over the block. The arrow leans forward on hover.
const DOOR =
  'group relative grid content-start gap-1.5 py-[clamp(20px,2.2vw,30px)] ' +
  'min-[761px]:first:pr-[clamp(20px,3vw,48px)] min-[761px]:last:border-l min-[761px]:last:border-line min-[761px]:last:pl-[clamp(20px,3vw,48px)] ' +
  'max-[760px]:last:border-t max-[760px]:last:border-line'
const TITLE =
  "inline-flex items-center gap-3 font-display text-[clamp(24px,2.6vw,36px)] font-extrabold leading-[1.05] tracking-[-0.03em] after:absolute after:inset-0 after:content-['']"
const ARROW = 'flex-none text-lime-deep [transition:translate_0.2s_var(--ease-brand)] group-hover:translate-x-1'

// The two reasons people come, side by side under the hero: things to store, or a
// vehicle to park. Each says what it costs and how many facilities have it, from the facilities'
// own price lists, and goes straight to where that is answered.
//   things    { from, facilities }           storage units: lowest monthly rate, facilities that have them
//   vehicles  { from, facilities, longest }  vehicle spaces
export default function Doors({ things, vehicles }) {
  return (
    <div className="border-b border-line bg-white">
      <div className={cx(wrap, 'grid grid-cols-2 max-[760px]:grid-cols-1')}>
        <div className={DOOR}>
          <h2>
            <a href="/locations/" className={TITLE}>
              Store my things <Icon name="arrow-right" size={26} className={ARROW} />
            </a>
          </h2>
          <p className="text-slate">
            Storage units from <strong className="text-ink">{money(things.from)} a month</strong>, at {things.facilities} facilities. Sizes from a
            walk-in closet to an enclosed garage.
          </p>
          <FeeNote className="pt-1.5" />
        </div>
        <div className={DOOR}>
          <h2>
            <a href="/storage-types/rv-boat/" className={TITLE}>
              Park my RV, boat or trailer <Icon name="arrow-right" size={26} className={ARROW} />
            </a>
          </h2>
          <p className="text-slate">
            Vehicle spaces from <strong className="text-ink">{money(vehicles.from)} a month</strong>, at {vehicles.facilities} facilities. Open, covered
            and enclosed, for vehicles up to {vehicles.longest} feet.
          </p>
          <FeeNote className="pt-1.5" />
        </div>
      </div>
    </div>
  )
}
