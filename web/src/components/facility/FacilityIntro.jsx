import { reveal, wordRange } from '../../lib/motion.js'
import { tel } from '../../lib/site.js'
import { lede } from '../../lib/ui.js'
import Button from '../Button.jsx'
import Icon from '../Icon.jsx'
import SplitHeading from '../SplitHeading.jsx'

// The city starts at the third word of "Greens Storage <City>".
const CITY_WORD_INDEX = 2

// Top left of a location page: where you are, the yard's name, a line about it, the
// address, and the two things people do next (call to rent, get directions). The
// trail above the name is a real breadcrumb: Locations, then this yard.
export default function FacilityIntro({ location: l, fullAddress, directionsUrl }) {
  const cityWords = l.city.split(' ').length
  return (
    <div className="grid content-start justify-items-start gap-3">
      <nav aria-label="Breadcrumb" {...reveal(0.5, { x: -16, y: 0 })}>
        <ol className="flex items-center text-[14px] font-semibold text-slate">
          <li>
            <a href="/locations/" className="hover:text-ink">
              Locations
            </a>
          </li>
          <li className="before:mx-2.5 before:text-mute before:content-['/']">
            <a href={l.url} aria-current="page" className="text-ink">
              {l.city}
            </a>
          </li>
        </ol>
      </nav>
      <SplitHeading
        as="h1"
        text={`Greens Storage ${l.city}`}
        className="text-[clamp(30px,3.4vw,48px)]"
        highlight={wordRange(CITY_WORD_INDEX, cityWords)}
        delay={0.5}
      />
      <p className="-mt-1 text-[15px] font-semibold text-lime-deep" {...reveal(0.7)}>
        {l.region}
      </p>
      <div {...reveal(0.8)}>
        <p className={lede}>{`${l.headline}. ${l.directions}`}</p>
      </div>
      <div className="flex items-center gap-2 font-semibold" {...reveal(0.95)}>
        <Icon name="map-pin" size={18} className="text-lime-deep" /> {fullAddress}
      </div>
      <div className="flex flex-wrap gap-3" {...reveal(1.05)}>
        <Button href={tel(l.phone)} magnetic>
          <Icon name="phone" size={18} /> Call {l.phone}
        </Button>
        <Button href={directionsUrl} variant="ghost" target="_blank" rel="noreferrer">
          <Icon name="navigation" size={18} /> Directions
        </Button>
      </div>
    </div>
  )
}
