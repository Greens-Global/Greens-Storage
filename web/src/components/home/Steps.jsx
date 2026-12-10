import { wrap } from '../../lib/ui.js'

// What actually happens, in order. With live prices and online rental (a Cubby key) the
// middle step is done on the site; without it, the office confirms the space.
const STEPS_REQUEST = [
  { title: 'Pick a facility and a size', body: 'Every facility lists its sizes and monthly rates.' },
  { title: 'Check availability or call', body: 'The office confirms what is open and the price.' },
  { title: 'Get your gate code and move in', body: 'Bring a government ID. Leases are month-to-month.' },
]
const STEPS_ONLINE = [
  { title: 'Find your unit', body: 'Live prices and availability at every facility.' },
  { title: 'Rent it online', body: 'Reserve or rent in a few minutes.' },
  { title: 'Get your gate code and move in', body: 'Leases are month-to-month.' },
]

// How renting works, as the opening of the locations section: a heading and a numbered
// list of three. Same white background as the locations right below it, so the two read
// as one section.
//   online  true when the site rents online (a Cubby key is set)
export default function Steps({ online = false }) {
  const steps = online ? STEPS_ONLINE : STEPS_REQUEST
  return (
    <section className="bg-white pt-[clamp(32px,3.6vw,52px)]" data-steps="">
      <div className={wrap}>
        <h2 className="mb-4 text-h-md">How renting works</h2>
        <ol className="grid grid-cols-3 gap-x-[clamp(20px,3vw,48px)] gap-y-4 border-t border-line pt-4 max-[700px]:grid-cols-1">
          {steps.map(({ title, body }, i) => (
            <li className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3" key={title}>
              <span className="font-display text-[clamp(16px,1.3vw,18px)] font-bold leading-[1.25] text-lime-deep">{i + 1}.</span>
              <div>
                <h3 className="text-[clamp(16px,1.3vw,18px)] leading-[1.25] tracking-[-0.01em]">{title}</h3>
                <p className="mt-1 text-[14.5px] leading-[1.4] text-slate">{body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
