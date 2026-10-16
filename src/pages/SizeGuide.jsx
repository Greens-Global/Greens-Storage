import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, Box, Footprints, ListChecks, Sofa } from 'lucide-react'
import { Page, Reveal, SplitHeading } from '../components/Motion.jsx'
import PageHero from '../components/PageHero.jsx'
import SizePicker from '../components/SizePicker.jsx'
import { sizes } from '../data/site.js'
import { parseSize } from '../lib/units.js'
import './pages.css'
import './size-guide.css'

const tips = [
  { icon: Sofa, title: 'List the big pieces', body: 'Beds, sofas, dressers and appliances set the footprint. Everything else fits around them.' },
  { icon: Box, title: 'Count your boxes', body: 'A standard medium moving box is about 1.5 ft on a side. Stack heavy ones low.' },
  { icon: Footprints, title: 'Leave a walkway', body: 'Plan a path down the middle so you can reach things at the back without unpacking.' },
  { icon: ListChecks, title: 'When in doubt, call', body: 'Our managers size units every day. A two-minute call saves a second trip.' },
]

export default function SizeGuide() {
  const [params] = useSearchParams()
  const param = params.get('size')
  // Any size works here, e.g. /size-guide?size=10x40 or ?size=12x40-parking
  const initial = sizes.some((s) => s.id === param) || parseSize(param) ? param : null

  return (
    <Page>
      <PageHero
        eyebrow="Size guide"
        title="See it before you store it."
        highlight={[3, 4]}
        lede="Our units range from a 25 sq ft closet to a 300+ sq ft garage. Open the container below, pick a size, and watch it load up at true proportions."
      />

      <section className="section dark sg-picker">
        <div className="wrap">
          <SizePicker initial={initial} />
        </div>
      </section>

      <section className="section sg-table-sec">
        <div className="wrap">
          <div className="sg-head">
            <span className="eyebrow">Side by side</span>
            <SplitHeading className="h-lg" text="Every size at a glance." highlight={[3]} />
          </div>
          <div className="sg-table" role="table" aria-label="Unit size comparison">
            <div className="sg-row sg-th" role="row">
              <span role="columnheader">Unit</span>
              <span role="columnheader">Size</span>
              <span role="columnheader">Feels like</span>
              <span role="columnheader">Holds</span>
              <span role="columnheader">Move with</span>
            </div>
            {sizes.filter((s) => s.kind === 'storage').map((s, i) => (
              <Reveal key={s.id} delay={i * 0.05} className="sg-row" role="row">
                <span role="cell" className="sg-img">
                  <img src={s.img} alt={`${s.id} unit illustration`} loading="lazy" />
                </span>
                <span role="cell" className="sg-size">
                  <strong>{s.label}</strong>
                  <small>
                    {s.sqft} sq ft · ~{s.cuft.toLocaleString()} cu ft
                  </small>
                </span>
                <span role="cell">{s.compare}</span>
                <span role="cell">{s.holds}</span>
                <span role="cell">{s.truck}</span>
              </Reveal>
            ))}
          </div>
          <p className="fine sg-disclaimer">
            Unit sizes are approximate and vary slightly by facility. Please inspect your unit before renting.
          </p>
        </div>
      </section>

      <section className="section sg-vehicle dark">
        <div className="wrap two-col">
          <Reveal className="sg-vehicle-img">
            <img src="/img/units/vehicle.png" alt="Vehicle parking illustration" loading="lazy" />
          </Reveal>
          <div className="stack">
            <span className="eyebrow">Vehicle parking</span>
            <SplitHeading className="h-lg" text="Got a boat, RV or project car?" highlight={[3, 4]} />
            <p className="muted">
              Free up garage space and keep the HOA happy. Every Greens location offers RV, car and boat parking, with
              covered spaces in Escondido and enclosed RV units with 12 and 14 ft doors in Valley Center.
            </p>
            <Link to="/storage-types/rv-boat" className="btn">
              RV & boat storage <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="sg-head">
            <span className="eyebrow">Packing smart</span>
            <SplitHeading className="h-lg" text="Four ways to size it right." highlight={[4]} />
          </div>
          <div className="tip-grid">
            {tips.map((t, i) => (
              <Reveal key={t.title} delay={i * 0.08} className="tip-card">
                <span className="tip-num">0{i + 1}</span>
                <t.icon size={26} />
                <h3>{t.title}</h3>
                <p className="muted">{t.body}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </Page>
  )
}
