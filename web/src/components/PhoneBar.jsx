import { cx } from '../lib/ui.js'
import Icon from './Icon.jsx'

// Shared by both halves of the bar.
const HALF = 'inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full px-3 text-[15px] font-bold whitespace-nowrap'

// The bar fixed to the bottom of a phone screen: Call, and the next step (Find a unit,
// or Directions on a location's page). Phones only; computers have both in the header.
// It sits under the phone menu (z-70) and above the page. src/scripts/header.js adds
// "is-typing" while a text box has focus (the keyboard is up) to slide it away.
//   phone   the number to call, as shown
//   action  { label, href, icon, external }
export default function PhoneBar({ phone, action }) {
  return (
    <>
      <div
        className={cx(
          'phone-bar fixed inset-x-0 bottom-0 z-[60] hidden gap-2 border-t border-line bg-white/95 px-3 pt-2 backdrop-blur',
          'pb-[max(8px,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(18,20,24,0.08)]',
          '[transition:translate_0.3s_var(--ease-brand)] [&.is-typing]:translate-y-full max-[760px]:flex',
        )}
        role="region"
        aria-label="Call or find a unit"
      >
        <a href={`tel:${phone.replace(/\D/g, '')}`} className={cx(HALF, 'border border-ink text-ink')}>
          <Icon name="phone" size={17} /> Call
        </a>
        <a
          href={action.href}
          className={cx(HALF, 'bg-lime text-ink')}
          {...(action.external ? { target: '_blank', rel: 'noreferrer' } : {})}
        >
          {/* An arrow reads after the words, like the site's other buttons; any other icon leads. */}
          {action.icon && action.icon !== 'arrow-right' && <Icon name={action.icon} size={17} />} {action.label}
          {action.icon === 'arrow-right' && <Icon name="arrow-right" size={17} />}
        </a>
      </div>
      {/* Room under the footer so the bar never covers its last line. */}
      <div className="hidden h-[calc(68px_+_env(safe-area-inset-bottom))] max-[760px]:block" aria-hidden="true"></div>
    </>
  )
}
