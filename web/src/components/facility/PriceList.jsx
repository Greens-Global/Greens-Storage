import { adminFee } from '../../data/brand.js'
import { money } from '../../lib/inventory.js'
import { button, cx } from '../../lib/ui.js'

// One row is one group of sizes: Small, Medium, Large or Extra large. It says what the
// group holds, lists the sizes inside it with the price of each, gives the lowest price
// and a way to ask whether one is open. Four columns on a wide screen, the same widths in every row
// so the rows line up. On a phone the name and the price share the first line and the
// rest runs under them.
// "is-wanted" (src/scripts/facility-page.js) marks the group a visitor came looking for, and the
// exact size inside it when the facility has that size.
// The row under the pointer turns white, a little past the text on each side.
const ROW =
  'price-row grid grid-cols-[clamp(170px,19vw,250px)_minmax(0,1fr)_11.5rem_auto] items-start gap-x-8 gap-y-2 border-b border-line py-5 ' +
  'transition-[background-color,box-shadow] duration-150 [&:not(.is-wanted):hover]:bg-white [&:not(.is-wanted):hover]:shadow-[-16px_0_0_#fff,16px_0_0_#fff] ' +
  'max-[760px]:grid-cols-[minmax(0,1fr)_auto] max-[760px]:items-baseline max-[760px]:gap-x-4 max-[760px]:py-4 ' +
  '[&.is-wanted]:bg-lime-wash [&.is-wanted]:shadow-[0_0_0_10px_var(--color-lime-wash)]'
const NAME = 'font-display text-[26px] font-extrabold leading-none tracking-[-0.03em] max-[760px]:text-[23px]'
const SMALL = 'text-[13.5px] text-slate'
const DETAILS = 'grid gap-1.5 max-[760px]:col-span-2 max-[760px]:row-start-2'
const SIZES = 'flex flex-wrap gap-x-5 gap-y-1 text-[15px]'
// One size and its price. The extra padding gives the "wanted" mark room around the text.
const SIZE_ITEM = '-mx-1.5 whitespace-nowrap rounded-[7px] px-1.5 [&.is-wanted]:bg-lime'
const PRICE = 'whitespace-nowrap text-right'
const ASK = cx(button({ variant: 'ghost', size: 'sm' }), 'max-[760px]:col-span-2 max-[760px]:row-start-3 max-[760px]:justify-self-start')

function Price({ from }) {
  return (
    <p className={PRICE}>
      <span className={SMALL}>from </span>
      <strong className="font-display text-[22px] font-extrabold tracking-[-0.02em]">{money(from)}</strong>
      <span className={SMALL}> /mo</span>
      {/* The fee on the price tag itself, as the old site had it ("$79/mo + $25 admin fee"). */}
      <span className="block pt-1 text-[12.5px] leading-[1.35] text-slate">+ {adminFee}</span>
    </p>
  )
}

// One kind of space at a facility ("Storage units" or "RV, boat and vehicle parking"), as
// up to four rows.
//   id      for the link from the top of the section
//   title   the heading
//   note    one line beside it
//   groups  from src/lib/inventory.js (unitGroups or spaceGroups)
//   aside   one line under the rows, when there is something to add
export default function PriceList({ id, title, note, groups, city, aside }) {
  if (groups.length === 0) return null
  return (
    <div id={id} className="scroll-mt-[calc(var(--spacing-header)_+_16px)]">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 pb-3">
        <h3 className="text-h-sm">{title}</h3>
        {note && <p className={cx(SMALL, 'max-w-[60ch]')}>{note}</p>}
      </div>
      <ul className="border-t border-ink/70">
        {groups.map((group) => (
          <li className={ROW} data-group={group.id} data-kind={group.kind} key={group.id}>
            <p className="max-[760px]:flex max-[760px]:flex-wrap max-[760px]:items-baseline max-[760px]:gap-x-2.5">
              <span className={NAME}>{group.name}</span>
              <span className={cx(SMALL, 'block pt-1.5 max-[760px]:pt-0')}>{group.range}</span>
            </p>
            <div className={DETAILS}>
              <p className="text-[15px] text-slate">{group.holds}</p>
              <ul className={SIZES} aria-label={`${group.name} sizes and monthly prices`}>
                {group.sizes.map((size) => (
                  <li className={SIZE_ITEM} data-size-key={size.key} data-measure={size.measure} key={size.key}>
                    <strong className="font-display font-bold">{size.label}</strong> {money(size.from)}
                  </li>
                ))}
              </ul>
              {group.tags.length > 0 && <p className="text-[13.5px] font-semibold text-lime-deep">{group.tags.join(' · ')}</p>}
            </div>
            <Price from={group.from} />
            <a
              href="#request"
              className={ASK}
              data-request-group={group.id}
              aria-label={`Check availability of a ${group.name.toLowerCase()} ${group.kind === 'space' ? 'space' : 'unit'} in ${city}`}
            >
              Check availability
            </a>
          </li>
        ))}
      </ul>
      {aside && <p className={cx(SMALL, 'pt-3')}>{aside}</p>}
    </div>
  )
}
