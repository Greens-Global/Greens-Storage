import { cx, section, wrap } from '../../lib/ui.js'
import Icon from '../Icon.jsx'

const SUBHEAD = 'pb-2 text-[13px] font-bold text-slate'
const GROUPS = [
  ['access', 'Getting in'],
  ['security', 'Security'],
  ['vehicles', 'For vehicles'],
  ['services', 'Also here'],
]

// Hours on the left, what the facility has on the right. Office hours and gate hours are
// kept apart, because they are different things: the office is when someone is there to
// help, the gate is when your code works.
//   payUrl  the online bill-pay site
export default function HoursSection({ location: l, payUrl }) {
  const groups = GROUPS.map(([key, label]) => ({ key, label, items: l.amenities[key] })).filter((g) => g.items.length > 0)
  return (
    <section className={cx(section, 'scroll-mt-[var(--spacing-header)] bg-white')} id="hours">
      <div className={cx(wrap, 'grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-x-[clamp(28px,5vw,80px)] gap-y-9 max-[900px]:grid-cols-1')}>
        <div className="grid content-start gap-5">
          <h2 className="text-h-md">Hours</h2>
          <div>
            <h3 className={SUBHEAD}>Gate, with your own code</h3>
            <p className="font-display text-[20px] font-extrabold tracking-[-0.02em]">{l.access}</p>
            <p className="text-[15px] text-slate">Every day of the year.{l.accessExtra ? ` ${l.accessExtra}` : ''}</p>
          </div>
          <div>
            <h3 className={SUBHEAD}>Office</h3>
            <dl className="grid max-w-[340px] gap-1.5 text-[15.5px]">
              {l.office.map(([days, hours]) => (
                <div className="flex justify-between gap-6 border-b border-line pb-1.5" key={days}>
                  <dt className="whitespace-nowrap text-slate">{days}</dt>
                  <dd className="whitespace-nowrap font-semibold">{hours}</dd>
                </div>
              ))}
            </dl>
          </div>
          <a href={payUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 justify-self-start font-bold text-lime-deep underline-offset-4 hover:underline">
            Pay your bill online <Icon name="arrow-up-right" size={16} />
          </a>
        </div>
        <div className="grid content-start gap-5">
          <h2 className="text-h-md">At this facility</h2>
          {groups.length > 0 ? (
            <div className="grid grid-cols-2 gap-x-8 gap-y-6 max-[520px]:grid-cols-1">
              {groups.map((g) => (
                <div key={g.key}>
                  <h3 className={SUBHEAD}>{g.label}</h3>
                  <ul className="grid gap-1.5 text-[15.5px]">
                    {g.items.map((item) => (
                      <li className="flex items-start gap-2.5" key={item}>
                        <Icon name="check" size={16} className="mt-1 flex-none text-lime-deep" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ) : (
            // A new facility with only the basics: point people to the office instead of an empty list.
            <p className="text-slate">Call the office at {l.phone} for what is on site at this facility.</p>
          )}
        </div>
      </div>
    </section>
  )
}
