import { reveal } from '../../lib/motion.js'
import { cx, section, wrap } from '../../lib/ui.js'
import Eyebrow from '../Eyebrow.jsx'
import SplitHeading from '../SplitHeading.jsx'

// Five columns; the last two go at tablet width and "Feels like" on phones.
const ROW =
  'grid grid-cols-[76px_1.1fr_1fr_1.2fr_0.8fr] items-center gap-4 border-b border-line px-3 [transition:background_0.3s] ' +
  'max-[960px]:grid-cols-[64px_1fr_1fr] max-[560px]:grid-cols-[60px_1fr]'
const HEAD_ROW = 'py-[9px] text-[12px] font-bold uppercase tracking-[0.14em] text-slate'
// "group" lets the illustration react when any part of its row is hovered.
const BODY_ROW = 'group py-[5px] text-[15px] hover:bg-white'
const HIDDEN_ON_TABLET = 'max-[960px]:hidden'
const HIDDEN_ON_PHONE = 'max-[560px]:hidden'

// Each row fades in 0.05s after the one above it. Dividing (not multiplying by 0.05)
// keeps the printed delay a clean number such as 0.15.
const ROWS_PER_SECOND = 20

// Every size side by side: illustration, footprint, what it feels like, what it holds
// and what to move it with. A parking space gives its length instead of cubic feet.
//   units  sizes from src/lib/units.js, storage units and parking spaces
export default function SizeTable({ units }) {
  return (
    <section className={section}>
      <div className={wrap}>
        <div className="mb-[18px] grid max-w-[820px] gap-2.5">
          <Eyebrow>Side by side</Eyebrow>
          <SplitHeading text="Every size at a glance." className="text-[clamp(26px,2.8vw,40px)]" highlight={[3]} />
        </div>
        <div className="grid border-t border-line" role="table" aria-label="Unit size comparison">
          <div className={cx(ROW, HEAD_ROW)} role="row">
            <span role="columnheader">Unit</span>
            <span role="columnheader">Size</span>
            <span role="columnheader" className={HIDDEN_ON_PHONE}>
              Feels like
            </span>
            <span role="columnheader" className={HIDDEN_ON_TABLET}>
              Holds
            </span>
            <span role="columnheader" className={HIDDEN_ON_TABLET}>
              Move with
            </span>
          </div>
          {units.map((unit, i) => (
            <div className={cx(ROW, BODY_ROW)} role="row" key={unit.id} {...reveal(i / ROWS_PER_SECOND)}>
              <span role="cell">
                <img
                  src={unit.img}
                  alt={unit.kind === 'parking' ? `${unit.label} parking space illustration` : `${unit.id} unit illustration`}
                  loading="lazy"
                  className="block h-12 w-[62px] object-contain [transition:transform_0.6s_var(--ease-brand)] group-hover:[transform:scale(1.12)_rotate(-2deg)] max-[960px]:h-11 max-[960px]:w-14"
                />
              </span>
              <span role="cell" className="grid">
                <strong className="font-display text-[21px] font-extrabold leading-[1.1]">{unit.label}</strong>
                <small className="mt-px text-[12.5px] text-slate">
                  {unit.kind === 'parking'
                    ? `${unit.sqft} sq ft · up to ~${unit.d} ft long`
                    : `${unit.sqft} sq ft · ~${unit.cuft.toLocaleString('en-US')} cu ft`}
                </small>
              </span>
              <span role="cell" className={HIDDEN_ON_PHONE}>
                {unit.compare}
              </span>
              <span role="cell" className={HIDDEN_ON_TABLET}>
                {unit.holds}
              </span>
              <span role="cell" className={HIDDEN_ON_TABLET}>
                {unit.kind === 'parking' ? 'Drive it in' : unit.truck}
              </span>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[13px] text-slate">
          Unit sizes are approximate and vary slightly by facility. Please inspect your unit before renting.
        </p>
      </div>
    </section>
  )
}
