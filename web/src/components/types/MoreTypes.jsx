import { cx, section, wrap } from '../../lib/ui.js'

// The name, then the one-line description under it.
const CARD = 'grid gap-0.5 border-t border-line py-3 pr-4 hover:[&_strong]:text-lime-deep'

// The other storage types as a row of plain links, at the foot of a type page.
export default function MoreTypes({ types }) {
  return (
    <section className={cx(section, 'bg-white')}>
      <div className={wrap}>
        <h2 className="text-h-sm">Other kinds of storage</h2>
        <div className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-x-6">
          {types.map((type) => (
            <a href={type.url} className={CARD} key={type.slug}>
              <strong className="text-[16px] underline decoration-line underline-offset-4">{type.name}</strong>
              <span className="text-[14px] leading-[1.4] text-slate">{type.short}</span>
            </a>
          ))}
        </div>
      </div>
    </section>
  )
}
