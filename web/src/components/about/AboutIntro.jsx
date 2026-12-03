import { cx, section, wrap } from '../../lib/ui.js'
import Eyebrow from '../Eyebrow.jsx'
import SplitHeading from '../SplitHeading.jsx'

const STACK = 'grid content-start justify-items-start gap-3'
// Position of the location count ("five") in the heading; that word is drawn in green.
const COUNT_WORD_INDEX = 6

// A headline number that counts up from 0 when it scrolls into view (data-count in
// src/scripts/app.js).
function Stat({ value, label }) {
  return (
    <div className="flex items-baseline gap-3">
      <strong className="font-display text-[clamp(32px,3.2vw,44px)] font-extrabold leading-[0.9] text-lime-deep" data-count={value}>
        0
      </strong>
      <span className="text-[15px] text-slate">{label}</span>
    </div>
  )
}

// Our story: the heading on the left, the two headline numbers and a paragraph on the right.
//   network  counts and place names worked out from the location list (src/lib/site.js)
//   years    how long the family business has been running
export default function AboutIntro({ network, years }) {
  return (
    <section className={section}>
      <div className={cx(wrap, 'grid grid-cols-2 items-center gap-[clamp(28px,4vw,56px)] max-[960px]:grid-cols-1')}>
        <div className={STACK}>
          <Eyebrow>Our story</Eyebrow>
          <SplitHeading
            text={`From one yard in Temecula to ${network.countWord} across ${network.where}.`}
            className="text-h-lg"
            highlight={[COUNT_WORD_INDEX]}
          />
        </div>
        <div className={STACK}>
          <div className="grid w-full grid-cols-2 gap-4 border-b border-line pb-3.5 max-[560px]:grid-cols-[1fr]">
            <Stat value={years} label="years as a family business" />
            <Stat value={network.count} label="storage facilities" />
          </div>
          <p className="text-slate">
            Whether you need temporary storage during a move or long-term space for your home or business, we offer unit sizes that fit, with
            extended access on many units so you can get to your things without disrupting your schedule.
          </p>
        </div>
      </div>
    </section>
  )
}
