import { lede, section, wrap } from '../../lib/ui.js'
import Button from '../Button.jsx'
import Icon from '../Icon.jsx'

function PhoneButton({ brand }) {
  return (
    <Button href={brand.phoneHref}>
      <Icon name="phone" size={18} /> {brand.phone}
    </Button>
  )
}

// Cubby's checkout form. The form element itself is added by the page's inline script
// (src/pages/checkout.astro), which hands Cubby the unit picked on a location page
// (?unit=pg_...). Opened without a unit, the script takes the box away and the
// facilities listed here are where a rental starts. The box keeps room for the form
// while its script loads; the fallback shows only if the script never arrives
// (src/styles/cubby.css).
function LiveCheckout({ brand, locations }) {
  return (
    <>
      <div data-no-unit className="mb-5 grid max-w-[640px] gap-3">
        <p className="text-slate">
          Haven&apos;t picked a unit yet?{' '}
          <a href="/locations/" className="font-bold text-lime-deep underline">
            Choose a facility
          </a>{' '}
          and press Rent on the size you want.
        </p>
        <ul className="border-t border-line">
          {locations.map((l) => (
            <li key={l.slug} className="border-b border-line">
              <a href={`${l.url}#units`} className="flex min-h-14 items-center justify-between gap-4 py-2 hover:text-lime-deep">
                <span className="grid leading-[1.3]">
                  <strong className="font-display text-[17px]">{l.city}</strong>
                  <span className="text-[13.5px] text-slate">{l.region}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 text-[14px] font-bold text-lime-deep">
                  Sizes and prices <Icon name="arrow-right" size={15} />
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
      <div className="cubby-box relative min-h-[320px]">
        <div className="cubby-fallback">
          <p>The checkout is taking longer than usual to load. Call us and we&apos;ll finish your rental over the phone.</p>
          <PhoneButton brand={brand} />
        </div>
      </div>
    </>
  )
}

// Shown while the site has no Cubby key: rentals are set up over the phone.
function PhoneCheckout({ brand }) {
  return (
    <div className="grid content-start justify-items-start gap-3">
      <p className={lede}>Renting is set up with our team for now. Request a space from a facility&apos;s page, or call us and we&apos;ll set it up over the phone.</p>
      <div className="flex flex-wrap gap-3">
        <PhoneButton brand={brand} />
        <Button href="/locations/" variant="ghost">
          Find a storage facility <Icon name="arrow-right" size={18} />
        </Button>
      </div>
    </div>
  )
}

// With the form, the section sits closer under the short heading than a standard one.
const LIVE_SECTION = 'relative pb-section pt-[clamp(28px,3.5vw,48px)]'

// The checkout page under its heading: Cubby's form when the site has a Cubby key,
// otherwise the phone number.
//   hasCubby  whether a Cubby key is set (decided by the page)
//   locations  the facilities, listed when the page is opened without a unit
export default function CheckoutSection({ brand, hasCubby, locations = [] }) {
  return (
    <section className={hasCubby ? LIVE_SECTION : section}>
      <div className={wrap}>{hasCubby ? <LiveCheckout brand={brand} locations={locations} /> : <PhoneCheckout brand={brand} />}</div>
    </section>
  )
}
