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
// browser's focus outline. A field the script has marked aria-invalid gets a red border.
const CONTROL =
  'w-full resize-y rounded-[14px] border border-line bg-paper px-3.5 py-[11px] text-[16px] outline-none ' +
  '[transition:border-color_0.3s,box-shadow_0.3s,background-color_0.3s] ' +
  'focus:border-lime-deep focus:bg-white focus:shadow-[0_0_0_4px_rgba(141,198,63,0.25)] ' +
  'aria-invalid:border-[#b42318] aria-invalid:focus:border-[#b42318] aria-invalid:focus:shadow-[0_0_0_4px_rgba(180,35,24,0.18)]'
// What is wrong with a field, in dark red under it.
const ERROR = 'text-[13.5px] font-semibold text-[#8a1f1f]'

// What each required field says when it is left empty or filled in wrongly.
const ERRORS = {
  name: 'Enter your name',
  email: 'Enter an email like name@example.com',
  message: 'Tell us how we can help',
}

const controlId = (name) => `contact-${name}`
const errorId = (name) => `contact-${name}-error`
// For a field that can be wrong: its id, and the id of the line that says what is wrong.
const checked = (name) => ({ id: controlId(name), 'aria-describedby': errorId(name) })

// A label over its control. A field with an "error" gets an empty line under it
// (data-error-for) that src/scripts/contact.js fills with that message when the field
// is not valid. It is printed empty because a screen reader reads the line named by
// aria-describedby even while it is hidden.
//   name   the control's name; the control inside must carry id={controlId(name)}
//   error  the message for an invalid value, for the fields that are checked
function Field({ label, name, error, children }) {
  return (
    <div className={FIELD}>
      <label className={LABEL} htmlFor={controlId(name)}>
        {label}
      </label>
      {children}
      {error && <p className={ERROR} id={errorId(name)} data-error-for={name} data-message={error} hidden></p>}
    </div>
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
      <div className="grid w-full grid-cols-[1fr_1fr] items-start gap-[18px] max-[560px]:grid-cols-[1fr]">
        <Field label="Name" name="name" error={ERRORS.name}>
          <input required name="name" autoComplete="name" maxLength={MAX_LENGTH.name} className={CONTROL} {...checked('name')} />
        </Field>
        <Field label="Phone" name="phone">
          <input name="phone" type="tel" autoComplete="tel" maxLength={MAX_LENGTH.phone} className={CONTROL} id={controlId('phone')} />
        </Field>
      </div>
      <Field label="Email" name="email" error={ERRORS.email}>
        <input required name="email" type="email" autoComplete="email" maxLength={MAX_LENGTH.email} className={CONTROL} {...checked('email')} />
      </Field>
      <Field label="Location" name="location">
        <select name="location" className={CONTROL} id={controlId('location')}>
          <option value="">Any location</option>
          {cities.map((city) => (
            <option value={city} key={city}>
              {city}
            </option>
          ))}
        </select>
      </Field>
      <Field label="How can we help?" name="message" error={ERRORS.message}>
        <textarea required rows={5} name="message" maxLength={MAX_LENGTH.message} className={CONTROL} {...checked('message')}></textarea>
      </Field>
    </>
  )
}

// The contact form card. src/scripts/contact.js checks it (a field that is not valid
// gets its message under it and the cursor), sends it, and shows the result in the live
// region above the form. If that script does not load, the browser does the checking
// and the form still works: its action hands the fields to the visitor's own mail app.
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
