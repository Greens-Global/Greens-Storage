import { adminFeeLine } from '../../data/brand.js'
import { CHIP, SCALE_FT, answerFor, fitLabel, lanePart, summaryFor } from '../../lib/fit.js'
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

// One facility's card. The lane is drawn to scale (SCALE_FT across, a faint mark every
// 10 ft): the white stall is the space, the green shape inside it is the vehicle. A
// facility with nothing long enough shows its longest space, dashed, with a gray vehicle
// running past the end of it. The look is the .fit-* rules in src/styles/global.css,
// which read data-fits and data-exact on the card; src/scripts/fit.js sets those, the
// two widths, the tag and the chips. UnitFinder.jsx uses the same card.
export const CARD = 'grid gap-3 rounded-card border border-line bg-white p-[clamp(14px,1.8vw,20px)]'

// The scale over the lanes: a label at each tick, the last with its unit. It sits inside
// the cards' padding and border, so 0 lines up with the start of every lane.
export function Scale({ ticks, unit, part }) {
  return (
    <div className="relative mx-[calc(clamp(14px,1.8vw,20px)_+_1px)] h-4 text-[12px] text-slate" aria-hidden="true">
      {ticks.map((t, i) => (
        <span key={t} className="absolute whitespace-nowrap -translate-x-1/2 first:translate-x-0 last:-translate-x-full" style={{ left: part(t) }}>
          {i === ticks.length - 1 ? `${t} ${unit}` : t}
        </span>
      ))}
    </div>
  )
}

// The answer under a lane: a chip for each kind of space that takes the vehicle, or the
// sentence when nothing does. src/scripts/fit.js builds the same with optionChips().
function Options({ answer }) {
  if (!answer.fits) return <p className="text-[15px] text-slate">{answer.text}</p>
  return (
    <ul className="flex flex-wrap gap-2" aria-label={answer.text}>
      {answer.options.map((o) => (
        <li className={CHIP} key={o.kind}>
          <span className="text-slate">
            {o.kind} · {o.size}
          </span>
          {o.price && <strong className="font-semibold">{o.price}/mo</strong>}
        </li>
      ))}
    </ul>
  )
}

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
          <Scale ticks={[0, 10, 20, 30, 40, 50, SCALE_FT]} unit="ft" part={lanePart} />
          <ul className="grid gap-2.5" data-fit-results="">
            {facilities.map((facility) => {
              const answer = answerFor(facility, DEFAULT_LENGTH)
              return (
                <li className={CARD} data-slug={facility.slug} data-fits={String(answer.fits)} data-exact={String(answer.space === DEFAULT_LENGTH)} key={facility.slug}>
                  <div className="flex items-center justify-between gap-3">
                    <a href={`${facility.url}#units`} className="font-display text-[19px] font-extrabold underline decoration-line underline-offset-4 hover:decoration-lime-deep">
                      {facility.city}
                    </a>
                    <span className="fit-tag" data-fit-tag="">
                      {fitLabel(answer, DEFAULT_LENGTH)}
                    </span>
                  </div>
                  <div className="fit-lane" aria-hidden="true">
                    <span className="fit-space" data-fit-space="" style={{ width: lanePart(answer.space) }}></span>
                    <span className="fit-block" data-fit-vehicle="" style={{ width: `calc(${lanePart(DEFAULT_LENGTH)} - 8px)` }}>
                      <span data-fit-vehicle-label="">{DEFAULT_LENGTH} ft</span>
                      <span className="fit-glass"></span>
                    </span>
                  </div>
                  <div data-fit-text="">
                    <Options answer={answer} />
                  </div>
                </li>
              )
            })}
          </ul>
          <p className="text-[14px] text-slate">
            Drawn to scale, seen from above: the green shape is your vehicle and the white lines are the closest space. Online monthly rates. {adminFeeLine} The facility confirms what
            is open and the price for your move-in date.
          </p>
        </div>
      </div>
    </section>
  )
}
