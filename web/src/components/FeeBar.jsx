import { cx, wrap } from '../lib/ui.js'

// The fee notice across the top of every page: one short line of small type on a
// near-black strip, above the header. It is part of the page, so it scrolls away and
// the header stays (src/scripts/header.js keeps the header under whatever is left of
// it). It is a disclosure, not a banner: it has no close button.
//   notice  the sentence (brand.js feeNotice)
//   href    where "Details" leads: the Costs questions on the FAQ page
//
// "fee-bar" is the name header.js and the layout's first-paint script look for.
const BAR = 'fee-bar relative bg-ink text-white/90'
const TEXT = 'py-[7px] text-center text-[12.5px] leading-[1.45] tracking-[0.005em]'
const LINK = 'whitespace-nowrap font-semibold text-white underline decoration-lime decoration-1 underline-offset-[3px] hover:decoration-2'

export default function FeeBar({ notice, href }) {
  return (
    <aside aria-label="Fees" className={BAR}>
      <p className={cx(wrap, TEXT)}>
        {notice}{' '}
        <a href={href} className={LINK}>
          Details
        </a>
      </p>
    </aside>
  )
}
