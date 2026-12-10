import { reveal } from '../../lib/motion.js'
import { buildNetwork, numberWord } from '../../lib/site.js'
import { cx, lede, wrap } from '../../lib/ui.js'
import SearchBox from '../SearchBox.jsx'
import SplitHeading from '../SplitHeading.jsx'
import HeroMosaic from './HeroMosaic.jsx'

// One column up to 1100px wide: below that the search box no longer fits beside the
// photos. src/components/home/HeroMosaic.jsx switches at the same width.
const COLUMNS =
  'relative grid grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] items-stretch gap-[clamp(28px,3.4vw,56px)] max-[1100px]:grid-cols-[minmax(0,1fr)]'
// The copy sits above the photos (z-10), so the search results can drop down over
// them. min-w-0 and the one shrinkable track keep the search box inside its column.
const COPY = 'relative z-10 grid min-w-0 max-w-[860px] grid-cols-[minmax(0,1fr)] justify-items-start gap-5'
// The fade-in leaves this wrapper as a layer of its own; without a z-index the photo
// tiles, which come later in the page, would paint over the open list of results.
const SEARCH = 'relative z-20 w-full'

// Top of the home page: the headline, intro and location search on the left, and a
// still mosaic of the facilities on the right. The mosaic takes the height of the
// copy, so the headline starts at the top.
export default function Hero({ locations }) {
  const network = buildNetwork(locations)
  return (
    <section data-hero="" className="relative z-20 bg-paper pb-[clamp(28px,3vw,40px)] pt-[calc(var(--spacing-header)_+_30px)]">
      <div className={cx(wrap, COLUMNS)}>
        <div className={COPY}>
          <SplitHeading
            as="h1"
            text="Room for everything that matters."
            highlight={[2]}
            delay={0.55}
            className="text-[clamp(38px,4.3vw,66px)] max-[1100px]:text-[clamp(44px,10vw,80px)]"
          />
          <div {...reveal(0.95)}>
            <p className={lede}>
              Self storage and parking for RVs, boats and trailers at {numberWord(locations.length)} {network.where} yards. Month to
              month, with your own gate code, 6 AM to 10 PM every day.
            </p>
          </div>
          <div className={SEARCH} {...reveal(1.1)}>
            <SearchBox id="loc-q-hero" />
          </div>
        </div>
        <HeroMosaic locations={locations} />
      </div>
    </section>
  )
}
