import { cx, section, wrap } from '../../lib/ui.js'
import ContactForm from './ContactForm.jsx'
import ContactSide from './ContactSide.jsx'

// The form on the left, the main office and every location's phone on the right.
//   brand      company phone and email
//   locations  every location (city, address, phone)
//   endpoint   address the form posts to; empty when none is configured
export default function ContactSection({ brand, locations, endpoint, checkKey }) {
  return (
    <section className={section} id="form">
      <div
        className={cx(
          wrap,
          'grid grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] items-start gap-[clamp(24px,4vw,56px)] max-[960px]:grid-cols-[1fr]',
        )}
      >
        <ContactForm brand={brand} cities={locations.map((l) => l.city)} endpoint={endpoint} checkKey={checkKey} />
        <ContactSide brand={brand} locations={locations} />
      </div>
    </section>
  )
}
