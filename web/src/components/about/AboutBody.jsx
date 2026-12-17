import { cx, section, wrap } from '../../lib/ui.js'
import Button from '../Button.jsx'
import Icon from '../Icon.jsx'

// How renting works, in four plain facts. Each is true of every facility.
const FACTS = [
  'Leases are month-to-month.',
  'Every facility lists its sizes and monthly rates on its page.',
  'Your own gate code works 6 AM to 10 PM, every day of the year.',
  'Locations that have an office are open Monday through Saturday, and our team answers the phone for every location.',
]

// The About page under its title: what Greens Storage is and how renting works on the
// left, and every facility with its address on the right.
//
// It opens with the company's own "About Us" paragraph, word for word as it stood on the
// old site (Pranshu, 12/17/2026). This is the one page that names the founder, the
// founding year and Greens Global; a test keeps them off every other page.
//   locations  every facility
export default function AboutBody({ locations }) {
  return (
    <section className={cx(section, 'bg-paper')}>
      <div className={cx(wrap, 'grid grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] gap-[clamp(28px,4vw,64px)] max-[960px]:grid-cols-1')}>
        <div className="grid content-start gap-3">
          <h2 className="text-h-md">Our story</h2>
          <p className="max-w-[62ch] text-slate">
            Greens Storage was founded in 2001 by Dr. Rajesh J. Kadakia. The first location was Greens Storage, Temecula, and has since expanded
            into multiple locations in Riverside and San Diego County. Built on a strong foundation of family values and service, Greens Storage
            has evolved over the years to become one of the region’s premier storage experiences.
          </p>
          <p className="max-w-[62ch] text-slate">
            Greens Storage is the storage arm of Greens Global, a private investment company based out of Southern California, proudly family
            owned and operated since 1955.
          </p>
          <h2 className="mt-4 text-h-sm">Our facilities</h2>
          <p className="max-w-[62ch] text-slate">
            Greens Storage has four facilities in Southern California, in Temecula, Murrieta, Escondido and Valley Center, and one in Fairfield in
            Northern California.
          </p>
          <p className="max-w-[62ch] text-slate">
            Between them they rent storage units from a 5×5 closet to enclosed garages, and parking for RVs, boats, trailers and cars up to 50 feet
            long.
          </p>
          <h2 className="mt-4 text-h-sm">How renting works</h2>
          <ul className="max-w-[62ch] border-t border-line">
            {FACTS.map((fact) => (
              <li className="border-b border-line py-2.5 text-slate" key={fact}>
                {fact}
              </li>
            ))}
          </ul>
        </div>
        <div className="grid content-start gap-3">
          <h2 className="text-h-md">Where we are</h2>
          <ul className="border-t border-line">
            {locations.map((l) => (
              <li className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 border-b border-line py-3" key={l.slug}>
                <a href={l.url} className="font-display text-[17px] font-bold hover:text-lime-deep">
                  {l.city}
                </a>
                <span className="text-[14.5px] text-slate">
                  {l.address}, {l.cityLine}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-2">
            <Button href="/locations/">
              Find a storage facility <Icon name="arrow-right" size={18} />
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}
