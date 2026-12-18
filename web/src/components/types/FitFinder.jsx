import { adminFeeLine } from '../../data/brand.js'
import { answerFor, lanePart, summaryFor } from '../../lib/fit.js'
import { cx, section, wrap } from '../../lib/ui.js'

// Typical overall lengths, as a starting point for someone who has not measured yet.
export const VEHICLES = [
  ['20', 'Car, truck or SUV', 'about 20 ft'],
  ['24', 'Boat on a trailer', 'about 24 ft'],
  ['28', 'Travel trailer', 'about 28 ft'],
  ['30', 'Class C motorhome', 'about 30 ft'],
  ['36', 'Fifth wheel', 'about 36 ft'],
  ['40', 'Class A motorhome', 'about 40 ft'],
]
export const DEFAULT_LENGTH = 30
const MIN_LENGTH = 8
const MAX_LENGTH = 60

const LABEL = 'text-[15px] font-semibold'
const CONTROL =
  'w-full rounded-[14px] border border-line bg-white px-3.5 py-[11px] text-[16px] outline-none ' +
  '[transition:border-color_0.15s,box-shadow_0.15s] focus:border-lime-deep focus:shadow-[0_0_0_4px_rgba(144,201,0,0.28)]'

// One facility's lane, drawn to scale: the outline is the space, the bar inside it is
// the vehicle. A facility with nothing long enough shows its longest space, grayed, with
// the vehicle running past the end of it. "group/fit" lets the two parts read
// data-fits on the row; src/scripts/fit.js sets that and the two widths.
const ROW = 'group/fit grid grid-cols-[minmax(110px,0.4fr)_minmax(0,1.6fr)] gap-x-6 gap-y-1 border-b border-line py-3.5 max-[560px]:grid-cols-1'
const LANE = 'relative mb-1.5 h-7'
const SPACE =
  'absolute inset-y-0 left-0 rounded-[5px] border-[1.5px] border-lime-shade transition-[width] duration-[250ms] ' +
  'group-data-[fits=false]/fit:border-dashed group-data-[fits=false]/fit:border-mute'
const VEHICLE =
  'absolute inset-y-[5px] left-[3px] rounded-[4px_11px_11px_4px] bg-lime transition-[width] duration-[250ms] group-data-[fits=false]/fit:bg-mute'

// "Find a space that fits": choose a kind of vehicle or type its length, and every
// facility answers with its closest fit, drawn to scale, and what it costs. Works out
// of the facilities' own price lists, by rule (src/lib/fit.js): nothing is guessed.
//   facilities  the price lists in the small shape fitData() makes: { slug, city, url, spaces, garages }
export default function FitFinder({ facilities }) {
  return (
    <section className={cx(section, 'scroll-mt-[var(--spacing-header)]')} id="fit">
      <div className={cx(wrap, 'grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-x-[clamp(28px,5vw,80px)] gap-y-7 max-[900px]:grid-cols-1')}>
        <form className="grid content-start gap-4" data-fit="" data-facilities={JSON.stringify(facilities)} data-min={MIN_LENGTH} data-max={MAX_LENGTH}>
          <h2 className="text-h-md">Find a space that fits</h2>
          <p className="text-slate">Measure bumper to hitch, with the tongue, ladder and spare tire. If you are between two lengths, take the longer space.</p>
          <div className="grid gap-1.5">
            <label htmlFor="fit-kind" className={LABEL}>What are you parking?</label>
            <select id="fit-kind" name="kind" className={CONTROL} defaultValue={String(DEFAULT_LENGTH)}>
              {VEHICLES.map(([length, name, about]) => (
                <option value={length} key={name}>
                  {name} ({about})
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-1.5">
            <label htmlFor="fit-length" className={LABEL}>Its length, in feet</label>
            <input
              id="fit-length"
              name="feet"
              type="number"
              inputMode="numeric"
              min={MIN_LENGTH}
              max={MAX_LENGTH}
              step="1"
              defaultValue={DEFAULT_LENGTH}
              className={cx(CONTROL, 'max-w-[160px]')}
              aria-describedby="fit-length-hint"
            />
            <p id="fit-length-hint" className="text-[13.5px] text-slate">From {MIN_LENGTH} to {MAX_LENGTH} feet.</p>
          </div>
        </form>
        <div className="grid content-start gap-3">
          <div className="grid gap-1" aria-live="polite">
            <h3 className="text-h-sm" data-fit-title="">
              Spaces for a {DEFAULT_LENGTH} ft vehicle
            </h3>
            <p data-fit-summary="">{summaryFor(facilities, DEFAULT_LENGTH)}</p>
          </div>
          <ul className="border-t border-ink/70" data-fit-results="">
            {facilities.map((facility) => {
              const answer = answerFor(facility, DEFAULT_LENGTH)
              return (
                <li className={ROW} data-slug={facility.slug} data-fits={String(answer.fits)} key={facility.slug}>
                  <a href={`${facility.url}#units`} className="py-2.5 font-display text-[19px] font-extrabold underline decoration-line underline-offset-4 hover:decoration-lime-deep">
                    {facility.city}
                  </a>
                  <div>
                    <div className={LANE} aria-hidden="true">
                      <span className={SPACE} data-fit-space="" style={{ width: lanePart(answer.space) }}></span>
                      <span className={VEHICLE} data-fit-vehicle="" style={{ width: `calc(${lanePart(DEFAULT_LENGTH)} - 6px)` }}></span>
                    </div>
                    <p className="group-data-[fits=false]/fit:text-slate" data-fit-text="">
                      {answer.text}
                    </p>
                  </div>
                </li>
              )
            })}
          </ul>
          <p className="text-[14px] text-slate">
            Drawn to scale: the green bar is your vehicle and the outline is the space. Online monthly rates. {adminFeeLine} The facility confirms what
            is open and the price for your move-in date.
          </p>
        </div>
      </div>
    </section>
  )
}
