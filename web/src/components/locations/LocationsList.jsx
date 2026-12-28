import { wrap } from '../../lib/ui.js'
import LocationsMap from '../LocationsMap.jsx'
import LocationCard from './LocationCard.jsx'
import LocationFilters from './LocationFilters.jsx'
import SizeNote from './SizeNote.jsx'

// Every location as a card beside a map that follows the page down (above the cards
// on narrower screens). All of them are in the HTML; src/scripts/locations.js hides the
// ones a filter rules out, puts them nearest first for a ZIP code or town, and shows the
// "no match" row (data-empty) when a storage type leaves none. The script finds the
// cards by "loc-cards" and data-slug.
export default function LocationsList({ locations, storageTypes, network, live }) {
  return (
    <section className="relative pb-section pt-[clamp(28px,3vw,44px)]" data-locations="">
      <div className={wrap}>
        <LocationFilters storageTypes={storageTypes} />
        <SizeNote />
        {/* What a search did: "Nearest to Oceanside first" or "No location matches ...".
            Written by src/scripts/locations.js. */}
        <p className="mb-4 text-[15px] text-slate [&_strong]:text-ink" data-search-note="" aria-live="polite" hidden></p>

        <div className="grid grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] items-start gap-8 max-[1100px]:grid-cols-[1fr]">
          <ul className="loc-cards grid gap-2.5">
            {locations.map((l) => (
              <li key={l.slug} data-slug={l.slug} data-types={l.types.join(' ')} className="[&.on>.loc-card]:border-lime-deep [&.on>.loc-card]:bg-lime-wash">
                <LocationCard location={l} live={live} />
              </li>
            ))}
            <li className="rounded-card bg-white p-10 text-center text-slate" data-empty="" hidden>
              No facility matches that search and storage type.{' '}
              <a href="/locations/" data-filter-reset="">
                Show all {network.countWord}
              </a>
            </li>
          </ul>
          <aside className="sticky top-[100px] max-[1100px]:static max-[1100px]:-order-1 max-[1100px]:max-w-[520px]">
            {/* Shorter on a phone, where it sits above the list: the list is what people came for. */}
            <div className="relative h-[min(72vh,640px)] overflow-hidden rounded-card border border-line max-[760px]:h-[max(300px,44svh)]">
              {/* The map has a pin for every facility to tab through; this steps over it. */}
              <a
                href="#site-footer"
                className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-[500] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-[14px] focus:font-bold focus:text-white"
              >
                Skip the map
              </a>
              <LocationsMap fit="card" />
            </div>
          </aside>
        </div>
      </div>
    </section>
  )
}
