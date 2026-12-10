import { cx, section, wrap } from '../../lib/ui.js'
import Accordion from '../Accordion.jsx'

// The questions people ask about one facility, answered from that facility's own data
// (src/lib/facilityQuestions.js). All closed to begin with: it is a place to look
// something up, not something to read top to bottom.
//   items  [{ question, answer }]
export default function FacilityQuestions({ city, items }) {
  if (items.length === 0) return null
  return (
    <section className={section} id="questions">
      <div className={cx(wrap, 'grid grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)] gap-x-[clamp(28px,5vw,80px)] gap-y-5 max-[900px]:grid-cols-1')}>
        <div className="grid content-start gap-3">
          <h2 className="text-h-md">Questions about {city}</h2>
          <p className="text-slate">
            More in the{' '}
            <a href="/faq/" className="font-semibold text-lime-deep underline-offset-4 hover:underline">
              full FAQ
            </a>
            .
          </p>
        </div>
        <Accordion items={items} open={-1} id="facility-faq" />
      </div>
    </section>
  )
}
