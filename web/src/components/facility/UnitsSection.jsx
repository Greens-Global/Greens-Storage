import { wordRange } from '../../lib/motion.js'
import { section, wrap } from '../../lib/ui.js'
import Button from '../Button.jsx'
import Eyebrow from '../Eyebrow.jsx'
import Icon from '../Icon.jsx'
import SplitHeading from '../SplitHeading.jsx'
import UnitCtas from './UnitCtas.jsx'
import UnitGrid from './UnitGrid.jsx'

// The city starts at the third word of "Sizes in <City>."
const CITY_WORD_INDEX = 2

const LIVE_INTRO =
  'Live prices and availability. Pick a size and rent or reserve it online in a few minutes, or call the office and our team will help you choose.'
const STATIC_INTRO =
  'Availability changes daily. Ask about a size online or call the office to hold it. Our team will help you pick the right one.'

// Cubby draws the unit list and runs the rental. The box keeps room for it while its
// script loads, so the page below does not jump; the fallback shows only if the script
// never arrives (src/styles/cubby.css).
function LiveUnits({ cubbyId, city, phone }) {
  return (
    <div className="cubby-box relative min-h-[320px]">
      <cubby-facility facility={cubbyId} layout="list"></cubby-facility>
      <div className="cubby-fallback">
        <p>Live prices are taking longer than usual to load. Ask us about a size and we&apos;ll get right back to you.</p>
        <UnitCtas city={city} phone={phone} />
      </div>
    </div>
  )
}

// The units at this yard: live from Cubby when the site has a Cubby key, otherwise the
// standard size cards with "Check availability" links.
//   hasCubby    whether a Cubby key is set (decided by the page)
//   sizes       enclosed units for the size cards
//   vehicleImg  address of the parking illustration
export default function UnitsSection({ location: l, hasCubby, sizes, vehicleImg }) {
  const cityWords = l.city.split(' ').length
  return (
    <section className={section} id="units">
      <div className={wrap}>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-6">
          <div className="grid content-start justify-items-start gap-3">
            <Eyebrow>Units</Eyebrow>
            <SplitHeading text={`Sizes in ${l.city}.`} className="text-h-lg" highlight={wordRange(CITY_WORD_INDEX, cityWords)} />
          </div>
          <p className="max-w-[42ch] text-slate">{hasCubby ? LIVE_INTRO : STATIC_INTRO}</p>
        </div>
        {hasCubby ? (
          <LiveUnits cubbyId={l.cubbyId} city={l.city} phone={l.phone} />
        ) : (
          <UnitGrid sizes={sizes} vehicleImg={vehicleImg} city={l.city} phone={l.phone} />
        )}
        <div className="mt-8 flex justify-center">
          <Button href="/size-guide/">
            Not sure? Open the size guide <Icon name="arrow-right" size={18} />
          </Button>
        </div>
      </div>
    </section>
  )
}
