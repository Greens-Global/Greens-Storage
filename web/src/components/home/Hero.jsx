import { cx, lede, wrap } from '../../lib/ui.js'
import SearchBox from '../SearchBox.jsx'

// One column up to 1100px wide: below that the search box no longer fits beside the photo.
const COLUMNS =
  'relative grid grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] items-center gap-[clamp(28px,3.4vw,56px)] max-[1100px]:grid-cols-[minmax(0,1fr)]'
// The copy sits above the photo (z-10), so the search results can drop down over it.
// min-w-0 and the one shrinkable track keep the search box inside its column.
const COPY = 'relative z-10 grid min-w-0 max-w-[860px] grid-cols-[minmax(0,1fr)] justify-items-start gap-5'
const PHOTO_SIZES = '(max-width: 1100px) 92vw, 42vw'

// The facility whose photo opens the home page: the lowest "heroRank" in src/data/locations.js.
const lead = (locations) => locations.filter((l) => l.hero).toSorted((a, b) => a.heroRank - b.heroRank)[0]

// Top of the home page: the headline, what we rent and where, the location search, and one photo of
// a real facility with its name under it.
export default function Hero({ locations, network }) {
  const shown = lead(locations)
  return (
    <section className="relative z-20 bg-paper pb-[clamp(28px,3vw,40px)] pt-[calc(var(--spacing-header)_+_30px)]">
      <div className={cx(wrap, COLUMNS)}>
        <div className={COPY}>
          <h1 className="text-[clamp(34px,3.8vw,58px)]">
            {/* The one word in the brand green, the deep shade: the bright one is too light to read on paper. */}
            Room for <span className="text-lime-deep">everything</span> that matters.
          </h1>
          <p className={lede}>
            Self-storage and parking for RVs, boats and trailers at {network.countWord} storage facilities in {network.cities}. Month-to-month, with your own gate code, 6 AM to 10 PM every day.
          </p>
          <div className="relative z-20 w-full">
            <SearchBox id="loc-q-hero" />
          </div>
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
      </div>
    </section>
  )
}
