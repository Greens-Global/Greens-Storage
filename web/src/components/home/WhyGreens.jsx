import { reveal } from '../../lib/motion.js'
import { cx, section, wrap } from '../../lib/ui.js'
import Button from '../Button.jsx'
import Eyebrow from '../Eyebrow.jsx'
import Icon from '../Icon.jsx'
import SplitHeading from '../SplitHeading.jsx'

const COLUMNS = 3
const COLUMN_STAGGER = 0.06

// Why Greens: six short reasons in a compact list, then the two ways forward. The
// questions live on the FAQ page only, so the home page ends on "why us".
//   highlights  [{ icon, title, body }]
export default function WhyGreens({ highlights }) {
  return (
    <section className={cx(section, 'bg-paper-3')}>
      <div className={wrap}>
        <div className="mb-7 grid gap-3">
          <Eyebrow>Why Greens</Eyebrow>
          <SplitHeading text="Simple, fast, and genuinely secure." className="text-h-md" highlight={[3, 4]} />
        </div>
        <ul className="grid grid-cols-3 gap-x-8 gap-y-[22px] max-[960px]:grid-cols-2 max-[600px]:grid-cols-[1fr] max-[600px]:gap-x-4 max-[600px]:gap-y-4">
          {highlights.map(({ icon, title, body }, i) => (
            // Each row of three comes in left to right.
            <li className="flex items-start gap-3.5" key={title} {...reveal(Math.round((i % COLUMNS) * COLUMN_STAGGER * 100) / 100)}>
              <span className="grid size-[42px] flex-none place-items-center rounded-xl border border-line bg-white text-lime-deep">
                <Icon name={icon} size={20} />
              </span>
              <div>
                <h3 className="mb-0.5 font-display text-[18px] font-extrabold">{title}</h3>
                <p className="text-[15px] leading-[1.45] text-slate">{body}</p>
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-[22px] flex flex-wrap justify-center gap-3" {...reveal()}>
          <Button href="/locations/" magnetic>
            Start renting <Icon name="arrow-right" size={18} />
          </Button>
          {/* The interactive size picker lives on the size guide page only; this is the way to it. */}
          <Button href="/size-guide/" variant="ghost">
            Not sure what size? Open the size guide <Icon name="arrow-right" size={18} />
          </Button>
        </div>
      </div>
    </section>
  )
}
