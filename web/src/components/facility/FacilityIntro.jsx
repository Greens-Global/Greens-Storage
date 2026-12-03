import { reveal, wordRange } from '../../lib/motion.js'
import { tel } from '../../lib/site.js'
import { lede } from '../../lib/ui.js'
import Button from '../Button.jsx'
import Eyebrow from '../Eyebrow.jsx'
import Icon from '../Icon.jsx'
import SplitHeading from '../SplitHeading.jsx'

// The city starts at the third word of "Greens Storage <City>".
const CITY_WORD_INDEX = 2

// Top left of a location page: where you are, the yard's name, a line about it, the
// address, and the two things people do next (call to rent, get directions).
export default function FacilityIntro({ location: l, fullAddress, directionsUrl }) {
  const cityWords = l.city.split(' ').length
  return (
    <div className="grid content-start justify-items-start gap-3">
      <div {...reveal(0.5, { x: -16, y: 0 })}>
        <a href="/locations/" className="text-[14px] font-semibold text-slate hover:text-ink">
          Locations
        </a>{' '}
        <span className="mx-2.5 text-mute">/</span> <Eyebrow>{l.region}</Eyebrow>
      </div>
      <SplitHeading
        as="h1"
        text={`Greens Storage ${l.city}`}
        className="text-[clamp(30px,3.4vw,48px)]"
        highlight={wordRange(CITY_WORD_INDEX, cityWords)}
        delay={0.5}
      />
      <div {...reveal(0.8)}>
        <p className={lede}>{`${l.headline}. ${l.directions}`}</p>
      </div>
      <div className="flex items-center gap-2 font-semibold" {...reveal(0.95)}>
        <Icon name="map-pin" size={18} className="text-lime-deep" /> {fullAddress}
      </div>
      <div className="flex flex-wrap gap-3" {...reveal(1.05)}>
        <Button href={tel(l.phone)} magnetic>
          <Icon name="phone" size={18} /> Rent: {l.phone}
        </Button>
        <Button href={directionsUrl} variant="ghost" target="_blank" rel="noreferrer">
          <Icon name="navigation" size={18} /> Directions
        </Button>
      </div>
    </div>
  )
}
