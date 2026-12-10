import { cx, section, wrap } from '../../lib/ui.js'
import Button from '../Button.jsx'
import Icon from '../Icon.jsx'

const LINK = 'font-semibold text-ink underline decoration-lime-deep decoration-2 underline-offset-[3px]'

// The About page under its title: the company's history in plain sentences on the left,
// and every facility with its address on the right.
//
// The history says only what is on record: the two years we know, and the order the
// other facilities joined in. Add a year to a sentence when it is confirmed.
//   brand      { email, founded, parentSince }
//   locations  every facility
export default function AboutBody({ brand, locations }) {
  return (
    <section className={cx(section, 'bg-paper')}>
      <div className={cx(wrap, 'grid grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] gap-[clamp(28px,4vw,64px)] max-[960px]:grid-cols-1')}>
        <div className="grid content-start gap-3">
          <h2 className="text-h-md">Our history</h2>
          <p className="max-w-[62ch] text-slate">
            Greens Global began in {brand.parentSince} and has been owned and run by the same family ever since. Dr. Rajesh J. Kadakia opened the
            first Greens Storage facility on Rainbow Canyon Road in Temecula in {brand.founded}.
          </p>
          <p className="max-w-[62ch] text-slate">
            Murrieta, Escondido and Valley Center followed, each with self storage and parking for RVs and boats. Fairfield, formerly Sun-Ray RV &amp;
            Boat Storage, joined under new ownership and management.
          </p>
          <h2 className="mt-4 text-h-sm">Investing</h2>
          <p className="max-w-[62ch] text-slate">
            For information about investing, write to our corporate office at{' '}
            <a href={`mailto:${brand.email}`} className={LINK}>
              {brand.email}
            </a>
            .
          </p>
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
