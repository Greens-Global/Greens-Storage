import { SEARCH_PARAM } from '../../lib/nearby.js'
import Icon from '../Icon.jsx'

// The storage types offered as quick filters, in this order.
const FILTER_TYPES = ['rv-boat', 'drive-up', 'climate-controlled', 'commercial']

// A filter pill. src/scripts/locations.js adds "on" to the chosen one, which turns it
// dark; hovering any pill, chosen or not, gives it a green border.
// On a phone it is 44px tall, so a thumb lands on the right one.
const PILL =
  'pill group/pill inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-[7px] text-[14px] font-semibold max-[760px]:min-h-11 ' +
  '[transition:border-color_0.15s,background-color_0.15s] hover:border-lime-deep ' +
  '[&.on]:border-ink [&.on]:bg-ink [&.on]:text-white [&.on]:hover:border-lime-deep'

// The tools above the list: a city or ZIP box and one pill per storage type.
// src/scripts/locations.js filters the cards as you type or pick a pill, and applies
// ?near= and ?type= from the address when the page opens.
export default function LocationFilters({ storageTypes }) {
  const types = FILTER_TYPES.map((slug) => storageTypes.find((t) => t.slug === slug)).filter(Boolean)
  return (
    // #find and data-bar-twin: the phone bar's Search leads here, and waits while it is on screen.
    <form className="mb-5 grid scroll-mt-[var(--spacing-header)] gap-3" method="get" action="/locations/" id="find" data-bar-twin="">
      <label className="flex h-12 max-w-[460px] items-center gap-2.5 rounded-full border border-line bg-white px-[18px] [transition:box-shadow_0.15s] focus-within:border-lime-deep focus-within:shadow-[0_0_0_4px_rgba(144,201,0,0.28)]">
        <Icon name="search" size={18} className="text-slate" />
        <input
          name={SEARCH_PARAM}
          placeholder="City or ZIP code"
          aria-label="City or ZIP code"
          enterKeyHint="search"
          className="min-w-0 flex-1 border-0 bg-transparent text-[16px] outline-none"
          data-filter-q=""
        />
        {/* A 44px square around the small X; the negative margin keeps the box the same width. */}
        <button type="button" className="-mr-3.5 grid size-11 flex-none place-items-center rounded-full" aria-label="Clear" data-filter-clear="" hidden>
          <Icon name="x" size={16} className="text-slate" />
        </button>
      </label>
      <div className="flex flex-wrap gap-2">
        {types.map((t) => (
          // A plain link without the script (it opens the list with that type picked);
          // the script turns it into an on/off toggle, hence role="button". Prefetch is
          // off because it only leads back to this same page.
          <a
            href={`/locations/?type=${t.slug}`}
            className={PILL}
            role="button"
            data-filter-type={t.slug}
            data-astro-prefetch="false"
            aria-pressed="false"
            key={t.slug}
          >
            <Icon name={t.icon} size={15} className="group-[.on]/pill:text-lime" /> {t.name}
          </a>
        ))}
      </div>
    </form>
  )
}
