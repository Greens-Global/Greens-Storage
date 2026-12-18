import { cx, section, wrap } from '../../lib/ui.js'
import Icon from '../Icon.jsx'

const CARD = 'grid content-start gap-4 rounded-card border border-line bg-paper p-[clamp(20px,2.2vw,30px)]'
const SUBHEAD = 'text-[12.5px] font-bold uppercase tracking-[0.05em] text-slate'
const ROW = 'grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-4 border-b border-line py-2 last:border-b-0'
const CHIP = 'inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1 text-[14px] leading-[1.35]'
const GROUPS = [
  ['access', 'Getting in'],
  ['security', 'Security'],
  ['vehicles', 'For vehicles'],
  ['services', 'Also here'],
]

// Hours and what the facility has, as two cards side by side. Office hours and gate hours
// are kept apart, because they are different things: the office is when someone is there
// to help, the gate is when your code works. What the facility has is a few small groups,
// each a row of pills, so a long list does not run down the page.
//   payPath  the site's own bill-pay page
export default function HoursSection({ location: l, payPath }) {
  const groups = GROUPS.map(([key, label]) => ({ key, label, items: l.amenities[key] })).filter((g) => g.items.length > 0)
  return (
    <section className={cx(section, 'scroll-mt-[var(--spacing-header)] bg-white')} id="hours">
      <div className={cx(wrap, 'grid grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)] items-stretch gap-[clamp(16px,2vw,28px)] max-[900px]:grid-cols-1')}>
        <div className={CARD}>
          <h2 className="text-h-sm">Hours</h2>
          <dl className="text-[15.5px]">
            <div className={ROW}>
              <dt className="text-slate">Gate</dt>
              <dd>
                <strong className="font-semibold">{l.access}</strong>
                <span className="block text-[14px] text-slate">Your own code, every day of the year.{l.accessExtra ? ` ${l.accessExtra}` : ''}</span>
              </dd>
            </div>
            <div className={ROW}>
              <dt className="text-slate">{l.desk.hours}</dt>
              <dd className="grid gap-0.5">
                {l.office.map(([days, hours]) => (
                  // Days and hours on one line when they fit; on a small phone the hours drop
                  // under the days instead of pushing the page wider than the screen.
                  <span className="flex flex-wrap justify-between gap-x-4" key={days}>
                    <span className="whitespace-nowrap">{days}</span>
                    <span className="whitespace-nowrap font-semibold">{hours}</span>
                  </span>
                ))}
              </dd>
            </div>
          </dl>
          <a href={payPath} className="inline-flex min-h-11 items-center gap-1.5 justify-self-start font-bold text-lime-deep underline-offset-4 hover:underline">
            Pay your bill online <Icon name="arrow-right" size={16} />
          </a>
        </div>
        <div className={CARD}>
          <h2 className="text-h-sm">At this facility</h2>
          {groups.length > 0 ? (
            <div className="grid gap-3.5">
              {groups.map((g) => (
                <div className="grid gap-1.5" key={g.key}>
                  <h3 className={SUBHEAD}>{g.label}</h3>
                  <ul className="flex flex-wrap gap-1.5">
                    {g.items.map((item) => (
                      <li className={CHIP} key={item}>
                        <Icon name="check" size={14} className="flex-none text-lime-deep" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ) : (
            // A new facility with only the basics: point people to the office instead of an empty list.
            <p className="text-slate">{l.desk.callShort} {l.phone} for what is on site at this facility.</p>
          )}
        </div>
      </div>
    </section>
  )
}
