import Icon from './Icon.jsx'

// Question and answer list. Each item is a native <details>, so it opens with the
// keyboard or a tap and works with scripts off, and the answers are in the page for
// search engines. The items share one "name", which is how the browser keeps a single
// item open at a time; a browser too old for that just lets several stay open.
// The slide-open is in src/styles/motion.css (it looks for the "accordion" class); the
// group-open classes below turn the plus into a lime cross.
//   items  [{ question, answer, lead }]; lead is a first sentence about today's prices, only
//          on a facility's page ({ slug, text }, src/lib/facilityQuestions.js)
//   open   index of the item that starts open (-1 for none)
//   id     names the group and prefixes the answer ids, when a page has more than one list
//   quiet  questions in the body font and a lighter weight, for a list under its own
//          heading (the FAQ page), so the heading reads above them

// Every list sits in a card, whose edge is the line under the last question.
const ITEM = 'group border-b border-line last:border-b-0'
// "list-none" and the marker rule take away the browser's own disclosure triangle.
const QUESTION =
  'flex w-full cursor-pointer list-none items-center justify-between gap-6 py-[15px] text-left font-display ' +
  'text-[clamp(16px,1.3vw,18px)] font-bold transition-colors duration-300 hover:text-lime-deep [&::-webkit-details-marker]:hidden'
const QUIET = 'font-sans text-[16px] font-semibold'
const PLUS =
  'grid size-8 flex-none place-items-center rounded-full bg-paper-2 [transition:rotate_0.5s_var(--ease-brand),background-color_0.3s,color_0.3s] ' +
  'group-open:rotate-[135deg] group-open:bg-lime group-open:text-ink'
const ANSWER = 'pb-[18px] pr-14 text-[15.5px] text-slate'

export default function Accordion({ items, open = 0, id = 'faq', quiet = false }) {
  return (
    <div className="accordion border-t border-line">
      {items.map(({ question, answer, lead }, i) => {
        const answerId = `${id}-${i + 1}`
        return (
          <details className={ITEM} name={id} open={i === open} key={answerId}>
            <summary className={quiet ? `${QUESTION} ${QUIET}` : QUESTION}>
              <span>{question}</span>
              <span className={PLUS}>
                <Icon name="plus" size={20} />
              </span>
            </summary>
            <p className={ANSWER} id={answerId}>
              {lead && (
                <>
                  <span className="live-slot" data-live-cost={lead.slug}>
                    {lead.text}
                  </span>{' '}
                </>
              )}
              {answer}
            </p>
          </details>
        )
      })}
    </div>
  )
}
