import { reveal } from '../../lib/motion.js'
import { wrap } from '../../lib/ui.js'
import Icon from '../Icon.jsx'

// What actually happens, in order. With live prices and online rental (a Cubby key) the
// middle step is done on the site; without it, the office confirms the space.
const STEPS_REQUEST = [
  { icon: 'search', title: 'Pick a yard and a size', body: 'Every yard lists its sizes and monthly rates.' },
  { icon: 'phone', title: 'Request it or call', body: 'The office confirms what is open and the price.' },
  { icon: 'key-round', title: 'Get your code. Move in.', body: 'Bring a government ID. Leases are month to month.' },
]
const STEPS_ONLINE = [
  { icon: 'search', title: 'Find your unit', body: 'Live prices and availability at every yard.' },
  { icon: 'mouse-pointer-click', title: 'Rent it online', body: 'Reserve or rent in a few minutes.' },
  { icon: 'key-round', title: 'Get your code. Move in.', body: 'Leases are month to month.' },
]
const STEP_STAGGER = 0.1

// The rail the three dots sit on. It fades out at both ends and doubles as the divider
// between this section and the locations below. The padding under the row is the room
// for the rail and for the dot each step drops onto it. On a phone the steps stack as
// rows, each with its line of explanation, and the rail and dots go.
const ROW =
  'relative grid grid-cols-3 gap-4 pb-[30px] max-[700px]:grid-cols-1 max-[700px]:gap-3.5 max-[700px]:pb-1 ' +
  "before:absolute before:inset-x-0 before:bottom-[5px] before:h-0.5 before:rounded-[2px] before:content-[''] max-[700px]:before:hidden " +
  'before:bg-[linear-gradient(90deg,rgba(141,198,63,0),var(--color-lime)_14%,var(--color-lime)_86%,rgba(141,198,63,0))]'
// The dot has a white ring in the section's own colour, so the rail stops short of it.
const STEP =
  'relative grid content-start justify-items-center gap-2 px-2 text-center ' +
  'max-[700px]:grid-cols-[auto_minmax(0,1fr)] max-[700px]:items-center max-[700px]:justify-items-start max-[700px]:gap-x-3.5 max-[700px]:gap-y-0 max-[700px]:px-0 max-[700px]:text-left ' +
  "after:absolute after:bottom-[-30px] after:left-1/2 after:-ml-1.5 after:size-3 after:rounded-full after:bg-lime-deep after:shadow-[0_0_0_4px_#fff] after:content-[''] max-[700px]:after:hidden"

// How renting works, as the opening of the locations section: a centred heading and
// three numbered steps on a rail. Same white background as the locations right below
// it, so the two read as one section.
//   online  true when the site rents online (a Cubby key is set)
export default function Steps({ online = false }) {
  const steps = online ? STEPS_ONLINE : STEPS_REQUEST
  return (
    <section className="bg-white pt-[clamp(32px,3.6vw,52px)]" data-steps="">
      <div className={wrap}>
        <h2 className="mb-[clamp(18px,2vw,26px)] text-center text-[clamp(22px,2.2vw,30px)] max-[700px]:text-left">
          Three steps to <span className="text-lime-deep">more space.</span>
        </h2>
        <ol className={ROW}>
          {steps.map(({ icon, title, body }, i) => (
            <li className={STEP} key={title} {...reveal(Math.round(i * STEP_STAGGER * 10) / 10, { y: 10 })}>
              <span className="grid size-[50px] place-items-center rounded-full border-[1.5px] border-lime bg-lime-wash text-lime-deep max-[700px]:row-span-2 max-[700px]:size-11">
                <Icon name={icon} size={22} />
              </span>
              <h3 className="text-[clamp(16px,1.3vw,18px)] leading-[1.25]">
                <span className="text-lime-deep">{i + 1}.</span> {title}
              </h3>
              <p className="max-w-[30ch] text-[14.5px] leading-[1.4] text-slate">{body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
