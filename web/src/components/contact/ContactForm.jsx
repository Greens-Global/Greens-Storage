import Button from '../Button.jsx'
import SendLock from '../SendLock.jsx'
import ContactMessages from './ContactMessages.jsx'

// Longest value each field may hold. Printed on the form so src/scripts/contact.js
// checks against the same numbers.
const MAX_LENGTH = { name: 100, email: 254, phone: 40, location: 100, message: 5000 }
const SUBJECT = 'Website enquiry'

const FIELD = 'grid w-full gap-2'
const LABEL = 'text-[15px] font-semibold text-ink'
// Inputs, the select and the text box share one look; the lime ring replaces the
// browser's focus outline. A field the script has marked aria-invalid gets a red border.
const CONTROL =
  'w-full resize-y rounded-[14px] border border-line bg-paper px-3.5 py-[11px] text-[16px] outline-none ' +
  '[transition:border-color_0.15s,box-shadow_0.15s,background-color_0.15s] ' +
  'focus:border-lime-deep focus:bg-white focus:shadow-[0_0_0_4px_rgba(144,201,0,0.28)] ' +
  'aria-invalid:border-[#b42318] aria-invalid:focus:border-[#b42318] aria-invalid:focus:shadow-[0_0_0_4px_rgba(180,35,24,0.18)]'
// What is wrong with a field, in dark red under it.
const ERROR = 'text-[13.5px] font-semibold text-[#8a1f1f]'

// What each required field says when it is left empty or filled in wrongly, and, for
// the fields people type words into, when the words carry a web link (spam does).
const ERRORS = {
  name: 'Enter your name',
  email: 'Enter an email like name@example.com',
  location: 'Choose the facility your message is about',
  message: 'Tell us how we can help',
}
const LINK_ERRORS = {
  name: 'Please enter your name without a web link',
  message: 'Please remove web links from your message',
}
// The quiet line and button under the Facility list (see src/scripts/contact.js).
const NEAREST = 'flex min-h-6 flex-wrap items-center gap-x-3 text-[13.5px] text-slate'
const NEAREST_BUTTON = 'inline-flex min-h-11 items-center font-semibold text-ink underline decoration-line underline-offset-[3px] hover:decoration-lime-deep'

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
//   links  the message for a value that carries a web link, for the fields that refuse one
//   after  anything to show between the control and its error line
function Field({ label, name, error, links, after, children }) {
  return (
    <div className={FIELD}>
      <label className={LABEL} htmlFor={controlId(name)}>
        {label}
      </label>
      {children}
      {after}
      {error && <p className={ERROR} id={errorId(name)} data-error-for={name} data-message={error} data-links={links} hidden></p>}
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
        <Field label="Name" name="name" error={ERRORS.name} links={LINK_ERRORS.name}>
          <input required name="name" autoComplete="name" maxLength={MAX_LENGTH.name} className={CONTROL} {...checked('name')} />
        </Field>
        <Field label="Phone (optional)" name="phone">
          <input name="phone" type="tel" autoComplete="tel" maxLength={MAX_LENGTH.phone} className={CONTROL} id={controlId('phone')} />
        </Field>
      </div>
      <Field label="Email" name="email" error={ERRORS.email}>
        <input required name="email" type="email" autoComplete="email" maxLength={MAX_LENGTH.email} className={CONTROL} {...checked('email')} />
      </Field>
      <Field
        label="Facility"
        name="location"
        error={ERRORS.location}
        after={
          // Filled in by the script when the browser may share where the visitor is.
          <p className={NEAREST} data-nearest="" hidden>
            <span data-nearest-note=""></span>
            <button type="button" className={NEAREST_BUTTON} data-nearest-button="" hidden>
              Show Nearest First
            </button>
          </p>
        }
      >
        <select required name="location" defaultValue="" className={CONTROL} {...checked('location')}>
          <option value="" disabled>
            Choose a facility
          </option>
          {cities.map((city) => (
            <option value={city} key={city}>
              {city}
            </option>
          ))}
        </select>
      </Field>
      <Field label="How can we help?" name="message" error={ERRORS.message} links={LINK_ERRORS.message}>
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
//   cities    city names for the "Facility" list
//   endpoint  address the script posts to; empty means "open the mail app instead"
export default function ContactForm({ brand, cities, endpoint }) {
  return (
    <div data-contact-card="">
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
        <Button type="submit" data-send="">
          <SendLock /> <span data-send-label="">Send message</span>
        </Button>
      </form>
      <ContactMessages brand={brand} />
    </div>
  )
}
