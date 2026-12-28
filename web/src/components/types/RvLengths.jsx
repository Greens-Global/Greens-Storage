import { money } from '../../lib/inventory.js'
import { joinList } from '../../lib/site.js'
import { cx, section, wrap } from '../../lib/ui.js'
import FeeNote from '../FeeNote.jsx'
import LiveRate from '../LiveRate.jsx'

const HEAD = 'border-b border-ink/70 pb-2.5 pr-5 text-left text-[13.5px] font-bold text-slate'
const CELL = 'border-b border-line py-3.5 pr-5 align-baseline max-[760px]:block max-[760px]:border-0 max-[760px]:py-0.5 max-[760px]:pr-0'

// Vehicle spaces by length, the way they are rented: each range of lengths with the
// kinds of vehicle it suits, the lowest monthly rate and the facilities that have it.
//   lengths  [{ id, slugs, name, range, bestFor, from, cities }]  from src/pages/storage-types/[slug].astro
//   live     with a Cubby key the rate is today's (LiveRate)
export default function RvLengths({ lengths, live }) {
  if (lengths.length === 0) return null
  return (
    <section className={section} id="lengths">
      <div className={cx(wrap, 'grid gap-5')}>
        <div className="grid gap-2">
          <h2 className="text-h-md">Spaces by length</h2>
          <p className="max-w-[64ch] text-slate">A space is rented by the longest vehicle it takes. Open spaces unless the facility&apos;s price list says covered.</p>
        </div>
        <table className="w-full border-collapse text-[15.5px] max-[760px]:block">
          <thead className="max-[760px]:sr-only">
            <tr>
              <th scope="col" className={HEAD}>Length</th>
              <th scope="col" className={HEAD}>Best for</th>
              <th scope="col" className={HEAD}>From</th>
              <th scope="col" className={cx(HEAD, 'pr-0')}>Where</th>
            </tr>
          </thead>
          <tbody className="max-[760px]:grid max-[760px]:gap-4">
            {lengths.map((row) => (
              <tr className="max-[760px]:block max-[760px]:border-b max-[760px]:border-line max-[760px]:pb-3.5" key={row.name}>
                <th scope="row" className={cx(CELL, 'text-left font-normal')}>
                  <strong className="font-display text-[19px] font-extrabold">{row.range}</strong>
                  <span className="block text-[13.5px] text-slate">{row.name}</span>
                </th>
                <td className={CELL}>{row.bestFor}</td>
                <td className={cx(CELL, 'whitespace-nowrap font-semibold')}>
                  <LiveRate live={live} slugs={row.slugs} kind={row.id} text="{} a month" fallback="Call us" saved={`${money(row.from)} a month`} />
                </td>
                <td className={cx(CELL, 'pr-0 text-slate')}>{joinList(row.cities)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <FeeNote />
      </div>
    </section>
  )
}
