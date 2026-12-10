import { cx } from '../../lib/ui.js'
import Eyebrow from '../Eyebrow.jsx'
import Icon from '../Icon.jsx'

// Frosted-glass card, the same finish as the size details under the unit.
const CARD =
  'grid gap-3 rounded-[22px] border border-white/90 bg-white/[0.88] px-[22px] py-5 ' +
  'shadow-[0_20px_50px_rgba(46,74,14,0.08),0_2px_6px_rgba(18,20,24,0.04)]'
// Once the picker stacks into one column the card goes last, after the unit and its
// details (src/styles/size-picker.css numbers the parts before it 1 to 4).
const LAST_WHEN_STACKED = 'max-[980px]:order-5'

// Packing advice. It is printed inside the size picker (SizePickerMount.jsx), under the
// size list, so the advice sits beside the unit while a size is being chosen.
//   tips  [{ icon, title, body }]
export default function PackingTips({ tips }) {
  return (
    <aside className={cx(CARD, LAST_WHEN_STACKED)} aria-labelledby="sp-tips-title">
      <Eyebrow>Packing smart</Eyebrow>
      <h2 className="text-[20px]" id="sp-tips-title">
        Four ways to size it right.
      </h2>
      <ol className="grid gap-3">
        {tips.map((tip) => (
          <li className="grid grid-cols-[36px_minmax(0,1fr)] items-start gap-3" key={tip.title}>
            <span className="grid size-9 place-items-center rounded-[10px] bg-lime-wash text-lime-deep">
              <Icon name={tip.icon} size={18} />
            </span>
            <div>
              <h3 className="mb-0.5 text-[15px]">{tip.title}</h3>
              <p className="text-[13.5px] leading-[1.45] text-slate">{tip.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </aside>
  )
}
