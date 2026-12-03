import { reveal } from '../../lib/motion.js'
import { cx, section, wrap } from '../../lib/ui.js'
import Eyebrow from '../Eyebrow.jsx'
import Icon from '../Icon.jsx'
import SplitHeading from '../SplitHeading.jsx'

const PILL =
  'inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-[7px] text-[14px] font-semibold ' +
  'transition-all duration-300 ease-brand hover:border-lime-deep'

// Where the yard is: the towns it serves and the kinds of storage it has on the left,
// a Google map on the right.
//   types   the storage types this yard offers
//   mapUrl  address of the embedded Google map
export default function WhereSection({ location: l, fullAddress, types, mapUrl }) {
  return (
    <section className={cx(section, 'bg-white')}>
      <div className={cx(wrap, 'grid grid-cols-2 gap-[clamp(28px,4vw,56px)] max-[960px]:grid-cols-[1fr]')}>
        <div className="grid content-start justify-items-start gap-3">
          <Eyebrow>Getting here</Eyebrow>
          <SplitHeading text={`Serving ${l.serves.join(', ')}.`} className="text-h-md" />
          <p className="text-slate">{fullAddress}</p>
          {types.length > 0 && (
            <>
              <h3 className="mb-3.5 text-[18px]">Storage types here</h3>
              <div className="flex flex-wrap gap-2">
                {types.map((type) => (
                  <a href={type.url} className={PILL} key={type.slug}>
                    <Icon name={type.icon} size={15} /> {type.name}
                  </a>
                ))}
              </div>
            </>
          )}
        </div>
        <div className="min-h-[300px] overflow-hidden rounded-3xl border border-line bg-paper-2" {...reveal()}>
          <iframe
            title={`Map of Greens Storage ${l.city}`}
            src={mapUrl}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="block h-full min-h-[300px] w-full border-0 [filter:grayscale(0.4)_contrast(1.05)]"
          ></iframe>
        </div>
      </div>
    </section>
  )
}
