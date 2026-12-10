import { cx, panelLime } from '../../lib/ui.js'
import Icon from '../Icon.jsx'
import FacilityCard from './FacilityCard.jsx'
import LabelledBlock from './LabelledBlock.jsx'

// The same green as the card's border.
const RULE = 'border-lime-deep/[0.18]'

// Pale green card under the photos: office hours and gate access side by side.
//   office  [[days, hours]]
//   access       gate hours, one line
//   accessExtra  an optional line under them (a paid add-on for longer access)
//   payUrl       the online bill-pay site
export default function HoursCard({ office, access, accessExtra, payUrl }) {
  return (
    <FacilityCard delay={0.3} className={cx(panelLime, 'grid-cols-2 gap-x-7 max-[1000px]:order-2 max-[600px]:grid-cols-1')}>
      <div className="col-span-full flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <h2 className="text-h-sm">Hours</h2>
        <a href={payUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 font-bold text-lime-deep">
          Pay your bill online <Icon name="arrow-up-right" size={16} />
        </a>
      </div>
      <LabelledBlock icon="clock" label="Office" rule={RULE}>
        <dl className="grid gap-1.5">
          {office.map(([days, hours]) => (
            <div className="flex justify-between gap-3" key={days}>
              <dt className="whitespace-nowrap text-slate">{days}</dt>
              <dd className="whitespace-nowrap font-semibold">{hours}</dd>
            </div>
          ))}
        </dl>
      </LabelledBlock>
      <LabelledBlock icon="key-round" label="Gate access" rule={RULE}>
        <p className="font-display text-[18px] font-extrabold">{access}</p>
        <p className="text-slate">With your personal access code, 365 days a year.</p>
        {accessExtra && <p className="mt-1.5 text-slate">{accessExtra}</p>}
      </LabelledBlock>
    </FacilityCard>
  )
}
