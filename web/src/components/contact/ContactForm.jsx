import { MAX_LENGTH, SUBJECTS } from '../../lib/contactMessage.js'
import { control, fieldError } from '../../lib/ui.js'
import Button from '../Button.jsx'
import SendLock from '../SendLock.jsx'
import ContactMessages from './ContactMessages.jsx'

const SUBJECT = SUBJECTS.contact

const FIELD = 'grid w-full gap-2'
const LABEL = 'text-[15px] font-semibold text-ink'
// The look of the inputs and of the line under a field that is wrong (src/lib/ui.js).
const CONTROL = control
const ERROR = fieldError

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
//   endpoint  address the script sends to; empty means "open the mail app instead"
//   checkKey  the spam check's site key (delivery in src/lib/contactMessage.js)
export default function ContactForm({ brand, cities, endpoint, checkKey }) {
  return (
    <div data-contact-card="">
      <div data-contact-status="" role="status" aria-live="polite"></div>
      <form
        method="post"
        action={`mailto:${brand.email}?subject=${encodeURIComponent(SUBJECT)}`}
        encType="text/plain"
        className="contact-form grid justify-items-start gap-[18px]"
        data-endpoint={endpoint}
        data-check-key={checkKey}
        data-email={brand.email}
        data-subject={SUBJECT}
        data-max-lengths={JSON.stringify(MAX_LENGTH)}
      >
        <Fields cities={cities} />
        <div className="empty:hidden" data-human-check=""></div>
        <Button type="submit" data-send="">
          <SendLock /> <span data-send-label="">Send message</span>
        </Button>
      </form>
      <p className="sr-only" role="status" data-check-note=""></p>
      <ContactMessages brand={brand} />
    </div>
  )
}
