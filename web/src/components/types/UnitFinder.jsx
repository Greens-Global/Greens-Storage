import { adminFeeLine } from '../../data/brand.js'
import { cx, section, wrap } from '../../lib/ui.js'
import { DEFAULT_NEED, NEEDS, SCALE_SQFT, answerFor, fitLabel, lanePart, needFor, sizeText, summaryFor } from '../../lib/unitFit.js'
import { CARD, Scale } from './FitFinder.jsx'

const LABEL = 'text-[15px] font-semibold'
const CONTROL =
  'w-full rounded-[14px] border border-line bg-white px-3.5 py-[11px] text-[16px] outline-none ' +
  '[transition:border-color_0.15s,box-shadow_0.15s] focus:border-lime-deep focus:shadow-[0_0_0_4px_rgba(144,201,0,0.28)]'

// One facility's card, in the vehicle finder's look (src/components/types/FitFinder.jsx):
// the lane is to scale in square feet, the white lines are the unit and the green block is
// the room you need. A facility with nothing big enough shows its largest unit, dashed.
// src/scripts/unit-fit.js sets data-fits, data-exact, the widths, the tag, the sentence
// and the action.
const LINK = 'text-[14.5px] font-semibold text-lime-deep underline-offset-4 hover:underline'

// "Find a unit that fits": say what you are storing (or pick a size), and every facility
// answers with its closest unit, drawn to scale, what it costs, any special, and Rent.
// Printed from the snapshot; src/scripts/unit-fit.js redraws it on every change and swaps
// in Cubby's live units, prices and specials when it can.
//   facilities  in the shape unitFitData() makes (src/lib/inventory.js)
//   live        the site has a Cubby key, so its prices come from Cubby
export default function UnitFinder({ facilities, live }) {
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
          <Scale ticks={[0, 100, 200, SCALE_SQFT]} unit="sq ft" part={lanePart} />
          <ul className="grid gap-2.5" data-unit-results="">
            {facilities.map((facility) => {
              const answer = answerFor(facility, need)
              const wanted = need.w * need.d
              return (
                <li className={CARD} data-slug={facility.slug} data-fits={String(answer.fits)} data-exact={String(answer.area === wanted)} key={facility.slug}>
                  <div className="flex items-center justify-between gap-3">
                    <a
                      href={`${facility.url}#units`}
                      className="font-display text-[19px] font-extrabold underline decoration-line underline-offset-4 hover:decoration-lime-deep"
                    >
                      {facility.city}
                    </a>
                    <span className="fit-tag" data-unit-tag="">
                      {fitLabel(answer, need)}
                    </span>
                  </div>
                  <div className="fit-lane" aria-hidden="true">
                    <span className="fit-space" data-unit-box="" style={{ width: lanePart(answer.area) }}></span>
                    <span className="fit-block is-unit" data-unit-need="" style={{ width: `calc(${lanePart(wanted)} - 8px)` }}>
                      <span data-unit-need-label="">{sizeText(need.w, need.d)}</span>
                    </span>
                  </div>
                  <p className="text-[15px]" data-unit-text="">
                    {answer.text}
                  </p>
                  {/* The special on that unit and Rent arrive with Cubby's live list; until then, the facility's sizes. */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 empty:hidden" data-unit-action="">
                    {answer.fits && (
                      <a href={`${facility.url}#units`} className={LINK}>
                        See sizes and prices in {facility.city}
                      </a>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
          <p className="text-[14px] text-slate">
            Drawn to scale, by floor area: the green block is the room you need and the white lines are the closest unit. {' '}
            {live ? 'Prices are live from our booking system.' : 'Prices are our online monthly rates.'} {adminFeeLine}
          </p>
        </div>
      </div>
    </section>
  )
}
