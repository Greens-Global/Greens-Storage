import { money } from '../../lib/inventory.js'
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

const LABEL = 'text-[14px] font-bold'
const CONTROL =
  'w-full rounded-[14px] border border-line bg-white px-3.5 py-[11px] text-[16px] outline-none ' +
  '[transition:border-color_0.3s,box-shadow_0.3s] focus:border-lime-deep focus:shadow-[0_0_0_4px_rgba(141,198,63,0.25)]'

// One yard's answer, as the page prints it before the script takes over. The script
// (src/scripts/fit.js) writes the same sentences for any other length.
export function fitSentence(fit) {
  const parts = []
  if (fit.open) parts.push(`A ${fit.open.length} ft open space, from ${money(fit.open.from)} a month.`)
  if (fit.covered) parts.push(`Covered, from ${money(fit.covered.from)}.`)
  if (fit.garage) parts.push(`An enclosed ${fit.garage.width}×${fit.garage.length} garage, from ${money(fit.garage.from)}.`)
  return parts.join(' ')
}

// "Find a space that fits": choose a kind of vehicle or type its length, and every yard
// answers with the shortest space that takes it and what it costs. Works out of the
// yards' own price lists, by rule: nothing is guessed.
//   yards    [{ location, fit }]  each yard's answer for the default length
//   data     the same price lists in the small shape the script reads
export default function FitFinder({ yards, data }) {
  return (
    <section className={cx(section, 'scroll-mt-[var(--spacing-header)]')} id="fit">
      <div className={cx(wrap, 'grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-x-[clamp(28px,5vw,80px)] gap-y-7 max-[900px]:grid-cols-1')}>
        <form className="grid content-start gap-4" data-fit="" data-yards={JSON.stringify(data)} data-min={MIN_LENGTH} data-max={MAX_LENGTH}>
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
          <h3 className="text-h-sm" data-fit-title="" aria-live="polite">
            Spaces for a {DEFAULT_LENGTH} ft vehicle
          </h3>
          <ul className="border-t border-ink/70" data-fit-results="">
            {yards.map(({ location: l, fit }) => {
              const answer = fitSentence(fit)
              return (
                <li className="grid grid-cols-[minmax(110px,0.4fr)_minmax(0,1.6fr)] gap-x-6 gap-y-0.5 border-b border-line py-3.5 max-[560px]:grid-cols-1" key={l.slug}>
                  <a href={`${l.url}#units`} className="font-display text-[19px] font-extrabold underline decoration-line underline-offset-4 hover:decoration-lime-deep">
                    {l.city}
                  </a>
                  <p className={answer ? '' : 'text-slate'}>{answer || 'Nothing this long here.'}</p>
                </li>
              )
            })}
          </ul>
          <p className="text-[14px] text-slate">Standard monthly rates. The yard confirms what is open and the price for your move-in date.</p>
        </div>
      </div>
    </section>
  )
}
