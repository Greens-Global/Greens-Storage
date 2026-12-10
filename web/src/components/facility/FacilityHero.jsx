import { cx, wrap } from '../../lib/ui.js'
import FacilityIntro from './FacilityIntro.jsx'
import Gallery from './Gallery.jsx'
import HoursCard from './HoursCard.jsx'
import OnSiteCard from './OnSiteCard.jsx'

// On a phone the column wrappers step aside (display: contents) so the four blocks can
// be put in one order: intro, photos, hours, then what is on site.
const COLUMN = 'grid min-w-0 content-start gap-[22px] max-[1000px]:contents'

// Top of a location page. Two independent columns, so neither waits for the other: the
// intro and what is on site on the left, the photos and the hours on the right.
//   fullAddress    street, city, state and ZIP on one line
//   directionsUrl  Google Maps directions to the yard
//   payUrl         the online bill-pay site
export default function FacilityHero({ location: l, fullAddress, directionsUrl, payUrl }) {
  return (
    <section
      data-hero=""
      className="relative overflow-hidden bg-white pb-[clamp(28px,3vw,44px)] pt-[calc(var(--spacing-header)_+_clamp(28px,3.5vw,48px))]"
    >
      <div
        className="grid-lines absolute inset-0 [mask-image:radial-gradient(ellipse_at_20%_30%,#000,transparent_70%)]"
        aria-hidden="true"
      ></div>
      <div
        className={cx(
          wrap,
          'relative grid grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] items-start gap-x-[clamp(28px,4vw,56px)] gap-y-[22px]',
          'max-[1000px]:grid-cols-1',
        )}
      >
        <div className={COLUMN}>
          <FacilityIntro location={l} fullAddress={fullAddress} directionsUrl={directionsUrl} />
          <OnSiteCard location={l} />
        </div>
        <div className={COLUMN}>
          <div className="max-[1000px]:order-1">
            <Gallery photos={l.photos} city={l.city} />
          </div>
          <HoursCard office={l.office} access={l.access} accessExtra={l.accessExtra} payUrl={payUrl} />
        </div>
      </div>
    </section>
  )
}
