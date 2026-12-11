import { directionsUrl, tel } from '../../lib/site.js'
import { cx } from '../../lib/ui.js'
import Icon from '../Icon.jsx'

const LINK = 'inline-flex min-h-11 items-center gap-2.5 text-[17px] font-semibold hover:text-lime-deep'
// Phone and Email on a store's row: each a 44px-tall target.
const ACTION = 'inline-flex min-h-11 flex-none items-center gap-1.5 whitespace-nowrap text-[15.5px] font-semibold hover:text-lime-deep'
// Always one line: the size steps down a little on narrow screens so the longest
// address still fits, and in the last resort the end is cut with "..." rather than
// the line breaking or running off the screen.
const ADDRESS =
  'max-w-full overflow-hidden text-ellipsis whitespace-nowrap text-[clamp(11px,calc(3.9vw-2px),13.5px)] text-slate ' +
  'underline decoration-line decoration-1 underline-offset-[3px] hover:text-ink hover:decoration-lime-deep'

// An email link that is only an email link in a browser. The page carries the mailbox
// and the domain apart, with no "@", so programs that read pages for addresses to spam
// find none; src/scripts/contact.js joins them into a mailto: link. Without that script
// the link still leads somewhere useful: the form, with this store picked.
//   box       the part before the "@", e.g. "gm04"
//   domain    the part after it
//   subject   the email's subject line
//   fallback  where the link goes until the script has made it a mailto: link
export function EmailLink({ box, domain, subject, fallback, className, label, children }) {
  return (
    <a href={fallback} className={className} data-mail-box={box} data-mail-domain={domain} data-mail-subject={subject} aria-label={label}>
      {children}
    </a>
  )
}

const split = (email) => {
  const at = email.indexOf('@')
  return { box: email.slice(0, at), domain: email.slice(at + 1) }
}

// One store in two lines: its name with the store office's phone and email on the
// right, then its address (a link to Google Maps directions) under them. On the
// narrowest phones the phone and email drop to a third line instead of running off
// the screen.
function StoreRow({ location: l }) {
  const fullAddress = `${l.address}, ${l.cityLine}`
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 border-t border-line py-3.5 max-[359px]:grid-cols-1">
      <a href={l.url} className="col-start-1 row-start-1 justify-self-start font-display text-[17px] font-bold hover:text-lime-deep">
        {l.city}
      </a>
      <a
        href={directionsUrl(l)}
        target="_blank"
        rel="noreferrer"
        className={cx(ADDRESS, 'col-span-full row-start-2 justify-self-start')}
        aria-label={`Directions to Greens Storage ${l.city}, ${fullAddress} (opens Google Maps)`}
      >
        {fullAddress}
      </a>
      {/* Pulled in by the space the 44px tap targets add, so the line sits as tight as text. */}
      <div className="col-start-2 row-start-1 -my-2.5 flex items-center gap-x-4 max-[359px]:col-start-1 max-[359px]:row-start-3 max-[359px]:my-0">
        <a href={tel(l.phone)} className={ACTION} aria-label={`Call the ${l.city} store at ${l.phone}`}>
          <Icon name="phone" size={15} className="text-lime-deep" /> {l.phone}
        </a>
        {l.email && (
          <EmailLink
            {...split(l.email)}
            subject={`Greens Storage ${l.city}`}
            fallback={`/contact/?facility=${encodeURIComponent(l.city)}#form`}
            className={ACTION}
            label={`Email the ${l.city} store`}
          >
            <Icon name="mail" size={15} className="text-lime-deep" /> Email
          </EmailLink>
        )}
      </div>
    </li>
  )
}

// How to reach each store directly, since most questions are about one of them, then
// the main office.
export default function ContactSide({ brand, locations }) {
  return (
    <div className="grid gap-7">
      <div>
        <h2 className="mb-1 text-h-sm">Reach a Store</h2>
        <p className="mb-3 text-[15px] text-slate">Each store&apos;s own office answers during office hours.</p>
        <ul className="border-b border-line">
          {locations.map((location) => (
            <StoreRow location={location} key={location.slug} />
          ))}
        </ul>
      </div>
      <div>
        <h2 className="mb-1 text-h-sm">Main Office</h2>
        <div className="grid justify-items-start">
          <a href={brand.phoneHref} className={LINK}>
            <Icon name="phone" size={18} className="text-lime-deep" /> {brand.phone}
          </a>
          <a href={`mailto:${brand.email}`} className={LINK}>
            <Icon name="mail" size={18} className="text-lime-deep" /> {brand.email}
          </a>
        </div>
      </div>
    </div>
  )
}
