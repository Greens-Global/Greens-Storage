import { cx, section, wrap } from '../../lib/ui.js'
import Accordion from '../Accordion.jsx'
import Button from '../Button.jsx'
import Icon from '../Icon.jsx'

// The phone and email for anyone whose question is not in the list.
function FaqHelp({ brand }) {
  return (
    <div className="grid justify-items-start gap-3">
      <h2 className="text-h-sm">Question not here?</h2>
      <p className="text-slate">Call us and we will help you pick a size and a facility.</p>
      <Button href={brand.phoneHref}>
        <Icon name="phone" size={18} /> {brand.phone}
      </Button>
      <a href={`mailto:${brand.email}`} className="inline-flex items-center gap-2 text-[15px] font-semibold">
        <Icon name="mail" size={16} className="text-lime-deep" /> {brand.email}
      </a>
    </div>
  )
}

// The fees and rules every renter should know, and the way to the size guide.
function FaqFees({ fees }) {
  return (
    <div className="grid gap-3.5 border-t border-line pt-6">
      <h2 className="text-h-sm">Fees and rules</h2>
      <ul className="grid gap-3">
        {fees.map((fee) => (
          <li className="text-[15px] text-slate" key={fee}>
            {fee}
          </li>
        ))}
      </ul>
      <a href="/size-guide/" className="inline-flex min-h-11 items-center gap-1.5 font-bold text-lime-deep">
        Open the size guide <Icon name="arrow-right" size={16} />
      </a>
    </div>
  )
}

// A group's place on the page, from its title: "Costs" is #costs. The fee notice at the
// top of every page links to that one (src/layouts/Base.astro).
const anchor = (title) => title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

// Each group's icon, by its title; a new group gets the checklist.
const GROUP_ICONS = { Renting: 'key-round', 'Access and hours': 'clock', Costs: 'credit-card', 'What you can store': 'box' }
const GROUP_CARD = 'scroll-mt-[calc(var(--spacing-header)_+_24px)] rounded-card border border-line bg-white px-[clamp(18px,2.4vw,32px)] pb-2 pt-[clamp(18px,2.2vw,28px)]'
const JUMP = 'inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-1.5 text-[14px] font-semibold hover:border-lime-deep hover:text-lime-deep max-[760px]:min-h-11'

// A group: a card with its icon, title and how many questions, then its questions.
function FaqGroup({ group, index }) {
  const icon = GROUP_ICONS[group.title] ?? 'list-checks'
  const count = group.items.length
  return (
    <div id={anchor(group.title)} className={GROUP_CARD}>
      <div className="flex items-center gap-3 pb-4">
        <span className="grid size-11 flex-none place-items-center rounded-full bg-lime-wash text-lime-deep">
          <Icon name={icon} size={21} />
        </span>
        <div>
          <h2 className="text-h-sm">{group.title}</h2>
          <p className="text-[13.5px] text-slate">
            {count} {count === 1 ? 'question' : 'questions'}
          </p>
        </div>
      </div>
      {/* Only the first answer of the page starts open. */}
      <Accordion items={group.items} open={index === 0 ? 0 : -1} id={`faq-${index + 1}`} quiet />
    </div>
  )
}

// The questions on the left; on the right a column that stays in view while they scroll.
//   groups [{ title, items: [{ question, answer }] }]
//   fees   the short list of fees and rules (src/data/brand.js)
//   brand  company phone and email
export default function FaqSection({ groups, fees, brand }) {
  return (
    <section className={section}>
      <div className={cx(wrap, 'grid grid-cols-[minmax(0,1.4fr)_minmax(0,0.6fr)] items-start gap-[clamp(28px,4vw,56px)] max-[960px]:grid-cols-[1fr]')}>
        <div className="grid gap-5">
          {/* Straight to a group. */}
          <nav aria-label="Question groups" className="flex flex-wrap gap-2">
            {groups.map((group) => (
              <a href={`#${anchor(group.title)}`} className={JUMP} key={group.title}>
                <Icon name={GROUP_ICONS[group.title] ?? 'list-checks'} size={15} className="text-lime-deep" /> {group.title}
              </a>
            ))}
          </nav>
          {groups.map((group, i) => (
            <FaqGroup group={group} index={i} key={group.title} />
          ))}
        </div>
        <aside className="sticky top-[100px] grid gap-6 max-[960px]:static">
          <FaqHelp brand={brand} />
          <FaqFees fees={fees} />
        </aside>
      </div>
    </section>
  )
}
