import { tel } from '../../lib/site.js'
import Icon from '../Icon.jsx'
import FacilityCard from './FacilityCard.jsx'
import LabelledBlock from './LabelledBlock.jsx'

// Features on an even three-column grid, so they line up instead of wrapping raggedly.
function FeatureList({ features }) {
  return (
    <ul className="grid grid-cols-3 gap-x-4 gap-y-3 text-[14.5px] font-semibold max-[600px]:grid-cols-2">
      {features.map((feature) => (
        <li className="flex items-center gap-[9px] leading-tight" key={feature}>
          <Icon name="check" size={14} className="size-5 flex-none rounded-full bg-lime p-[3px] text-ink" />
          <span>{feature}</span>
        </li>
      ))}
    </ul>
  )
}

function DotList({ items }) {
  return (
    <ul className="grid gap-[5px] text-[14.5px] text-ink-3">
      {items.map((item) => (
        <li
          className="before:mr-2.5 before:inline-block before:size-1.5 before:rounded-full before:bg-lime before:align-middle before:content-['']"
          key={item}
        >
          {item}
        </li>
      ))}
    </ul>
  )
}

// White card under the intro: what this yard has, then its services and extras side by side.
export default function OnSiteCard({ location: l }) {
  const lists = [
    { heading: 'On-site services', icon: 'sparkles', items: l.services },
    { heading: 'Also here', icon: 'shield-check', items: l.extras },
  ].filter((list) => list.items.length > 0)
  return (
    <FacilityCard delay={0.2} className="border border-line bg-white shadow-[0_12px_32px_rgba(18,20,24,0.05)] max-[1000px]:order-3">
      <h2 className="text-h-sm">At this facility</h2>
      {l.features.length > 0 ? (
        <FeatureList features={l.features} />
      ) : (
        // A new site with only the basics: point people to the office instead of an empty list.
        <p className="text-slate">
          Call the office at <a href={tel(l.phone)}>{l.phone}</a> for features, on-site services and current specials at this yard.
        </p>
      )}
      {lists.length > 0 && (
        <div className="grid grid-cols-2 gap-x-7">
          {lists.map(({ heading, icon, items }) => (
            <LabelledBlock icon={icon} label={heading} labelAs="h3" rule="border-line" key={heading}>
              <DotList items={items} />
            </LabelledBlock>
          ))}
        </div>
      )}
    </FacilityCard>
  )
}
