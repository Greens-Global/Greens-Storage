import { cx, wrap } from '../../lib/ui.js'
import Icon from '../Icon.jsx'
import SearchBox from '../SearchBox.jsx'

// One photo of a real facility across the whole page, as the old site had it, with the
// headline, one line and the location search over it. A dark wash from the left keeps the
// white text readable; the facility's name sits in the bottom corner, on a small dark
// label of its own so it reads over the bright window glass behind it (12/17/2026).
// The photo (Escondido) has open sky on its left and the GREENS sign in its middle. On a
// wide screen it is drawn wider than the page from the left edge, which moves the sign to
// the right of the headline; the headline is three short lines over the sky. On narrower
// screens the photo is cropped to its left side, the sky, for the same reason.
const PHOTO_SIZES = '100vw'
const PHOTO =
  'absolute inset-y-0 left-0 h-full w-[130%] max-w-none object-cover object-[0%_35%] ' +
  'max-[1100px]:w-full max-[1100px]:object-[6%_center] max-[760px]:object-[0%_center]'
const WASH =
  'absolute inset-0 bg-[linear-gradient(90deg,rgb(16_18_14/0.72)_0%,rgb(16_18_14/0.5)_40%,rgb(16_18_14/0.12)_100%)] ' +
  'max-[760px]:bg-[linear-gradient(180deg,rgb(16_18_14/0.66)_0%,rgb(16_18_14/0.78)_100%)]'
const PATH = 'font-semibold text-white underline decoration-lime underline-offset-4 hover:text-lime'
// Above what follows (z-20), so the search results can drop down over it.
const SECTION = 'relative z-20 isolate'
const INNER =
  'relative grid min-h-[min(720px,86vh)] grid-cols-[minmax(0,1fr)] content-center gap-5 pb-[clamp(56px,7vw,96px)] pt-[calc(var(--spacing-header)_+_clamp(48px,6vw,96px))] ' +
  'max-[760px]:min-h-0'

// The facility whose photo opens the home page: the lowest "heroRank" in src/data/locations.js.
const lead = (locations) => locations.filter((l) => l.hero).toSorted((a, b) => a.heroRank - b.heroRank)[0]

// Top of the home page: the photo, the headline, what we rent, and the location search.
export default function Hero({ locations }) {
  const shown = lead(locations)
  return (
    <section className={SECTION}>
      {/* The photo and its wash are clipped on their own, so the search results are not. */}
      <div className="absolute inset-0 -z-10 overflow-hidden bg-ink">
        {shown && (
          <img
            src={shown.hero.large}
            srcSet={shown.hero.srcset}
            sizes={shown.hero.srcset ? PHOTO_SIZES : undefined}
            width={shown.hero.largeWidth}
            height={shown.hero.largeHeight}
            alt={`Greens Storage in ${shown.city}`}
            fetchPriority="high"
            className={PHOTO}
          />
        )}
        <div className={WASH}></div>
      </div>
      <div className={cx(wrap, INNER)}>
        {/* Three lines ("Room for / everything / that matters.") so it stays on the sky, clear of the sign. */}
        <h1 className="max-w-[9.5ch] text-[clamp(40px,5vw,76px)] leading-[1.02] text-white max-[760px]:max-w-[14ch]">
          {/* "everything" in the bright brand green: on the dark photo the deep shade would not read. */}
          Room for <span className="text-lime">everything</span> that matters.
        </h1>
        <p className="max-w-[30ch] text-[clamp(17px,1.5vw,21px)] leading-[1.45] text-white/90">
          Clear the garage, park the boat and win back your driveway.
        </p>
        <div className="relative z-20 mt-[clamp(8px,1.6vw,20px)] w-full max-w-[920px]">
          <SearchBox id="loc-q-hero" size="lg" />
        </div>
        {/* The two finders, as a quiet line rather than more buttons. */}
        <p className="text-[15px] text-white/90">
          Or find by what you are storing:{' '}
          <a href="/self-storage/" className={PATH}>
            Self-storage
          </a>
          <span aria-hidden="true"> · </span>
          <a href="/storage-types/rv-boat/" className={PATH}>
            RV, boat or trailer
          </a>
        </p>
        {shown && (
          <a
            href={shown.url}
            className="absolute bottom-4 right-gutter inline-flex items-center gap-1.5 rounded-full bg-ink/70 px-3 py-1.5 text-[13px] font-semibold text-white hover:bg-ink max-[760px]:hidden"
          >
            <Icon name="map-pin" size={14} className="text-lime" />
            Greens Storage, {shown.city}
          </a>
        )}
      </div>
    </section>
  )
}
