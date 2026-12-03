import { cx, panelLime } from '../../lib/ui.js'
import Button from '../Button.jsx'
import Icon from '../Icon.jsx'

const NOTICE = 'mb-5 rounded-field px-4 py-3 text-[15px] [&_a]:underline'
// Pale red box with dark red text, for a message that was not sent.
const ERROR = cx(NOTICE, 'bg-[#fdecec] text-[#8a1f1f]')
const INFO = cx(NOTICE, panelLime)

// Replaces the form once the message has gone.
function SentPanel({ brand }) {
  return (
    <div className="grid justify-items-start gap-4 py-6">
      <span className="grid size-16 place-items-center rounded-full bg-lime">
        <Icon name="check" size={28} />
      </span>
      {/* The script moves focus here, because the button that had it is hidden with the form. */}
      <h2 className="text-h-sm outline-none" tabIndex={-1} data-contact-focus="">
        Thanks, we got your message
      </h2>
      <p className="text-slate">Someone from the team will get back to you soon. In a hurry? Call {brand.phone}.</p>
      <Button href="/contact/" variant="dark">
        Back to the form
      </Button>
    </div>
  )
}

// Every result the form can show, kept in <template> tags so none of it is on the page
// until src/scripts/contact.js copies the right one into the live region above the form.
//   sent    the message was delivered
//   failed  it could not be sent, or a field was not valid
//   busy    too many messages in a short time
//   mail    no mail endpoint is configured, so the visitor's own mail app was opened
export default function ContactMessages({ brand }) {
  const emailLink = <a href={`mailto:${brand.email}`}>{brand.email}</a>
  const phoneLink = <a href={brand.phoneHref}>{brand.phone}</a>
  return (
    <>
      <template data-contact-message="sent">
        <SentPanel brand={brand} />
      </template>
      <template data-contact-message="failed">
        <p className={ERROR}>We couldn&apos;t send that. Please check the form and try again, or email {emailLink}.</p>
      </template>
      <template data-contact-message="busy">
        <p className={ERROR}>You&apos;ve sent several messages in a short time. Please wait a few minutes, or call {phoneLink}.</p>
      </template>
      <template data-contact-message="mail">
        <p className={INFO}>
          Your mail app should open with your message ready to send. If nothing opens, email {emailLink} or call {phoneLink}.
        </p>
      </template>
    </>
  )
}
