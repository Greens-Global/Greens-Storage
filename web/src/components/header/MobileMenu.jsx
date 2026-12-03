import { cx } from '../../lib/ui.js'
import Button from '../Button.jsx'
import Icon from '../Icon.jsx'

// Full-screen menu for phones and tablets, drawn as a roll-up door that comes down
// over the page. src/scripts/header.js removes "hidden" and adds "is-open" when the
// menu button is pressed; the group-[.is-open] classes below style the open state.

const HOME = { href: '/', label: 'Home' }

// Closed, the panel is clipped away to its top edge; open, the clip rolls down.
const PANEL = cx(
  'mobile-menu slats group fixed inset-0 z-[70] flex flex-col justify-between overflow-y-auto px-gutter pb-8 pt-[110px] text-ink',
  '[clip-path:inset(0_0_100%_0)] transition-[clip-path] duration-[600ms] ease-[cubic-bezier(0.7,0,0.2,1)] [&.is-open]:[clip-path:inset(0_0_0%_0)]',
)
// Each link rises into place a little after the one above it (--i is its position).
const ITEM = cx(
  'translate-y-10 opacity-0 transition-[opacity,translate] duration-[600ms] ease-brand delay-[calc(0.25s_+_var(--i,0)_*_0.05s)]',
  'group-[.is-open]:translate-y-0 group-[.is-open]:opacity-100',
)
const ITEM_LINK = 'block font-display text-[clamp(34px,9vw,56px)] font-extrabold leading-[1.15] active:text-lime-deep'
const CITY_PILL = 'rounded-full border border-line bg-white px-3 py-1.5 text-[14px]'

export default function MobileMenu({ brand, nav, locations }) {
  return (
    <div className={PANEL} id="mobile-menu" hidden>
      <ul>
        {[HOME, ...nav].map((item, i) => (
          <li className={ITEM} style={{ '--i': i }} key={item.href}>
            <a href={item.href} className={ITEM_LINK}>
              {item.label}
            </a>
          </li>
        ))}
      </ul>
      <div className="mt-8 grid gap-3">
        <div className="mb-2 flex flex-wrap gap-2">
          {locations.map((l) => (
            <a href={l.url} className={CITY_PILL} key={l.slug}>
              {l.city}
            </a>
          ))}
        </div>
        <Button href={brand.phoneHref} className="justify-center">
          <Icon name="phone" size={18} /> {brand.phone}
        </Button>
        <Button href={brand.payUrl} variant="ghost" className="justify-center" target="_blank" rel="noreferrer">
          Pay bill online <Icon name="arrow-up-right" size={18} />
        </Button>
      </div>
    </div>
  )
}
