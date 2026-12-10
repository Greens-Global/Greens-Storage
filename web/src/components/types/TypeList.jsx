import { reveal } from '../../lib/motion.js'
import { locationsWithType } from '../../lib/site.js'
import { cx, wrap } from '../../lib/ui.js'
import Icon from '../Icon.jsx'

// The whole card lifts on hover; "group" lets the photo and the link react to it too.
const CARD =
  'group relative grid grid-cols-[minmax(0,0.42fr)_minmax(0,0.58fr)] overflow-hidden rounded-[22px] border border-line bg-white ' +
  'transition-[translate,box-shadow] duration-500 ease-brand hover:-translate-y-[3px] hover:shadow-[0_18px_40px_rgba(18,20,24,0.1)] ' +
  'max-[520px]:grid-cols-1'
// The link's ::after covers the card, so the whole card is the link.
const CARD_LINK =
  'inline-flex flex-none items-center gap-1.5 text-[14.5px] font-bold text-lime-deep transition-[gap] duration-300 ease-brand ' +
  "group-hover:gap-2.5 after:absolute after:inset-0 after:content-['']"

// Every yard has it: say so instead of listing all the cities. More than two cities
// read "Escondido and 2 more", with every city in the hover title.
function whereLabel(type, locations) {
  const where = locationsWithType(type.slug, locations)
  const all = where.map((l) => l.city).join(', ')
  if (where.length === locations.length) return { short: `All ${locations.length} locations`, all }
  if (where.length > 2) return { short: `${where[0].city} and ${where.length - 1} more`, all }
  return { short: where.map((l) => l.city).join(' and '), all }
}

// One storage type: photo on the left, what it is, four selling points, where to find it.
function TypeCard({ type, cities }) {
  return (
    <article className={CARD}>
      <div className="relative min-h-[190px] overflow-hidden bg-paper-2 max-[520px]:min-h-[170px]">
        {type.photo && (
          <img
            className="absolute inset-0 size-full object-cover transition-transform duration-[1200ms] ease-brand group-hover:scale-[1.06]"
            src={type.photo.large}
            alt=""
            loading="lazy"
          />
        )}
        <span className="absolute left-3 top-3 grid size-[38px] place-items-center rounded-xl bg-lime text-ink">
          <Icon name={type.icon} size={20} />
        </span>
      </div>
      <div className="flex flex-col gap-2.5 px-5 py-[18px]">
        <h2 className="text-h-sm">{type.name}</h2>
        <p className="text-[14.5px] leading-normal text-slate">{type.body}</p>
        <ul className="grid grid-cols-2 gap-x-3 gap-y-[5px] text-[13.5px] font-semibold max-[520px]:grid-cols-[1fr]">
          {type.points.map((point) => (
            <li className="flex items-center gap-1.5" key={point}>
              <Icon name="check" size={14} className="flex-none text-lime-deep" /> {point}
            </li>
          ))}
        </ul>
        <div className="mt-auto flex items-center justify-between gap-3.5 border-t border-line pt-2.5">
          {/* Where it is offered, kept short enough for one line; the full list is the title. */}
          <span className="flex min-w-0 items-center gap-1.5 text-[12.5px] text-slate" title={cities.all}>
            <Icon name="map-pin" size={13} className="flex-none" /> <span className="truncate">{cities.short}</span>
          </span>
          <a href={type.url} className={CARD_LINK}>
            Learn more<span className="sr-only"> about {type.name}</span> <Icon name="arrow-right" size={16} />
          </a>
        </div>
      </div>
    </article>
  )
}

// Storage types list: two compact cards per row. The section starts a little closer
// to the title band than a standard section does.
export default function TypeList({ types, locations }) {
  return (
    <section className="relative pb-section pt-[clamp(24px,2.6vw,36px)]">
      <div className={cx(wrap, 'grid grid-cols-2 gap-4 max-[1100px]:grid-cols-1')} {...reveal()}>
        {types.map((type) => (
          <TypeCard type={type} cities={whereLabel(type, locations)} key={type.slug} />
        ))}
      </div>
    </section>
  )
}
