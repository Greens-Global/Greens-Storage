import Icon from './Icon.jsx'

// Question and answer list with one item open at a time. src/scripts/app.js toggles
// the "on" class on an item; the group-[.on] classes below style the open state.
//   items  [{ question, answer }]
//   open   index of the item that starts open (-1 for none)
//   id     prefix for the answer ids, when a page has more than one list
export default function Accordion({ items, open = 0, id = 'faq' }) {
  return (
    <div className="accordion border-t border-line" data-accordion="">
      {items.map(({ question, answer }, i) => {
        const on = i === open
        const answerId = `${id}-${i + 1}`
        return (
          <div className={`acc-item group border-b border-line${on ? ' on' : ''}`} key={answerId}>
            <button
              type="button"
              className="acc-q flex w-full items-center justify-between gap-6 py-[15px] text-left font-display text-[clamp(16px,1.3vw,18px)] font-bold transition-colors duration-300 hover:text-lime-deep"
              aria-expanded={on ? 'true' : 'false'}
              aria-controls={answerId}
            >
              <span>{question}</span>
              <span className="grid size-8 flex-none place-items-center rounded-full bg-paper-2 [transition:rotate_0.5s_var(--ease-brand),background-color_0.3s,color_0.3s] group-[.on]:rotate-[135deg] group-[.on]:bg-lime group-[.on]:text-ink">
                <Icon name="plus" size={20} />
              </span>
            </button>
            <div
              className="grid grid-rows-[0fr] overflow-hidden opacity-0 [transition:grid-template-rows_0.5s_var(--ease-brand),opacity_0.5s_var(--ease-brand)] group-[.on]:grid-rows-[1fr] group-[.on]:opacity-100"
              id={answerId}
              inert={!on}
            >
              <div className="min-h-0 overflow-hidden">
                <p className="max-w-[70ch] pb-[18px] pr-14 text-[15.5px] text-slate">{answer}</p>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
