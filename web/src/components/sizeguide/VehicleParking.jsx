import { money } from '../../lib/inventory.js'
import { joinList } from '../../lib/site.js'
import { cx, section, wrap } from '../../lib/ui.js'
import Button from '../Button.jsx'
import FeeNote from '../FeeNote.jsx'
import Icon from '../Icon.jsx'

const HEAD = 'border-b border-ink/70 pb-2.5 pr-5 text-left text-[13px] font-bold text-slate'
const CELL = 'border-b border-line py-3 pr-5 align-baseline'

// "Temecula has covered spaces." / "Escondido and Valley Center have enclosed garages."
const have = (cities, what) => (cities.length ? `${joinList(cities)} ${cities.length === 1 ? 'has' : 'have'} ${what}.` : '')

// Closing band of the size guide, for vehicles: how long each kind usually is, the
// space to ask for and what it costs, then the way to the page that finds one.
//   rows     [{ length, name, about, space, from }]  a typical vehicle and the lowest rate
//            for a space that takes it, at any facility
//   live     with a Cubby key the space and its rate are the closest one open to rent right
//            now (src/scripts/live-prices.js), "Full right now" when none that long is; no
//            saved rate is printed
//   covered  cities with covered spaces
//   garages  cities with enclosed garages
export default function VehicleParking({ rows, live, covered, garages }) {
  return (
    <section className={cx(section, 'bg-white')} id="vehicles">
      <div className={cx(wrap, 'grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] items-start gap-x-[clamp(28px,5vw,80px)] gap-y-6 max-[900px]:grid-cols-1')}>
        <div className="grid content-start justify-items-start gap-3">
          <h2 className="text-h-lg">Parking a boat, an RV or a trailer?</h2>
          <p className="max-w-[52ch] text-slate">
            A vehicle space is sold by length. Measure bumper to hitch, with the tongue, ladder and spare tire, and take the next length up.{' '}
            {have(covered, 'covered spaces')} {have(garages, 'enclosed garages')}
          </p>
          <Button href="/storage-types/rv-boat/#fit">
            Find a space that fits <Icon name="arrow-right" size={18} />
          </Button>
        </div>
        <div className="grid gap-3">
          <table className="w-full border-collapse text-[15.5px]">
            <thead>
              <tr>
                <th scope="col" className={HEAD}>Vehicle</th>
                <th scope="col" className={cx(HEAD, 'max-[520px]:hidden')}>Usually</th>
                <th scope="col" className={HEAD}>Ask for</th>
                <th scope="col" className={cx(HEAD, 'pr-0 text-right')}>From</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr data-live-fit={live ? row.length : undefined} key={row.name}>
                  <th scope="row" className={cx(CELL, 'text-left font-semibold')}>{row.name}</th>
                  <td className={cx(CELL, 'text-slate max-[520px]:hidden')}>{row.about}</td>
                  <td className={CELL}>
                    <span className={live ? 'live-slot' : undefined} data-fit-space-words="">
                      {row.space} ft space
                    </span>
                  </td>
                  <td className={cx(CELL, 'whitespace-nowrap pr-0 text-right font-semibold')}>
                    <span className={live ? 'live-slot' : undefined} data-fit-rate="">
                      {live ? 'Call us' : `${money(row.from)} /mo`}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <FeeNote />
        </div>
      </div>
    </section>
  )
}
