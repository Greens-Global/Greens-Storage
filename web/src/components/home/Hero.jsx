import { reveal } from '../../lib/motion.js'
import { cx, lede, wrap } from '../../lib/ui.js'
import SearchBox from '../SearchBox.jsx'
import SplitHeading from '../SplitHeading.jsx'
import HeroMosaic from './HeroMosaic.jsx'

// Top of the home page: the headline, intro and location search on the left, and a
// still mosaic of the facilities on the right. The mosaic takes the height of the
// copy, so the headline starts at the top.
export default function Hero({ locations }) {
  return (
    <section data-hero="" className="relative z-20 bg-paper pb-[clamp(28px,3vw,40px)] pt-[calc(var(--spacing-header)_+_30px)]">
      <div
        className={cx(
          wrap,
          'relative grid grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] items-stretch gap-[clamp(28px,3.4vw,56px)]',
          'max-[960px]:grid-cols-[minmax(0,1fr)]',
        )}
      >
        <div className="grid max-w-[860px] justify-items-start gap-5">
          <SplitHeading
            as="h1"
            text="Room for everything that matters."
            highlight={[2]}
            delay={0.55}
            className="text-[clamp(38px,4.3vw,66px)] max-[960px]:text-[clamp(44px,10vw,80px)]"
          />
          <div {...reveal(0.95)}>
            <p className={lede}>
              Simple, fast and affordable self, RV and boat storage. Rent online in minutes, keep it month to month, and get in with
              your own gate code, 6 AM to 10 PM every day.
            </p>
          </div>
          <div className="w-full" {...reveal(1.1)}>
            <SearchBox id="loc-q-hero" />
          </div>
        </div>
        <HeroMosaic locations={locations} />
      </div>
    </section>
  )
}
