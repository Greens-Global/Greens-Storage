import { adminFeeLine } from '../data/brand.js'
import { cx } from '../lib/ui.js'

// "Plus a One-Time $25.00 Administrative Fee at move-in.": one quiet line under a price,
// or under a list of prices, so the fee is never met for the first time at the office.
// Every price on the site has one near it (tests/pages.test.mjs checks).
export default function FeeNote({ id, className }) {
  return (
    <p id={id} className={cx('fee-note text-[13px] leading-[1.45] text-slate', className)}>
      {adminFeeLine}
    </p>
  )
}
