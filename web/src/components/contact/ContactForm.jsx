import { reveal } from '../../lib/motion.js'
import Button from '../Button.jsx'
import Icon from '../Icon.jsx'
import ContactMessages from './ContactMessages.jsx'

// Longest value each field may hold. Printed on the form so src/scripts/contact.js
// checks against the same numbers.
const MAX_LENGTH = { name: 100, email: 254, phone: 40, location: 100, message: 5000 }
const SUBJECT = 'Website enquiry'

const FIELD = 'grid w-full gap-2'
const LABEL = 'text-[13px] font-bold uppercase tracking-[0.06em] text-slate'
// Inputs, the select and the text box share one look; the lime ring replaces the
// browser's focus outline.
const CONTROL =
  'w-full resize-y rounded-[14px] border border-line bg-paper px-3.5 py-[11px] text-[16px] outline-none ' +
  '[transition:border-color_0.3s,box-shadow_0.3s,background-color_0.3s] ' +
  'focus:border-lime-deep focus:bg-white focus:shadow-[0_0_0_4px_rgba(141,198,63,0.25)]'

function Field({ label, children }) {
  return (
    <label className={FIELD}>
      <span className={LABEL}>{label}</span>
      {children}
    </label>
  )
}

function Fields({ cities }) {
  return (
    <>
      {/* Honeypot: people never see this field, bots fill it in. The name is deliberately
          meaningless: browsers and password managers fill in a field called "website". */}
      <label className="sr-only" aria-hidden="true">
        Leave this field empty <input type="text" name="gs_hp" tabIndex={-1} autoComplete="off" />
      </label>
      <div className="grid w-full grid-cols-[1fr_1fr] gap-[18px] max-[560px]:grid-cols-[1fr]">
        <Field label="Name">
          <input required name="name" autoComplete="name" maxLength={MAX_LENGTH.name} className={CONTROL} />
        </Field>
        <Field label="Phone">
          <input name="phone" type="tel" autoComplete="tel" maxLength={MAX_LENGTH.phone} className={CONTROL} />
        </Field>
      </div>
      <Field label="Email">
        <input required name="email" type="email" autoComplete="email" maxLength={MAX_LENGTH.email} className={CONTROL} />
      </Field>
      <Field label="Location">
        <select name="location" className={CONTROL}>
          <option value="">Any location</option>
          {cities.map((city) => (
            <option value={city} key={city}>
              {city}
            </option>
          ))}
        </select>
      </Field>
      <Field label="How can we help?">
        <textarea required rows={5} name="message" maxLength={MAX_LENGTH.message} className={CONTROL}></textarea>
      </Field>
    </>
  )
}

// The contact form card. src/scripts/contact.js checks and sends it, and shows the
// result in the live region above the form. If that script does not load, the form
// still works: its action hands the fields to the visitor's own mail app.
//   brand     company phone and email
//   cities    location names for the "Location" list
//   endpoint  address the script posts to; empty means "open the mail app instead"
export default function ContactForm({ brand, cities, endpoint }) {
  return (
    <div className="rounded-[28px] border border-line bg-white p-[clamp(20px,2.4vw,30px)]" data-contact-card="" {...reveal()}>
      <div data-contact-status="" role="status" aria-live="polite"></div>
      <form
        method="post"
        action={`mailto:${brand.email}?subject=${encodeURIComponent(SUBJECT)}`}
        encType="text/plain"
        className="contact-form grid justify-items-start gap-[18px]"
        data-endpoint={endpoint}
        data-email={brand.email}
        data-subject={SUBJECT}
        data-max-lengths={JSON.stringify(MAX_LENGTH)}
      >
        <Fields cities={cities} />
        <Button type="submit">
          Send message <Icon name="arrow-right" size={18} />
        </Button>
      </form>
      <ContactMessages brand={brand} />
    </div>
  )
}
