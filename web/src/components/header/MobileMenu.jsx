import { tel } from '../../lib/site.js'
import { cx } from '../../lib/ui.js'
import Button from '../Button.jsx'
import Icon from '../Icon.jsx'

// Full-screen menu for phones, tablets and small laptops. It pulls down over the page
// like a roll-up door: a white sheet whose bottom edge is a green rail with the door's
// handle, and it rolls back up when closed. It is a dialog: while it is open
// src/scripts/header.js keeps the keyboard inside it, makes the page behind it inert,
// closes it on Escape and hands focus back to the menu button. The script removes
// "hidden" and adds "is-open" when the menu button is pressed. It finds the menu by its
// id and the close button by data-menu-close.

const HOME = { href: '/', label: 'Home' }

// Closed, the sheet sits above the screen; open, it has come down. Closing is a touch
// quicker than opening. The sheet itself takes focus when it opens, so it shows no
// focus ring of its own.
const PANEL = cx(
  'mobile-menu fixed inset-0 z-[70] flex flex-col bg-white text-ink outline-none',
  '-translate-y-full transition-[translate] duration-[280ms] ease-[cubic-bezier(0.4,0,0.6,1)]',
  '[&.is-open]:translate-y-0 [&.is-open]:duration-[320ms] [&.is-open]:ease-[cubic-bezier(0.3,0.9,0.3,1)]',
)
// The links scroll inside the sheet when there are more than the screen holds, so the
// rail stays on its bottom edge.
const BODY = 'flex flex-1 flex-col justify-between overflow-y-auto px-gutter pb-6 pt-[var(--menu-top,104px)]'
// The X that closes the menu is the menu button up in the header, outside this dialog.
// A screen reader kept inside the dialog cannot reach it, so the dialog starts with a
// close button of its own. It is out of sight until it has keyboard focus, when it
// shows as a pill under the header.
const CLOSE = cx(
  'sr-only focus-visible:not-sr-only focus-visible:fixed focus-visible:right-gutter focus-visible:top-[88px] focus-visible:z-[1]',
  'focus-visible:rounded-full focus-visible:bg-ink focus-visible:px-4 focus-visible:py-2.5 focus-visible:text-[14px] focus-visible:font-bold focus-visible:text-white',
)
const ITEM_LINK = 'block border-b border-line py-3 font-display text-[clamp(24px,6vw,32px)] font-bold leading-[1.2] active:text-lime-deep'
// 44px tall, so a thumb lands on the right facility.
const CITY_PILL = 'inline-flex min-h-11 items-center rounded-full border border-line bg-white px-4 text-[14px] font-semibold'
// The door's bottom rail, with its handle in the logo's gray.
const RAIL = 'door-slats relative h-5 flex-none'
const HANDLE = 'absolute left-1/2 top-1/2 -ml-9 -mt-[3px] h-1.5 w-[72px] rounded-full bg-logo-gray'

//   phone  { number, label }: the number the call button dials; the label ("Escondido
//          facility") is shown in front of it when a page passes its own number
export default function MobileMenu({ brand, nav, locations, phone }) {
  const number = phone?.number || brand.phone
  return (
    <div className={PANEL} id="mobile-menu" role="dialog" aria-modal="true" aria-label="Menu" tabIndex={-1} hidden>
      <button type="button" className={CLOSE} data-menu-close="">
        Close menu
      </button>
      <div className={BODY}>
        <nav aria-label="Pages">
          <ul>
            {/* "Find Storage" opens the same page as Locations, so the list of pages leaves it out. */}
            {[HOME, ...nav.filter((item) => !item.cta)].map((item) => (
              <li key={item.href}>
                <a href={item.href} className={ITEM_LINK}>
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="mt-8 grid gap-3">
          <ul className="mb-2 flex flex-wrap gap-2" aria-label="Locations">
            {locations.map((l) => (
              <li key={l.slug}>
                <a href={l.url} className={CITY_PILL}>
                  {l.city}
                </a>
              </li>
            ))}
          </ul>
          <Button href={tel(number)} className="justify-center">
            <Icon name="phone" size={18} /> {phone?.label ? `${phone.label}: ${number}` : number}
          </Button>
          <Button href={brand.payPath} variant="ghost" className="justify-center">
            <Icon name="credit-card" size={18} /> Pay bill online
          </Button>
        </div>
      </div>
      <div className={RAIL} aria-hidden="true">
        <span className={HANDLE}></span>
      </div>
    </div>
  )
}
