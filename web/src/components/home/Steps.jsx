import { reveal } from '../../lib/motion.js'
import { wrap } from '../../lib/ui.js'
import Icon from '../Icon.jsx'

const STEPS = [
  { icon: 'search', title: 'Find your unit' },
  { icon: 'mouse-pointer-click', title: 'Rent in minutes' },
  { icon: 'key-round', title: 'Get your code. Move in.' },
]
const STEP_STAGGER = 0.1

// The rail the three dots sit on. It fades out at both ends and doubles as the divider
// between this section and the locations below. The padding under the row is the room
// for the rail and for the dot each step drops onto it.
const ROW =
  'relative grid grid-cols-3 gap-4 pb-[30px] max-[600px]:gap-1.5 ' +
  "before:absolute before:inset-x-0 before:bottom-[5px] before:h-0.5 before:rounded-[2px] before:content-[''] " +
  'before:bg-[linear-gradient(90deg,rgba(141,198,63,0),var(--color-lime)_14%,var(--color-lime)_86%,rgba(141,198,63,0))]'
// The dot has a white ring in the section's own colour, so the rail stops short of it.
const STEP =
  'relative grid content-start justify-items-center gap-2.5 px-2 text-center max-[600px]:gap-2 max-[600px]:px-0.5 ' +
  "after:absolute after:bottom-[-30px] after:left-1/2 after:-ml-1.5 after:size-3 after:rounded-full after:bg-lime-deep after:shadow-[0_0_0_4px_#fff] after:content-['']"

// How renting works, as the opening of the locations section: a centred heading and
// three numbered steps on a rail. Same white background as the locations right below
// it, so the two read as one section. They stay side by side on a phone, just smaller.
export default function Steps() {
  return (
    <section className="bg-white pt-[clamp(32px,3.6vw,52px)]" data-steps="">
      <div className={wrap}>
        <h2 className="mb-[clamp(18px,2vw,26px)] text-center text-[clamp(22px,2.2vw,30px)]">
          Three steps to <span className="text-lime-deep">more space.</span>
        </h2>
        <ol className={ROW}>
          {STEPS.map(({ icon, title }, i) => (
            <li className={STEP} key={title} {...reveal(Math.round(i * STEP_STAGGER * 10) / 10, { y: 10 })}>
              <span className="grid size-[50px] place-items-center rounded-full border-[1.5px] border-lime bg-lime-wash text-lime-deep max-[600px]:size-[42px]">
                <Icon name={icon} size={22} />
              </span>
              <h3 className="text-[clamp(15px,1.3vw,18px)] leading-[1.25] max-[600px]:text-[13px]">
                <span className="text-lime-deep">{i + 1}.</span> {title}
              </h3>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
