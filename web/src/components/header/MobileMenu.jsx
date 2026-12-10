import { tel } from '../../lib/site.js'
import { cx } from '../../lib/ui.js'
import Button from '../Button.jsx'
import Icon from '../Icon.jsx'

// Full-screen menu for phones, tablets and small laptops, drawn as a roll-up door that
// comes down over the page. It is a dialog: while it is open src/scripts/header.js
// keeps the keyboard inside it, makes the page behind it inert, closes it on Escape and
// hands focus back to the menu button. The script removes "hidden" and adds "is-open"
// when the menu button is pressed; the group-[.is-open] classes below style the open
// state. It finds the menu by its id and the close button by data-menu-close.

const HOME = { href: '/', label: 'Home' }

// Closed, the panel is clipped away to its top edge; open, the clip rolls down. The
// panel itself takes focus when it opens, so it shows no focus ring of its own.
const PANEL = cx(
  'mobile-menu slats group fixed inset-0 z-[70] flex flex-col justify-between overflow-y-auto px-gutter pb-8 pt-[110px] text-ink outline-none',
  '[clip-path:inset(0_0_100%_0)] transition-[clip-path] duration-[600ms] ease-[cubic-bezier(0.7,0,0.2,1)] [&.is-open]:[clip-path:inset(0_0_0%_0)]',
)
// The X that closes the menu is the menu button up in the header, outside this dialog.
// A screen reader kept inside the dialog cannot reach it, so the dialog starts with a
// close button of its own. It is out of sight until it has keyboard focus, when it
// shows as a pill under the header.
const CLOSE = cx(
  'sr-only focus-visible:not-sr-only focus-visible:fixed focus-visible:right-gutter focus-visible:top-[88px] focus-visible:z-[1]',
  'focus-visible:rounded-full focus-visible:bg-ink focus-visible:px-4 focus-visible:py-2.5 focus-visible:text-[14px] focus-visible:font-bold focus-visible:text-white',
)
// Each link rises into place a little after the one above it (--i is its position).
const ITEM = cx(
  'translate-y-10 opacity-0 transition-[opacity,translate] duration-[600ms] ease-brand delay-[calc(0.25s_+_var(--i,0)_*_0.05s)]',
  'group-[.is-open]:translate-y-0 group-[.is-open]:opacity-100',
)
const ITEM_LINK = 'block font-display text-[clamp(34px,9vw,56px)] font-extrabold leading-[1.15] active:text-lime-deep'
// 44px tall, so a thumb lands on the right yard.
const CITY_PILL = 'inline-flex min-h-11 items-center rounded-full border border-line bg-white px-4 text-[14px] font-semibold'

//   phone  { number, label }: the number the call button dials; the label ("Escondido
//          yard") is shown in front of it when a page passes its own number
export default function MobileMenu({ brand, nav, locations, phone }) {
  const number = phone?.number || brand.phone
  return (
    <div className={PANEL} id="mobile-menu" role="dialog" aria-modal="true" aria-label="Menu" tabIndex={-1} hidden>
      <button type="button" className={CLOSE} data-menu-close="">
        Close menu
      </button>
      <nav aria-label="Pages">
        <ul>
          {[HOME, ...nav].map((item, i) => (
            <li className={ITEM} style={{ '--i': i }} key={item.href}>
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
        <Button href={brand.payUrl} variant="ghost" className="justify-center" target="_blank" rel="noreferrer">
          Pay bill online <Icon name="arrow-up-right" size={18} />
        </Button>
      </div>
    </div>
  )
}
