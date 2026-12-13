import { wrap } from '../../lib/ui.js'
import Icon from '../Icon.jsx'

// What actually happens, in order. With live prices and online rental (a Cubby key) the
// middle step is done on the site; without it, the office confirms the space.
const STEPS_REQUEST = [
  { icon: 'search', title: 'Pick a facility and a size', body: 'Every facility lists its sizes and monthly rates.' },
  { icon: 'phone', title: 'Check availability or call', body: 'The office confirms what is open and the price.' },
  { icon: 'hand-truck', title: 'Get your gate code and move in', body: 'Bring a government ID. Leases are month-to-month.' },
]
const STEPS_ONLINE = [
  { icon: 'search', title: 'Find storage', body: 'Live prices, specials and availability at every facility.' },
  { icon: 'file-pen-line', title: 'Rent it online', body: 'Reserve or rent and sign your lease in a few minutes.' },
  { icon: 'hand-truck', title: 'Get your gate code and move in', body: 'Leases are month-to-month.' },
]

// The line the steps sit on: a thin rule across the row with a dot under each step's icon.
// The rule is the list's ::before; each dot is its step's ::after.
const LINE =
  "relative grid grid-cols-3 gap-x-[clamp(20px,3vw,48px)] pb-6 before:absolute before:inset-x-0 before:bottom-[9px] before:h-0.5 before:bg-line before:content-[''] " +
  'max-[860px]:grid-cols-1 max-[860px]:gap-y-4 max-[860px]:pb-0 max-[860px]:before:hidden'
const STEP =
  "relative grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3.5 after:absolute after:-bottom-6 after:left-[22px] after:size-3 after:-translate-x-1/2 after:translate-y-[-3px] after:rounded-full after:bg-lime-deep after:ring-4 after:ring-paper after:content-[''] " +
  'max-[860px]:after:hidden'

// How renting works, under the photo: a centred heading, then three steps
// in one compact row, each a small icon beside its number, title and one line, on a line
// with a dot under each. On narrow screens the steps stack and the line is left out. A
// light band of its own, so the locations below start as a new section.
//   online  true when the site rents online (a Cubby key is set)
export default function Steps({ online = false }) {
  const steps = online ? STEPS_ONLINE : STEPS_REQUEST
  return (
    <section className="border-b border-line bg-paper py-[clamp(28px,3vw,44px)]" data-steps="">
      <div className={wrap}>
        <h2 className="mb-5 text-center text-h-md">How renting works</h2>
        <ol className={LINE}>
          {steps.map(({ icon, title, body }, i) => (
            <li className={STEP} key={title}>
              <span className="grid size-11 place-items-center rounded-full border border-lime/30 bg-white text-lime-deep">
                <Icon name={icon} size={21} />
              </span>
              <div className="pt-0.5">
                <h3 className="text-[clamp(16px,1.3vw,18px)] leading-[1.25] tracking-[-0.01em]">
                  <span className="text-lime-deep">{i + 1}.</span> {title}
                </h3>
                <p className="mt-0.5 text-[14px] leading-[1.4] text-slate">{body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
