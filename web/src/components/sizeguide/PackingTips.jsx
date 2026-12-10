import { cx } from '../../lib/ui.js'

const CARD = 'grid gap-3 rounded-card border border-line bg-white px-[22px] py-5'
// Once the picker stacks into one column the card goes last, after the unit and its
// details (src/styles/size-picker.css numbers the parts before it 1 to 4).
const LAST_WHEN_STACKED = 'max-[980px]:order-5'

// Packing advice. It is printed inside the size picker (SizePickerMount.jsx), under the
// size list, so the advice sits beside the unit while a size is being chosen.
//   tips  [{ title, body }]
export default function PackingTips({ tips }) {
  return (
    <aside className={cx(CARD, LAST_WHEN_STACKED)} aria-labelledby="sp-tips-title">
      <h2 className="text-[20px]" id="sp-tips-title">
        Before you pick a size
      </h2>
      <ol className="grid gap-3">
        {tips.map((tip) => (
          <li className="border-t border-line pt-3" key={tip.title}>
            <h3 className="mb-0.5 text-[15.5px]">{tip.title}</h3>
            <p className="text-[14.5px] leading-[1.45] text-slate">{tip.body}</p>
          </li>
        ))}
      </ol>
    </aside>
  )
}
