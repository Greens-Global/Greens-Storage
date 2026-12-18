import { adminFeeLine } from '../../data/brand.js'
import { cx, section, wrap } from '../../lib/ui.js'
import { DEFAULT_NEED, NEEDS, answerFor, lanePart, needFor, sizeText, summaryFor } from '../../lib/unitFit.js'

const LABEL = 'text-[15px] font-semibold'
const CONTROL =
  'w-full rounded-[14px] border border-line bg-white px-3.5 py-[11px] text-[16px] outline-none ' +
  '[transition:border-color_0.15s,box-shadow_0.15s] focus:border-lime-deep focus:shadow-[0_0_0_4px_rgba(144,201,0,0.28)]'

// One facility's lane, drawn to scale like the vehicle finder's (src/components/types/
// FitFinder.jsx): the outline is the unit, the green bar is the room you need. A facility
// with nothing big enough shows its largest unit, grayed. src/scripts/unit-fit.js sets
// data-fits, the two widths, the sentence and the action.
const ROW =
  'group/fit grid grid-cols-[minmax(110px,0.4fr)_minmax(0,1.6fr)] gap-x-6 gap-y-1 border-b border-line py-3.5 max-[560px]:grid-cols-1'
const LANE = 'relative mb-1.5 h-7'
const UNIT =
  'absolute inset-y-0 left-0 rounded-[5px] border-[1.5px] border-lime-shade transition-[width] duration-[250ms] ' +
  'group-data-[fits=false]/fit:border-dashed group-data-[fits=false]/fit:border-mute'
const NEED =
  'absolute inset-y-[5px] left-[3px] rounded-[4px] bg-lime transition-[width] duration-[250ms] group-data-[fits=false]/fit:bg-mute'
const LINK = 'text-[14.5px] font-semibold text-lime-deep underline-offset-4 hover:underline'

// "Find a unit that fits": say what you are storing (or pick a size), and every facility
// answers with its closest unit, drawn to scale, what it costs, any special, and Rent.
// Printed from the snapshot; src/scripts/unit-fit.js redraws it on every change and swaps
// in Cubby's live units, prices and specials when it can.
//   facilities  in the shape unitFitData() makes (src/lib/inventory.js)
export default function UnitFinder({ facilities }) {
  const need = needFor(DEFAULT_NEED)
  return (
    <section className={cx(section, 'scroll-mt-[var(--spacing-header)]')} id="fit">
      <div className={cx(wrap, 'grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-x-[clamp(28px,5vw,80px)] gap-y-7 max-[900px]:grid-cols-1')}>
        <form className="grid content-start gap-4" data-unit-fit="" data-facilities={JSON.stringify(facilities)}>
          <h2 className="text-h-md">Find a unit that fits</h2>
          <p className="text-slate">Tell us what you are storing and every facility shows its closest unit. Not sure? Start one size up: you will be glad of the room.</p>
          <div className="grid gap-1.5">
            <label htmlFor="unit-need" className={LABEL}>
              What are you storing?
            </label>
            <select id="unit-need" name="need" className={CONTROL} defaultValue={DEFAULT_NEED}>
              {NEEDS.map((n) => (
                <option value={n.id} key={n.id}>
                  {n.label}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-1.5">
            <label htmlFor="unit-size" className={LABEL}>
              Unit size
            </label>
            <select id="unit-size" name="size" className={cx(CONTROL, 'max-w-[320px]')} defaultValue={DEFAULT_NEED}>
              {NEEDS.map((n) => (
                <option value={n.id} key={n.id}>
                  {sizeText(n.w, n.d)} ({n.about})
                </option>
              ))}
            </select>
            <p className="text-[13.5px] text-slate">
              Width × depth in feet.{' '}
              <a href="/size-guide/" className={LINK}>
                See every size in the size guide
              </a>
              .
            </p>
          </div>
        </form>
        <div className="grid content-start gap-3">
          <div className="grid gap-1" aria-live="polite">
            <h3 className="text-h-sm" data-unit-title="">
              Units for {need.label.toLowerCase()}
            </h3>
            <p data-unit-summary="">{summaryFor(facilities, need)}</p>
          </div>
          <ul className="border-t border-ink/70" data-unit-results="">
            {facilities.map((facility) => {
              const answer = answerFor(facility, need)
              return (
                <li className={ROW} data-slug={facility.slug} data-fits={String(answer.fits)} key={facility.slug}>
                  <a
                    href={`${facility.url}#units`}
                    className="py-2.5 font-display text-[19px] font-extrabold underline decoration-line underline-offset-4 hover:decoration-lime-deep"
                  >
                    {facility.city}
                  </a>
                  <div className="grid gap-1.5">
                    <div className={LANE} aria-hidden="true">
                      <span className={UNIT} data-unit-box="" style={{ width: lanePart(answer.area) }}></span>
                      <span className={NEED} data-unit-need="" style={{ width: `calc(${lanePart(need.w * need.d)} - 6px)` }}></span>
                    </div>
                    <p className="group-data-[fits=false]/fit:text-slate" data-unit-text="">
                      {answer.text}
                    </p>
                    {/* The special on that unit and Rent arrive with Cubby's live list; until then, the facility's sizes. */}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2" data-unit-action="">
                      {answer.fits && (
                        <a href={`${facility.url}#units`} className={LINK}>
                          See sizes and prices in {facility.city}
                        </a>
                      )}
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
          <p className="text-[14px] text-slate">
            Drawn to scale: the green bar is the room you need and the outline is the unit. Prices are live from our booking system when it answers,
            otherwise online monthly rates. {adminFeeLine}
          </p>
        </div>
      </div>
    </section>
  )
}
