import { tel } from '../lib/site.js'
import { cx } from '../lib/ui.js'
import Icon from './Icon.jsx'

// Shared by both halves of the bar.
const HALF = 'inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full px-3 text-[15px] font-bold whitespace-nowrap'
const CALL = cx(HALF, 'border border-ink text-ink')

// "Call" on a page that is not about one facility: it opens a short list of the stores, each
// with its own number, instead of ringing the head office. A <details>, so it opens
// with a tap or the keyboard and needs no script; the list sits just above the bar.
// header.js closes it on a tap elsewhere, on Escape and when the page scrolls.
function CallList({ facilities, phone }) {
  return (
    <details className="call-list group relative flex-1">
      <summary className={cx(CALL, 'w-full cursor-pointer list-none [&::-webkit-details-marker]:hidden')}>
        <Icon name="phone" size={17} /> Call
      </summary>
      <div className="absolute bottom-[calc(100%_+_14px)] left-0 w-[calc(100vw_-_24px)] rounded-card border border-line bg-white p-2 shadow-[0_-12px_40px_rgba(18,20,24,0.18)]">
        <p className="px-3 pb-1 pt-2 text-[13.5px] font-bold text-slate">Call a store</p>
        <ul>
          {facilities.map((facility) => (
            <li key={facility.slug}>
              <a href={tel(facility.phone)} className="flex min-h-12 items-center justify-between gap-4 rounded-[14px] px-3 active:bg-paper">
                <strong className="font-display text-[16px]">{facility.city}</strong>
                <span className="text-[15px] text-slate">{facility.phone}</span>
              </a>
            </li>
          ))}
          <li className="border-t border-line">
            <a href={tel(phone)} className="flex min-h-12 items-center justify-between gap-4 rounded-[14px] px-3 active:bg-paper">
              <span className="text-[15px]">Not sure which? Main line</span>
              <span className="text-[15px] text-slate">{phone}</span>
            </a>
          </li>
        </ul>
      </div>
    </details>
  )
}

// The bar fixed to the bottom of a phone screen: Call, and the next step (Find storage,
// or the sizes and prices on a location's page). Phones only; computers have both in
// the header. It sits under the phone menu (z-70) and above the page.
// src/scripts/header.js adds "is-typing" while a text box has focus (the keyboard is
// up) to slide it away.
// When the page has its own button for the same thing on screen (marked data-bar-twin:
// the home page's Find storage, a facility's See sizes and prices), the bar leaves its
// green half out until that button has scrolled away, so the two never show together
// (header.js; action.twin says the page has one, so the bar starts without it).
//   phone   the number to call, as shown
//   action  { label, href, icon, external, twin }, or null for Call alone (checkout and
//           bill pay, where the visitor is already doing the one thing)
//   facilities   [{ slug, city, phone }]: when given, Call opens this list. Leave it out on
//           a facility's own page, where Call rings that facility
export default function PhoneBar({ phone, action, facilities }) {
  return (
    <>
      <div
        className={cx(
          'phone-bar fixed inset-x-0 bottom-0 z-[60] hidden gap-2 border-t border-line bg-white px-3 pt-2',
          'pb-[max(8px,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(18,20,24,0.08)]',
          '[transition:translate_0.3s_var(--ease-brand)] [&.is-typing]:translate-y-full max-[760px]:flex',
        )}
        role="region"
        aria-label="Call or find a unit"
      >
        {facilities?.length ? (
          <CallList facilities={facilities} phone={phone} />
        ) : (
          <a href={tel(phone)} className={CALL}>
            <Icon name="phone" size={17} /> Call
          </a>
        )}
        {action && (
          <a
            href={action.href}
            className={cx(HALF, 'bg-lime text-ink [&.is-twin]:hidden', action.twin && 'is-twin')}
            data-bar-action=""
            data-twin={action.twin ? '' : undefined}
            {...(action.external ? { target: '_blank', rel: 'noreferrer' } : {})}
          >
            {/* An arrow reads after the words, like the site's other buttons; any other icon leads. */}
            {action.icon && action.icon !== 'arrow-right' && <Icon name={action.icon} size={17} />} {action.label}
            {action.icon === 'arrow-right' && <Icon name="arrow-right" size={17} />}
          </a>
        )}
      </div>
      {/* Room under the footer so the bar never covers its last line. */}
      <div className="hidden h-[calc(68px_+_env(safe-area-inset-bottom))] max-[760px]:block" aria-hidden="true"></div>
    </>
  )
}
