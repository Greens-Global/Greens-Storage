import { cx, wrap } from '../../lib/ui.js'
import SearchBox from '../SearchBox.jsx'

// One photo across the whole width, edge to edge, with the headline, its line and the
// search over its lower part. The photo fades into the paper colour under the words, so the
// headline keeps its ink and its deep green, and the building and its sign stay clear above.
// Not overflow-hidden: the search results drop down over the section below.
const SECTION =
  'relative z-20 isolate grid min-h-[clamp(660px,90vh,880px)] items-end pb-[clamp(36px,5vw,64px)] pt-[calc(var(--spacing-header)_+_40px)] ' +
  'max-[760px]:min-h-[720px]'
const PHOTO = 'absolute inset-0 -z-10 h-full w-full object-cover object-[50%_8%] max-[760px]:h-[58%] max-[760px]:object-center'
// Paper under the words, clear over the facility.
const WASH =
  'pointer-events-none absolute inset-0 -z-10 ' +
  'bg-[linear-gradient(0deg,rgb(243,244,238)_0%,rgba(243,244,238,0.96)_40%,rgba(243,244,238,0.55)_52%,rgba(243,244,238,0)_64%)] ' +
  'max-[760px]:bg-[linear-gradient(180deg,rgba(243,244,238,0)_0%,rgba(243,244,238,0)_30%,rgba(243,244,238,0.92)_50%,rgb(243,244,238)_60%)]'
const COPY = 'grid max-w-[860px] grid-cols-[minmax(0,1fr)] justify-items-start gap-5'
const CAPTION =
  'absolute right-[var(--spacing-gutter)] top-[calc(var(--spacing-header)_+_44px)] text-[13px] font-semibold text-white [text-shadow:0_1px_6px_rgba(0,0,0,0.6)] hover:underline ' +
  'max-[760px]:hidden'
const PHOTO_SIZES = '100vw'

// The facility whose photo opens the home page: the lowest "heroRank" in src/data/locations.js.
const lead = (locations) => locations.filter((l) => l.hero).toSorted((a, b) => a.heroRank - b.heroRank)[0]

// Top of the home page: a real facility's photo across the page, the headline, one line
// and the location search, the one thing to do here.
export default function Hero({ locations }) {
  const shown = lead(locations)
  return (
    <section className={SECTION} data-hero="">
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
      <div className={WASH} aria-hidden="true"></div>
      {/* min-w-0: a grid item, it would otherwise grow to the search row's widest and run off a phone. */}
      <div className={cx(wrap, 'min-w-0')}>
        <div className={COPY}>
          <h1 className="text-[clamp(38px,4.6vw,68px)] leading-[1.02]">
            {/* The one word in the brand green, the deep shade: the bright one is too light to read on paper. */}
            Room for <span className="text-lime-deep">everything</span> that matters.
          </h1>
          <p className="max-w-[36ch] text-lede text-ink/80">Clear the garage, park the boat and win back your driveway.</p>
          <div className="relative z-20 mt-2 w-full max-w-[760px]">
            <SearchBox id="loc-q-hero" size="lg" />
          </div>
        </div>
      </div>
      {shown && (
        <a href={shown.url} className={CAPTION}>
          Greens Storage {shown.city}
        </a>
      )}
    </section>
  )
}
