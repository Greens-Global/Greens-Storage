import { cx, wrap } from '../../lib/ui.js'

const LARGEST_UNIT_SQFT = 300
const GATE_DAYS_A_YEAR = 365
// Four cells in a row; two rows of two on tablets and phones.
const NARROW_COLUMNS = 2

const NUMBER = 'font-display text-[clamp(34px,3.4vw,52px)] font-extrabold leading-[0.9] tracking-[-0.03em] text-lime-deep'
const LABEL = 'max-w-[16ch] text-[14px] leading-[1.3] text-slate max-[600px]:max-w-none'

// Padding and dividers of one cell. Each side is set once, by where the cell sits in
// the row, so no two classes ever set the same side: the first cell in a row starts at
// the page gutter, and the last one has no divider after it.
function cell(i, total) {
  const startsWideRow = i === 0
  const startsNarrowRow = i % NARROW_COLUMNS === 0
  const endsWideRow = i === total - 1
  const endsNarrowRow = i % NARROW_COLUMNS === NARROW_COLUMNS - 1
  const inFirstNarrowRow = i < NARROW_COLUMNS
  return cx(
    // On a phone the label goes under its number, where it has the cell's full width.
    'flex items-center gap-3.5 border-line py-[22px] pr-6 max-[600px]:flex-col max-[600px]:items-start max-[600px]:gap-1.5 max-[600px]:py-4 max-[600px]:pr-3',
    startsWideRow ? 'pl-0' : startsNarrowRow ? 'pl-6 max-[960px]:pl-0' : 'pl-6 max-[600px]:pl-3',
    !endsWideRow && (endsNarrowRow ? 'border-r max-[960px]:border-r-0' : 'border-r'),
    inFirstNarrowRow && 'max-[960px]:border-b',
  )
}

// Four numbers in a slim band under the hero. They count up as the band scrolls into
// view: src/scripts/app.js reads data-count and data-suffix.
export default function StatsBand({ network, yearsInStorage }) {
  const stats = [
    { count: network.count, label: network.statLabel },
    { count: yearsInStorage, label: 'Years in storage' },
    { count: LARGEST_UNIT_SQFT, suffix: '+', label: 'Sq ft in our largest units', short: 'Sq ft, largest units' },
    { count: GATE_DAYS_A_YEAR, label: 'Days a year of gate access', short: 'Days a year, gate open' },
  ]
  return (
    <div className="border-b border-line bg-white">
      <div className={cx(wrap, 'grid grid-cols-4 max-[960px]:grid-cols-2')}>
        {stats.map(({ count, suffix, label, short }, i) => (
          <div className={cell(i, stats.length)} key={label}>
            <strong className={NUMBER} data-count={count} data-suffix={suffix}>
              0
            </strong>
            {short ? (
              // A shorter label on a phone, where it shares the row with another figure.
              <span className={LABEL}>
                <span className="max-[600px]:hidden">{label}</span>
                <span className="hidden max-[600px]:inline">{short}</span>
              </span>
            ) : (
              <span className={LABEL}>{label}</span>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
