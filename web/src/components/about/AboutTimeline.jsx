import { reveal } from '../../lib/motion.js'
import { cx, section, wrap } from '../../lib/ui.js'
import SectionHeading from './SectionHeading.jsx'

const MILESTONES = [
  {
    year: '1955',
    title: 'Greens Global begins',
    body: 'A family-owned Southern California company, owned and operated by the same family ever since.',
  },
  {
    year: '2001',
    title: 'Greens Storage opens in Temecula',
    body: 'Dr. Rajesh J. Kadakia founds Greens Storage with its first facility on Rainbow Canyon Road.',
  },
  {
    year: 'Growth',
    title: 'Riverside & San Diego County',
    body: 'Murrieta, Escondido and Valley Center join, each with RV, boat and self storage.',
  },
  {
    year: 'Growth',
    title: 'Northern California',
    body: 'Fairfield, formerly Sun-Ray RV & Boat Storage, joins under new ownership and management.',
  },
]

// The present-day entry is built from the location list, so new sites show up here.
const today = (network) => ({
  year: 'Today',
  title: `${network.CountWord} locations in ${network.where}`,
  body: `${network.cities}.`,
})

const STAGGER = 0.08
const RISE_PX = 20
// On narrow screens the rail turns vertical: the dot sits in a slim first column and
// the year, title and text stack in the second.
const IN_TEXT_COLUMN = 'max-[960px]:col-start-2'
// Each item draws its own stretch of the rail (::before) and its dot (::after); side
// by side the stretches join into one line.
const RAIL =
  'relative -mr-[22px] h-4 ' +
  "before:absolute before:inset-x-0 before:top-[7px] before:h-0.5 before:content-[''] " +
  "after:absolute after:left-0 after:top-0 after:size-4 after:rounded-full after:border-[3px] after:border-lime after:bg-white after:content-[''] " +
  'max-[960px]:col-start-1 max-[960px]:row-start-1 max-[960px]:mr-0 max-[960px]:mt-1 max-[960px]:before:hidden'
const RAIL_SOLID = 'before:bg-lime'
// The last stretch fades out instead of stopping dead.
const RAIL_FADING = 'before:bg-[linear-gradient(90deg,var(--color-lime),rgba(141,198,63,0))]'

function Milestone({ item, index, last }) {
  return (
    <li
      className="grid content-start gap-2 pr-[22px] max-[960px]:grid-cols-[16px_minmax(0,1fr)] max-[960px]:gap-x-3.5 max-[960px]:pr-0"
      {...reveal(index * STAGGER, { y: RISE_PX })}
    >
      <span className={cx('font-display text-[clamp(22px,2.2vw,30px)] font-extrabold leading-none text-lime-deep', IN_TEXT_COLUMN)}>
        {item.year}
      </span>
      <span className={cx(RAIL, last ? RAIL_FADING : RAIL_SOLID)} aria-hidden="true"></span>
      <h3 className={cx('mt-1 text-[17px] leading-tight', IN_TEXT_COLUMN)}>{item.title}</h3>
      <p className={cx('text-[14.5px] leading-normal text-slate', IN_TEXT_COLUMN)}>{item.body}</p>
    </li>
  )
}

// The milestones run left to right along one rail, so the whole story fits in one view.
//   network  counts and place names worked out from the location list (src/lib/site.js)
export default function AboutTimeline({ network }) {
  const items = [...MILESTONES, today(network)]
  return (
    <section className={cx(section, 'bg-white')}>
      <div className={wrap}>
        <SectionHeading eyebrow="Milestones" title="How we got here." highlight={[3]} />
        {/* One column per milestone: five of them. */}
        <ol className="grid grid-cols-5 max-[960px]:grid-cols-1 max-[960px]:gap-[18px]">
          {items.map((item, index) => (
            <Milestone item={item} index={index} last={index === items.length - 1} key={item.title} />
          ))}
        </ol>
      </div>
    </section>
  )
}
