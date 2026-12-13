import { cx, section, wrap } from '../../lib/ui.js'
import Button from '../Button.jsx'
import Icon from '../Icon.jsx'

// What every facility gives you: six short facts as a plain list, then the two ways
// forward. The questions live on the FAQ page only, so the home page ends here.
//   highlights  [{ title, body }]
export default function WhyGreens({ highlights }) {
  return (
    <section className={cx(section, 'bg-paper-3')}>
      <div className={wrap}>
        <h2 className="mb-4 text-h-md">At every facility</h2>
        <dl className="grid grid-cols-3 gap-x-[clamp(20px,3vw,48px)] border-t border-ink/15 max-[960px]:grid-cols-2 max-[600px]:grid-cols-1">
          {highlights.map(({ title, body }) => (
            <div className="border-b border-ink/15 py-3.5" key={title}>
              <dt className="font-display text-[17px] font-bold tracking-[-0.01em]">{title}</dt>
              <dd className="mt-0.5 text-[15px] leading-[1.45] text-slate">{body}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-6 flex flex-wrap gap-3">
          <Button href="/locations/">
            Find storage <Icon name="arrow-right" size={18} />
          </Button>
          {/* The interactive size picker lives on the size guide page only; this is the way to it. */}
          <Button href="/size-guide/" variant="ghost">
            Open the size guide <Icon name="arrow-right" size={18} />
          </Button>
        </div>
      </div>
    </section>
  )
}
