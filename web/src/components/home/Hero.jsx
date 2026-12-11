import { cx, lede, wrap } from '../../lib/ui.js'
import SearchBox from '../SearchBox.jsx'

// The headline and its line beside the photo, then the search across the whole width,
// its edges on the page's edges. One column up to 1100px wide.
const COLUMNS =
  'relative grid grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] items-center gap-x-[clamp(28px,3.4vw,56px)] gap-y-[clamp(28px,3vw,44px)] max-[1100px]:grid-cols-[minmax(0,1fr)]'
const COPY = 'grid min-w-0 content-center justify-items-start gap-5'
// Above the photo (z-20), so the search results can drop down over what follows.
const SEARCH = 'relative z-20 col-span-full w-full max-[1100px]:row-start-2'
const PHOTO_SIZES = '(max-width: 1100px) 92vw, 42vw'

// The facility whose photo opens the home page: the lowest "heroRank" in src/data/locations.js.
const lead = (locations) => locations.filter((l) => l.hero).toSorted((a, b) => a.heroRank - b.heroRank)[0]

// Top of the home page: the headline, what we rent and where, the location search, and one photo of
// a real facility with its name under it.
export default function Hero({ locations }) {
  const shown = lead(locations)
  return (
    <section className="relative z-20 bg-paper pb-[clamp(28px,3vw,40px)] pt-[calc(var(--spacing-header)_+_30px)]">
      <div className={cx(wrap, COLUMNS)}>
        <div className={COPY}>
          <h1 className="text-[clamp(36px,4.4vw,68px)] leading-[1.03]">
            {/* The one word in the brand green, the deep shade: the bright one is too light to read on paper. */}
            Room for <span className="text-lime-deep">everything</span> that matters.
          </h1>
          <p className={cx(lede, 'max-w-[36ch]')}>Clear the garage, park the boat and win back your driveway.</p>
        </div>
        {shown && (
          <figure className="grid gap-2">
            <a href={shown.url} className="block overflow-hidden rounded-card bg-paper-3">
              <img
                src={shown.hero.large}
                srcSet={shown.hero.srcset}
                sizes={shown.hero.srcset ? PHOTO_SIZES : undefined}
                width={shown.hero.largeWidth}
                height={shown.hero.largeHeight}
                alt={`Greens Storage in ${shown.city}`}
                fetchPriority="high"
                className="aspect-[16/10] w-full object-cover max-[1100px]:aspect-[16/9]"
              />
            </a>
            <figcaption className="text-[14px] text-slate">
              Greens Storage {shown.city}, {shown.address}
            </figcaption>
          </figure>
        )}
        <div className={SEARCH}>
          <SearchBox id="loc-q-hero" size="lg" />
        </div>
      </div>
    </section>
  )
}
