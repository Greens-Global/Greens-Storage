import { tel } from '../../lib/site.js'
import { cx, section, wrap } from '../../lib/ui.js'
import Accordion from '../Accordion.jsx'
import Button from '../Button.jsx'
import Icon from '../Icon.jsx'

// The questions people ask about one facility, answered from that facility's own data
// (src/lib/facilityQuestions.js), in the same look as the FAQ page: a small panel with the
// heading and where to go next, and the questions in a card beside it. All closed to begin
// with: it is a place to look something up, not something to read top to bottom.
//   items  [{ question, answer }]
//   phone  the facility's number
//   desk   how this facility names who answers it (deskWords in src/lib/site.js)
export default function FacilityQuestions({ city, items, phone, desk }) {
  if (items.length === 0) return null
  return (
    <section className={section} id="questions">
      <div className={cx(wrap, 'grid grid-cols-[minmax(0,0.6fr)_minmax(0,1.4fr)] items-start gap-[clamp(20px,3vw,40px)] max-[900px]:grid-cols-1')}>
        <div className="grid content-start justify-items-start gap-3 rounded-card bg-lime-wash p-[clamp(20px,2.4vw,32px)] min-[901px]:sticky min-[901px]:top-[calc(var(--spacing-header)_+_24px)]">
          <span className="grid size-11 place-items-center rounded-full bg-white text-lime-deep">
            <Icon name="list-checks" size={21} />
          </span>
          <h2 className="text-h-sm">Questions about {city}</h2>
          <p className="text-[15px] text-slate">Quick answers about this facility. More questions are answered in the full FAQ.</p>
          <Button href="/faq/" variant="ghost" size="sm" className="mt-1 bg-white">
            Read the full FAQ <Icon name="arrow-right" size={16} />
          </Button>
          {phone && (
            <a href={tel(phone)} className="inline-flex items-center gap-2 text-[14.5px] font-semibold text-lime-deep underline-offset-4 hover:underline">
              <Icon name="phone" size={15} /> {desk.callShort} {phone}
            </a>
          )}
        </div>
        {/* The card edge is the top and bottom line, so the list drops its own outer two. */}
        <div className="rounded-card border border-line bg-white px-[clamp(18px,2.4vw,32px)] py-2 [&_.accordion]:border-t-0 [&_details:last-child]:border-b-0">
          <Accordion items={items} open={-1} id="facility-faq" quiet />
        </div>
      </div>
    </section>
  )
}
