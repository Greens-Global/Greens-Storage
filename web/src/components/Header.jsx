import '../styles/header.css'
import { tel } from '../lib/site.js'
import { button, cx } from '../lib/ui.js'
import Icon from './Icon.jsx'
import Logo from './Logo.jsx'
import MobileMenu from './header/MobileMenu.jsx'
import NavMenu, { hasNavMenu } from './header/NavMenu.jsx'

// Site header: a floating white pill with the logo, the nav (two links open a dropdown
// panel), the phone and "Pay bill". Pay bill is the one button in the bar, at its right
// end at every width: it is what a customer who already rents comes to the site for
// (12/17/2026). Someone looking for storage starts from "Find Storage", the first nav
// link, or from the search on the page. On laptops (1280px and under) a menu button
// appears: it opens the full-screen menu, which always has the phone and Pay bill. At
// 960px and under the nav itself gives way to that menu.
//
// Once the page scrolls, the bar gives way to a small pill at the top right: Pay bill and
// the menu button (three lines), at every width and on every page. It stays there for the
// whole page, so both are always one tap away and the page keeps the rest of the screen
// (12/24/2026). The logo never shrinks: it is there at its full size, or not at all. The
// small pill's own layout is in src/styles/header.css.
//
// src/scripts/header.js drives it by class name. It adds "is-compact" once the page has
// scrolled, moves the "nav-glide" under the hovered link, and toggles "open" and "closed"
// on a "has-menu" item. Those names, and "bar", "brand", "links", "nav-item", "nav-link",
// "active", "nav-caret", "header-actions", "header-phone" and "menu-btn", must stay on
// their elements.

const HEADER = cx(
  'site-header group pointer-events-none fixed inset-x-0 top-[calc(12px_+_var(--fee-bar,0px))] z-[80] px-[max(10px,calc(var(--spacing-gutter)_-_20px))]',
  '[&.is-compact]:top-2',
)
// Near-opaque white, not a blur: the header is fixed, so a blur behind it would be worked
// out again on every scroll frame.
const BAR = cx(
  'bar pointer-events-auto relative flex h-[72px] items-center gap-5 rounded-full border border-line bg-white/[0.97] pl-6 pr-2.5 text-ink max-[1280px]:gap-3 max-[960px]:h-16 max-[359px]:pl-4',
  'shadow-[0_6px_20px_rgba(18,20,24,0.08)]',
)
// A block, so the bar's flex centering puts it exactly in the middle. Drawn inline on a
// text baseline it sat about 4px high: a line of text keeps room under its baseline.
// Between 960px and 1100px the bar holds the whole nav in very little room: there the
// logo is a smaller size, the links sit closer and Pay bill drops its icon (the classes
// that start "max-[1100px]:min-[960px]:").
const LOGO = 'logo block h-[42px] w-auto max-[1100px]:min-[960px]:h-[38px]'

// Position, width and fade of the spotlight are in header.css (header.js sets them).
const GLIDE = 'nav-glide pointer-events-none absolute left-0 top-1/2 h-10 rounded-full bg-lime-wash shadow-[inset_0_0_0_1px_rgba(74,117,24,0.2)]'
const NAV_LINK =
  'nav-link relative z-[1] whitespace-nowrap rounded-full py-2.5 text-[15px] transition-colors duration-200 max-[1100px]:text-[14px]'
// The links sit closer together once the bar is narrower than a large desktop's.
const NAV_LINK_PADDING = 'px-3.5 max-[1400px]:px-2 max-[1100px]:min-[960px]:px-1.5'
// Next to a chevron the link gives up its right padding, at every width.
const NAV_LINK_PADDING_MENU = 'pl-3.5 pr-1 max-[1400px]:pl-2 max-[1100px]:min-[960px]:pl-1.5'
const NAV_LINK_IDLE = 'font-semibold text-slate hover:text-ink focus-visible:text-ink'
// Current page: dark text (the glide also rests here).
const NAV_LINK_CURRENT = 'active font-semibold text-ink'
// "Find Storage": always dark and a step bolder, behind a search icon (on screens with
// room for it), so it reads as the thing to do rather than one more page.
const NAV_LINK_CTA = 'inline-flex items-center gap-1.5 font-bold text-ink'
// The chevron is what a touch screen taps to open a panel, so an invisible pad around
// it (the ::before) makes the target 44px tall and a little wider than the icon.
const CARET = cx(
  'nav-caret relative z-[1] mr-1.5 grid h-8 w-[26px] place-items-center rounded-full text-slate transition-colors duration-300 max-[1280px]:mr-0.5',
  'group-hover/item:text-ink group-[.open]/item:text-ink',
  "before:absolute before:-inset-y-1.5 before:-right-1.5 before:left-0 before:content-['']",
)
const CARET_ICON = 'transition-transform duration-[350ms] ease-brand group-hover/item:rotate-180 group-[.open]/item:rotate-180'

// The extras drop out before anything wraps: "Call Now!" under 1400px, and the phone
// under 1280px, where the menu button takes its place (its menu has the phone).
const ACTIONS =
  'header-actions flex items-center gap-3 border-l border-line pl-[18px] max-[1280px]:gap-2 max-[1280px]:pl-3 max-[960px]:ml-auto max-[960px]:border-l-0 max-[960px]:pl-0'
const PHONE = 'header-phone group/phone inline-flex items-center gap-2.5 whitespace-nowrap text-[15px] font-bold text-ink max-[1280px]:hidden'
const PHONE_ICON = 'grid size-9 flex-none place-items-center rounded-full bg-lime text-ink'
const CALL_US = 'text-[12px] font-semibold text-slate max-[1400px]:hidden'
// Pay bill: the pale green of the nav highlight with a green edge, so it stands out
// from the white bar without shouting like the solid lime buttons on the page. It turns
// solid lime under the pointer. min-h-11: the small button is 42px tall, two short of a
// comfortable tap.
const PAY = cx(button({ variant: 'soft', size: 'sm' }), 'pay-btn min-h-11')
const MENU_BUTTON = 'menu-btn hidden size-11 flex-none items-center justify-center rounded-full bg-lime-wash text-ink max-[1280px]:inline-flex'

const withSlash = (path) => (path.endsWith('/') ? path : `${path}/`)
// A link is current on its own page and on every page under it; the home link never is.
// A facility's page (/facility/...) is under Locations in the menu.
const isCurrent = (href, currentPath) => {
  const path = withSlash(currentPath).replace(/^\/facility\//, '/locations/')
  return href !== '/' && path.startsWith(withSlash(href))
}

function NavItem({ item, current, locations, storageTypes }) {
  const hasMenu = hasNavMenu(item.menu)
  const menuId = hasMenu ? `nav-menu-${item.menu}` : undefined
  const linkClass = cx(
    NAV_LINK,
    hasMenu ? NAV_LINK_PADDING_MENU : NAV_LINK_PADDING,
    item.cta ? NAV_LINK_CTA : current ? NAV_LINK_CURRENT : NAV_LINK_IDLE,
  )
  return (
    <div className={cx('nav-item group/item flex items-center', hasMenu && 'has-menu')}>
      <a href={item.href} className={linkClass} aria-current={current ? 'page' : undefined}>
        {item.cta && <Icon name="search" size={15} className="text-lime-deep max-[1280px]:hidden" />}
        {item.label}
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
      <a href={brand.payPath} className={PAY}>
        {/* Left out on the smallest phones (under 360px), where the logo, Pay bill and the menu button only fit in the bar without it. */}
        <Icon name="credit-card" size={16} className="max-[1100px]:min-[960px]:hidden max-[359px]:hidden" /> Pay bill
      </a>
      {/* header.js swaps the icon for an X, and the label for "Close menu", while the menu is open. */}
      <button type="button" className={MENU_BUTTON} aria-expanded="false" aria-controls="mobile-menu" aria-haspopup="dialog" aria-label="Menu">
        <Icon name="menu" size={22} />
      </button>
    </div>
  )
}

//   brand         { name, phone, phoneHref, email, payUrl, payPath }
//   nav           [{ href, label, menu?: 'locations' | 'types', cta?: true }]
//   locations     for the Locations panel and the phone menu
//   storageTypes  for the Storage Types panel
//   currentPath   address of the page being built, e.g. "/facility/greens-storage-escondido"
//   phone         the number the header and the menu offer to call, when a page has its
//                 own: { number: '(760) 993-5550', label: 'Escondido facility' }
//                 (default: the company number, labelled "Call Now!")
export default function Header({ brand, nav, locations, storageTypes, currentPath = '/', phone }) {
  const call = { number: phone?.number || brand.phone, label: phone?.label || 'Call Now!' }
  return (
    <>
      <header className={HEADER}>
        <div className={BAR}>
          {/* The logo names itself "Greens Storage", matching what is written in it. */}
          <a href="/" className="brand">
            <Logo className={LOGO} />
          </a>
          <nav className="links relative ml-auto flex gap-0.5 max-[960px]:hidden" aria-label="Main">
            {/* Pale highlight that moves to the hovered link and rests on the current page. */}
            <span className={GLIDE} aria-hidden="true"></span>
            {nav.map((item) => (
              <NavItem
                item={item}
                current={!item.cta && isCurrent(item.href, currentPath)}
                locations={locations}
                storageTypes={storageTypes}
                key={item.label}
              />
            ))}
          </nav>
          <Actions brand={brand} phone={call} />
        </div>
      </header>
      {/* The menu only names whose number it is when a page passed its own. */}
      <MobileMenu brand={brand} nav={nav} locations={locations} phone={{ number: call.number, label: phone?.label }} />
    </>
  )
}
