import { reveal } from '../../lib/motion.js'
import { cx } from '../../lib/ui.js'

// Only the row gap is set here: the hours card adds its own, wider column gap.
const CARD = 'grid content-start gap-y-3.5 rounded-3xl px-[26px] py-[22px] max-[600px]:px-[22px]'

// Rounded card at the top of a location page ("At this facility" and "Hours").
//   className  the card's colours, and its place in the single-column phone layout
//   delay      seconds before it fades in
export default function FacilityCard({ className, delay = 0, children }) {
  return (
    <div className={cx(CARD, className)} {...reveal(delay)}>
      {children}
    </div>
  )
}
