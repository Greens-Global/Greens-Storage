import { cx } from '../../lib/ui.js'
import Eyebrow from '../Eyebrow.jsx'
import Icon from '../Icon.jsx'

// Frosted-glass card, the same finish as the size details under the unit.
const CARD =
  'grid gap-3 rounded-[22px] border border-white/90 bg-white/[0.88] px-[22px] py-5 ' +
  'shadow-[0_20px_50px_rgba(46,74,14,0.08),0_2px_6px_rgba(18,20,24,0.04)]'
// Once the picker stacks into one column the card goes last, after the unit.
const LAST_WHEN_STACKED = 'max-[980px]:order-2'
// Until the script has moved it (or with scripts off) it follows the picker and
// needs a gap above it.
const GAP_AFTER_PICKER = '[.size-picker+&]:mt-5'

// Packing advice. src/scripts/size-picker.js finds this card by data-sp-tips and
// moves it under the size list, so the advice sits beside the unit while a size is
// being chosen; without scripts it shows where the page printed it.
//   tips  [{ icon, title, body }]
export default function PackingTips({ tips }) {
  return (
    <aside className={cx(CARD, LAST_WHEN_STACKED, GAP_AFTER_PICKER)} data-sp-tips="" aria-labelledby="sp-tips-title">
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
