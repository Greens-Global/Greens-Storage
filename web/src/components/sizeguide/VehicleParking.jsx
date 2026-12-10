import { reveal } from '../../lib/motion.js'
import { cx, section, wrap } from '../../lib/ui.js'
import Button from '../Button.jsx'
import Eyebrow from '../Eyebrow.jsx'
import Icon from '../Icon.jsx'
import SplitHeading from '../SplitHeading.jsx'

// Closing band: the parking illustration beside a pointer to RV and boat storage.
//   image  address of the parking illustration
export default function VehicleParking({ image }) {
  return (
    <section className={cx(section, 'bg-white')}>
      <div className={cx(wrap, 'grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-center gap-[clamp(28px,4vw,56px)] max-[960px]:grid-cols-[1fr]')}>
        <div className="grid place-items-center rounded-3xl bg-paper p-4" {...reveal()}>
          <img src={image} alt="Vehicle parking illustration" loading="lazy" className="max-h-[200px] w-auto" />
        </div>
        <div className="grid content-center justify-items-start gap-3">
          <Eyebrow>Vehicle parking</Eyebrow>
          <SplitHeading text="Got a boat, RV or project car?" className="text-h-lg" highlight={[3, 4]} />
          <p className="text-slate">
            Free up garage space and keep the HOA happy. Every Greens location offers RV, car and boat parking, with covered spaces in
            Escondido and enclosed RV units with 12 and 14 ft doors in Valley Center.
          </p>
          <Button href="/storage-types/rv-boat/">
            RV &amp; boat storage <Icon name="arrow-right" size={18} />
          </Button>
        </div>
      </div>
    </section>
  )
}
