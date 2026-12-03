import Eyebrow from '../Eyebrow.jsx'
import SplitHeading from '../SplitHeading.jsx'

// Label and heading above a full-width row of cards.
//   highlight  indexes of the heading words drawn in green
export default function SectionHeading({ eyebrow, title, highlight }) {
  return (
    <div className="mb-[clamp(14px,1.6vw,20px)] grid content-start justify-items-start gap-3">
      <Eyebrow>{eyebrow}</Eyebrow>
      <SplitHeading text={title} className="text-h-lg" highlight={highlight} />
    </div>
  )
}
