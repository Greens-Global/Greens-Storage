import { locationsWithType } from '../../lib/site.js'
import { cx, wrap } from '../../lib/ui.js'
import Icon from '../Icon.jsx'

// One kind of storage: its photo beside what it is. The border darkens on hover.
const CARD =
  'group relative grid grid-cols-[minmax(0,0.42fr)_minmax(0,0.58fr)] overflow-hidden rounded-card border border-line bg-white ' +
  'transition-colors duration-150 hover:border-ink/40 max-[520px]:grid-cols-1'
// The link's ::after covers the card, so the whole card is the link.
const CARD_LINK =
  "inline-flex flex-none items-center gap-1.5 text-[14.5px] font-bold text-lime-deep after:absolute after:inset-0 after:content-['']"

// Every facility has it: say so instead of listing all the cities. More than two cities
// read "Escondido and 2 more" on a computer, with every city in the hover title; a phone
// has no hover, so it lists them all.
function whereLabel(type, locations) {
  const where = locationsWithType(type.slug, locations)
  const all = where.map((l) => l.city).join(', ')
  if (where.length === locations.length) return { short: 'At every facility', all }
  if (where.length > 2) return { short: `${where[0].city} and ${where.length - 1} more`, all }
  return { short: where.map((l) => l.city).join(' and '), all }
}

// One storage type: photo on the left, what it is, four facts about it, where to find it.
function TypeCard({ type, cities }) {
  return (
    <article className={CARD}>
      <div className="relative min-h-[190px] overflow-hidden bg-paper-2 max-[520px]:min-h-[170px]">
        {type.photo && (
          <img
            className="absolute inset-0 size-full object-cover"
            src={type.photo.large}
            alt=""
            loading="lazy"
          />
        )}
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
          {/* Where it is offered, kept short enough for one line; the full list is the title.
              On a phone the full list, wrapped. */}
          <span className="flex min-w-0 items-center gap-1.5 text-[12.5px] text-slate max-[760px]:items-start" title={cities.all}>
            <Icon name="map-pin" size={13} className="flex-none max-[760px]:mt-[3px]" />{' '}
            <span className="truncate max-[760px]:hidden">{cities.short}</span>
            <span className="hidden max-[760px]:inline">{cities.short === 'At every facility' ? cities.short : cities.all}</span>
          </span>
          <a href={type.url} className={CARD_LINK}>
            Sizes and prices<span className="sr-only"> for {type.name}</span> <Icon name="arrow-right" size={16} />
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
      <div className={cx(wrap, 'grid grid-cols-2 gap-4 max-[1100px]:grid-cols-1')}>
        {types.map((type) => (
          <TypeCard type={type} cities={whereLabel(type, locations)} key={type.slug} />
        ))}
      </div>
    </section>
  )
}
