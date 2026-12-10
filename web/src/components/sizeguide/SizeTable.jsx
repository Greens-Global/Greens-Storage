import { SIZE_GROUPS } from '../../lib/units.js'
import { cx, section, wrap } from '../../lib/ui.js'

// Five columns; the last two go at tablet width and "Feels like" on phones.
const ROW =
  'grid grid-cols-[76px_1.1fr_1fr_1.2fr_0.8fr] items-center gap-4 border-b border-line px-3 ' +
  'max-[960px]:grid-cols-[64px_1fr_1fr] max-[560px]:grid-cols-[60px_1fr]'
const HEAD_ROW = 'py-[9px] text-[13.5px] font-bold text-slate'
const BODY_ROW = 'py-[5px] text-[15px]'
const HIDDEN_ON_TABLET = 'max-[960px]:hidden'
const HIDDEN_ON_PHONE = 'max-[560px]:hidden'

// The sizes sorted the way a facility's price list sorts them: Small, Medium, Large and
// Extra large units, then vehicle parking. A group with no size in it is left out.
function groupsOf(units) {
  const storage = units.filter((unit) => unit.kind !== 'parking')
  const parking = units.filter((unit) => unit.kind === 'parking')
  return [
    ...SIZE_GROUPS.map((name) => ({ name: `${name} units`, units: storage.filter((unit) => unit.tier === name) })),
    { name: 'Vehicle parking', units: parking },
  ].filter((group) => group.units.length > 0)
}

function SizeRow({ unit }) {
  return (
    <div className={cx(ROW, BODY_ROW)} role="row">
      <span role="cell">
        <img
          src={unit.img}
          alt={unit.kind === 'parking' ? `${unit.label} parking space illustration` : `${unit.id} unit illustration`}
          width="62"
          height="48"
          loading="lazy"
          className="block h-12 w-[62px] object-contain max-[960px]:h-11 max-[960px]:w-14"
        />
      </span>
      <span role="cell" className="grid">
        <strong className="font-display text-[21px] font-extrabold leading-[1.1]">{unit.label}</strong>
        <small className="mt-px text-[13px] text-slate">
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
  )
}

// Every size in its group: illustration, footprint, what it feels like, what it holds
// and what to move it with. A parking space gives its length instead of cubic feet.
//   units  sizes from src/lib/units.js, storage units and parking spaces
export default function SizeTable({ units }) {
  return (
    <section className={section}>
      <div className={wrap}>
        <h2 className="mb-[18px] text-h-lg">Sizes side by side</h2>
        <div className="grid border-t border-ink/70" role="table" aria-label="Unit size comparison">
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
          {groupsOf(units).map((group) => (
            <div role="rowgroup" key={group.name}>
              <div className="border-b border-line bg-paper-3 px-3 py-2" role="row">
                <span role="cell" className="font-display text-[16px] font-bold">
                  {group.name}
                </span>
              </div>
              {group.units.map((unit) => (
                <SizeRow unit={unit} key={unit.id} />
              ))}
            </div>
          ))}
        </div>
        <p className="mt-3 text-[14px] text-slate">
          Unit sizes are approximate and vary slightly by facility. Please inspect your unit before renting.
        </p>
      </div>
    </section>
  )
}
