import '../styles/header.css'
import { tel } from '../lib/site.js'
import { cx } from '../lib/ui.js'
import Button from './Button.jsx'
import Icon from './Icon.jsx'
import Logo from './Logo.jsx'
import MobileMenu from './header/MobileMenu.jsx'
import NavMenu, { hasNavMenu } from './header/NavMenu.jsx'

// Site header: a floating white pill with the logo, the nav (two links open a dropdown
// panel), and the phone, pay and rent actions. On laptops (1280px and under) there is
// no room for all three actions, so a menu button appears: it opens the full-screen
// menu, which always has the phone and Pay bill. At 960px and under the nav itself
// gives way to that menu.
//
// src/scripts/header.js drives it by class name. It adds "is-solid" once the page has
// scrolled and "is-hidden" while scrolling down, moves the lime "nav-glide" under the
// hovered link, toggles "open" and "closed" on a "has-menu" item, and fills
// "bar-progress". Those names, and "links", "nav-item", "nav-link", "active",
// "nav-caret" and "menu-btn", must stay on their elements.

const HEADER = cx(
  'site-header group pointer-events-none fixed inset-x-0 top-3 z-[80] px-[max(10px,calc(var(--spacing-gutter)_-_20px))]',
  'transition-transform duration-500 ease-brand [&.is-hidden]:-translate-y-[110px]',
)
// The pill tightens once the page scrolls. Its white fill and lime rim are in header.css.
const BAR = cx(
  'bar pointer-events-auto relative flex items-center gap-5 rounded-full border-[1.5px] border-transparent pl-6 pr-2.5 text-ink max-[1280px]:gap-3',
  'h-[72px] group-[.is-solid]:h-[62px] max-[960px]:h-16 max-[960px]:group-[.is-solid]:h-16',
  'shadow-[0_14px_40px_rgba(46,74,14,0.14),0_2px_6px_rgba(18,20,24,0.05)] group-[.is-solid]:shadow-[0_18px_50px_rgba(46,74,14,0.18),0_2px_6px_rgba(18,20,24,0.06)]',
  'transition-[height,box-shadow] duration-[450ms] ease-brand',
)
// Kept inline on the text baseline instead of as a block: the space a line of text
// keeps under its baseline lifts the logo a few pixels above the middle of the bar,
// which is where the design has it.
const LOGO = 'logo inline h-[42px] w-auto align-baseline transition-[height] duration-[450ms] ease-brand group-[.is-solid]:h-[38px]'

// Position, width and fade of the spotlight are in header.css (header.js sets them).
const GLIDE = 'nav-glide pointer-events-none absolute left-0 top-1/2 h-10 rounded-full bg-lime-wash shadow-[inset_0_0_0_1px_rgba(74,117,24,0.2)]'
const NAV_LINK =
  'nav-link group/link relative z-[1] overflow-hidden whitespace-nowrap rounded-full py-2.5 text-[15px] font-semibold transition-colors duration-300 max-[1100px]:text-[14px]'
// The links sit closer together as the bar narrows, to make room for the menu button.
const NAV_LINK_PADDING = 'px-3.5 max-[1400px]:px-[11px] max-[1280px]:px-2'
// Next to a chevron the link gives up its right padding, at every width.
const NAV_LINK_PADDING_MENU = 'pl-3.5 pr-1 max-[1400px]:pl-[11px] max-[1280px]:pl-2'
const NAV_LINK_IDLE = 'text-slate hover:text-ink focus-visible:text-ink'
// Current page: dark text and a lime dot under the label (the glide also rests here).
const NAV_LINK_CURRENT =
  "active text-ink before:absolute before:bottom-[3px] before:left-1/2 before:-ml-[2.5px] before:size-[5px] before:rounded-full before:bg-lime-deep before:content-['']"
// Text roll: a green copy of the label waits below the mask and both slide up on hover.
const LABEL_MASK = 'inline-block overflow-hidden align-top leading-[1.4]'
const LABEL =
  'relative inline-block transition-transform duration-[450ms] ease-brand after:absolute after:left-0 after:top-full after:text-lime-deep after:content-[attr(data-text)] group-hover/link:-translate-y-full'
// The chevron is what a touch screen taps to open a panel, so an invisible pad around
// it (the ::before) makes the target 44px tall and a little wider than the icon.
const CARET = cx(
  'nav-caret relative z-[1] mr-1.5 grid h-8 w-[26px] place-items-center rounded-full text-slate transition-colors duration-300 max-[1280px]:mr-0.5',
  'group-hover/item:text-ink group-[.open]/item:text-ink',
  "before:absolute before:-inset-y-1.5 before:-right-1.5 before:left-0 before:content-['']",
)
const CARET_ICON = 'transition-transform duration-[350ms] ease-brand group-hover/item:rotate-180 group-[.open]/item:rotate-180'

// The extras drop out one by one before anything wraps: "Call us" at 1400px, Pay bill
// at 1280px, the phone at 1180px, and the Rent button on the narrowest phones. From
// 1280px down the menu button is there, and its menu has the phone and Pay bill.
const ACTIONS =
  'flex items-center gap-3 border-l border-line pl-[18px] max-[1280px]:gap-2 max-[1280px]:pl-3 max-[960px]:ml-auto max-[960px]:border-l-0 max-[960px]:pl-0'
const PHONE = 'group/phone inline-flex items-center gap-2.5 whitespace-nowrap text-[15px] font-bold text-ink max-[1180px]:hidden'
const PHONE_ICON = 'grid size-9 flex-none place-items-center rounded-full bg-lime text-ink animate-[phone-ring_2.8s_var(--ease-brand)_infinite]'
const CALL_US = 'text-[10.5px] font-bold uppercase tracking-[0.14em] text-lime-deep max-[1400px]:hidden'
const PAY =
  'inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-full border border-line px-3.5 text-[14px] font-semibold text-ink transition-colors duration-300 hover:border-lime-deep hover:bg-lime-wash max-[1280px]:hidden'
// min-h-11: the small button is 42px tall, two short of a comfortable tap.
const RENT = 'rent-btn min-h-11 shadow-[0_8px_22px_rgba(141,198,63,0.45)] max-[420px]:hidden'
const MENU_BUTTON = 'menu-btn hidden size-11 flex-none items-center justify-center rounded-full bg-lime-wash text-ink max-[1280px]:inline-flex'

const withSlash = (path) => (path.endsWith('/') ? path : `${path}/`)
// A link is current on its own page and on every page under it; the home link never is.
const isCurrent = (href, currentPath) => href !== '/' && withSlash(currentPath).startsWith(withSlash(href))

function NavItem({ item, current, locations, storageTypes }) {
  const hasMenu = hasNavMenu(item.menu)
  const menuId = hasMenu ? `nav-menu-${item.menu}` : undefined
  const linkClass = cx(
    NAV_LINK,
    hasMenu ? NAV_LINK_PADDING_MENU : NAV_LINK_PADDING,
    current ? NAV_LINK_CURRENT : NAV_LINK_IDLE,
  )
  return (
    <div className={cx('nav-item group/item flex items-center', hasMenu && 'has-menu')}>
      <a href={item.href} className={linkClass} aria-current={current ? 'page' : undefined}>
        <span className={LABEL_MASK}>
          <span className={LABEL} data-text={item.label}>
            {item.label}
          </span>
        </span>
      </a>
      {hasMenu && (
        <>
          {/* Opens the panel on touch screens, where there is no hover. */}
          <button type="button" className={CARET} aria-expanded="false" aria-controls={menuId} aria-label={`Show ${item.label} menu`}>
            <Icon name="chevron-down" size={15} className={CARET_ICON} />
          </button>
          <NavMenu kind={item.menu} id={menuId} url={item.href} locations={locations} storageTypes={storageTypes} />
        </>
      )}
    </div>
  )
}

function Actions({ brand, phone }) {
  return (
    <div className={ACTIONS}>
      <a href={tel(phone.number)} className={PHONE}>
        <span className={PHONE_ICON}>
          <Icon name="phone" size={15} />
        </span>
        <span className="grid leading-[1.15] group-hover/phone:text-lime-deep">
          <small className={CALL_US}>{phone.label}</small>
          {phone.number}
        </span>
      </a>
      <a href={brand.payUrl} className={PAY} target="_blank" rel="noreferrer">
        <Icon name="credit-card" size={15} className="text-lime-deep" /> Pay bill
      </a>
      <Button href="/locations/" size="sm" className={RENT}>
        Find a unit <Icon name="arrow-right" size={16} />
      </Button>
      {/* header.js swaps the icon for an X, and the label for "Close menu", while the menu is open. */}
      <button type="button" className={MENU_BUTTON} aria-expanded="false" aria-controls="mobile-menu" aria-haspopup="dialog" aria-label="Menu">
        <Icon name="menu" size={22} />
      </button>
    </div>
  )
}

//   brand         { name, phone, phoneHref, email, payUrl }
//   nav           [{ href, label, menu?: 'locations' | 'types' }]
//   locations     for the Locations panel and the phone menu
//   storageTypes  for the Storage Types panel
//   currentPath   address of the page being built, e.g. "/locations/escondido/"
//   phone         the number the header and the menu offer to call, when a page has its
//                 own: { number: '(760) 993-5550', label: 'Escondido yard' }
//                 (default: the company number, labelled "Call us")
export default function Header({ brand, nav, locations, storageTypes, currentPath = '/', phone }) {
  const call = { number: phone?.number || brand.phone, label: phone?.label || 'Call us' }
  return (
    <>
      <header className={HEADER}>
        <div className={BAR}>
          {/* The logo names itself "Greens Storage", matching what is written in it. */}
          <a href="/" className="brand">
            <Logo className={LOGO} />
          </a>
          <nav className="links relative ml-auto flex gap-0.5 max-[960px]:hidden" aria-label="Main">
            {/* Lime spotlight that glides to the hovered link and rests on the current page. */}
            <span className={GLIDE} aria-hidden="true"></span>
            {nav.map((item) => (
              <NavItem
                item={item}
                current={isCurrent(item.href, currentPath)}
                locations={locations}
                storageTypes={storageTypes}
                key={item.href}
              />
            ))}
          </nav>
          <Actions brand={brand} phone={call} />
          {/* Reading progress along the bottom edge. The bar cannot clip (its dropdowns
              hang below it), so the line gets its own rounded track. */}
          <span className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]" aria-hidden="true">
            <span className="bar-progress pointer-events-none absolute inset-x-0 bottom-0 h-[3px] origin-left scale-x-[var(--progress,0)] bg-[linear-gradient(90deg,var(--color-lime),var(--color-lime-hi))]"></span>
          </span>
        </div>
      </header>
      {/* The menu only names whose number it is when a page passed its own. */}
      <MobileMenu brand={brand} nav={nav} locations={locations} phone={{ number: call.number, label: phone?.label }} />
    </>
  )
}
