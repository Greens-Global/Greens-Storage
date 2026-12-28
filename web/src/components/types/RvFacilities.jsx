import { money, pricesAsOf } from '../../lib/inventory.js'
import { cx, section, wrap } from '../../lib/ui.js'
import FeeNote from '../FeeNote.jsx'
import LiveRate from '../LiveRate.jsx'

const HEAD = 'border-b border-ink/70 pb-2.5 text-left text-[13.5px] font-bold text-slate'
// On a phone each facility becomes a block and every figure carries its own label.
const CELL =
  'border-b border-line py-3.5 pr-5 align-baseline max-[760px]:flex max-[760px]:justify-between max-[760px]:gap-6 max-[760px]:border-0 max-[760px]:py-1 max-[760px]:pr-0 ' +
  'max-[760px]:before:text-slate max-[760px]:before:content-[attr(data-label)]'
const NONE = 'text-slate'

// A kind of space the facility has reads "Yes" until its live rate is in.
function Price({ from, live, slug, kind }) {
  if (from == null) return <span className={NONE}>None</span>
  return <LiveRate live={live} slugs={[slug]} kind={kind} text="from {}" fallback="Yes" saved={`from ${money(from)}`} />
}

// What each facility has for vehicles, side by side: the longest vehicle it takes, and the
// lowest monthly rate for an open space, a covered space and an enclosed garage.
//   facilities  [{ location, stock }] for the facilities that take vehicles
//   live        with a Cubby key the rates are today's (LiveRate)
export default function RvFacilities({ facilities, live }) {
  return (
    <section className={cx(section, 'bg-white')} id="facilities">
      <div className={cx(wrap, 'grid gap-5')}>
        <div className="grid gap-2">
          <h2 className="text-h-md">What each facility has</h2>
          <p className="max-w-[64ch] text-slate">Lowest monthly rate for each kind of space{live ? ' open to rent today' : ` on ${pricesAsOf}`}. Every space is behind a coded gate.</p>
        </div>
        <table className="w-full border-collapse text-[15.5px] max-[760px]:block">
          <thead className="max-[760px]:sr-only">
            <tr>
              <th scope="col" className={HEAD}>Store</th>
              <th scope="col" className={HEAD}>Longest vehicle</th>
              <th scope="col" className={HEAD}>Open space</th>
              <th scope="col" className={HEAD}>Covered space</th>
              <th scope="col" className={HEAD}>Enclosed garage</th>
              <th scope="col" className={HEAD}>Pull-through</th>
            </tr>
          </thead>
          <tbody className="max-[760px]:grid max-[760px]:gap-5">
            {facilities.map(({ location: l, stock, coveredFrom }) => (
              <tr className="max-[760px]:block max-[760px]:border-b max-[760px]:border-line max-[760px]:pb-4" key={l.slug}>
                <th scope="row" className="border-b border-line py-3.5 pr-5 text-left align-baseline max-[760px]:block max-[760px]:border-0 max-[760px]:pb-1.5 max-[760px]:pt-0">
                  <a href={`${l.url}#units`} className="py-2.5 font-display text-[19px] font-extrabold underline decoration-line underline-offset-4 hover:decoration-lime-deep">
                    {l.city}
                  </a>
                  <span className="block text-[13.5px] font-normal text-slate">{l.region}</span>
                </th>
                <td className={CELL} data-label="Longest vehicle">{stock.longest} ft</td>
                <td className={CELL} data-label="Open space"><Price from={stock.spacesFrom} live={live} slug={l.slug} kind="open" /></td>
                <td className={CELL} data-label="Covered space"><Price from={coveredFrom} live={live} slug={l.slug} kind="covered" /></td>
                <td className={CELL} data-label="Enclosed garage"><Price from={stock.garagesFrom} live={live} slug={l.slug} kind="garages" /></td>
                <td className={CELL} data-label="Pull-through">{stock.hasPullThrough ? 'Yes' : <span className={NONE}>No</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <FeeNote />
      </div>
    </section>
  )
}
