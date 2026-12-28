import { MAX_NOTE_LENGTH, SUBJECTS } from '../../lib/contactMessage.js'
import { money } from '../../lib/inventory.js'
import { groupOption } from '../../lib/priceLines.js'
import { tel } from '../../lib/site.js'
import { cx, section, wrap } from '../../lib/ui.js'
import Button from '../Button.jsx'
import FeeNote from '../FeeNote.jsx'
import SendLock from '../SendLock.jsx'

// Longest value each field may hold; src/scripts/facility-page.js checks against the same numbers.
const MAX_LENGTH = { name: 100, email: 254, phone: 40, note: MAX_NOTE_LENGTH }
const SUBJECT = SUBJECTS.space
// What the visitor is after. The first is picked to begin with.
const WANTS = ['Rent a space', 'Tour the facility', 'Ask a question']

const LABEL = 'text-[14px] font-bold'
const HINT = 'font-normal text-slate'
// The same field look as the contact form.
const CONTROL =
  'w-full rounded-[14px] border border-line bg-paper px-3.5 py-[11px] text-[16px] outline-none ' +
  '[transition:border-color_0.3s,box-shadow_0.3s,background-color_0.3s] ' +
  'focus:border-lime-deep focus:bg-white focus:shadow-[0_0_0_4px_rgba(144,201,0,0.28)] ' +
  'aria-[invalid=true]:border-[#b3261e]'
const ERROR = 'text-[14px] font-semibold text-[#b3261e]'
const CARD =
  'grid grid-cols-[minmax(0,1.5fr)_minmax(0,0.75fr)] items-start gap-x-[clamp(24px,3.5vw,56px)] gap-y-7 rounded-card border border-line bg-white p-[clamp(20px,3vw,40px)] ' +
  'max-[900px]:grid-cols-1'
// "Rent a space", "Tour the facility", "Ask a question" as pills; the picked one in green.
const WANT =
  'inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-line bg-white px-4 text-[15px] ' +
  'has-[:checked]:border-lime-deep has-[:checked]:bg-lime-wash has-[:checked]:font-semibold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-lime-deep'

function Field({ name, label, hint, error, children }) {
  return (
    <div className="grid w-full gap-1.5">
      <label htmlFor={`request-${name}`} className={LABEL}>
        {label} {hint && <span className={HINT}>{hint}</span>}
      </label>
      {children}
      {error && (
        <p className={ERROR} id={`request-${name}-error`} data-error-for={name} hidden>
          {error}
        </p>
      )}
    </div>
  )
}

// The facility's size groups, as the choices of the "What do you need?" list:
// "Small unit, 5×5 to 5×10 (from $79 a month)". A facility that is mainly parking lists
// parking first, like its price list. With a Cubby key the prices are today's, added by
// src/scripts/live-prices.js; a group with nothing open to rent stays, with no price, so
// someone can still ask about it (Pranshu, 12/28/2026).
function SizeOptions({ stock, live }) {
  const options = (groups) =>
    groups.map((g) => (
      <option value={g.id} data-live-label={live ? g.option : undefined} key={g.id}>
        {groupOption(g.option, live ? null : money(g.from))}
      </option>
    ))
  const units = stock.unitGroups.length > 0 && <optgroup label="Storage units">{options(stock.unitGroups)}</optgroup>
  const spaces = stock.spaceGroups.length > 0 && <optgroup label="Vehicle parking">{options(stock.spaceGroups)}</optgroup>
  return (
    <>
      <option value="">Not sure yet</option>
      {stock.vehicleLed ? spaces : units}
      {stock.vehicleLed ? units : spaces}
    </>
  )
}

// What happens after the form is sent. Only things that are true today. A facility that
// takes vehicles also asks for the vehicle's papers, as the FAQ does.
//   hasVehicles  the facility has vehicle parking or enclosed garages
function Next({ location: l, hasVehicles }) {
  const bring = hasVehicles
    ? ['Bring your ID and vehicle papers', 'A driver’s license, state ID or passport. For vehicle storage, also the vehicle’s current registration and proof of insurance. Leases are month-to-month.']
    : ['Bring a government ID', 'A driver’s license, state ID or passport. Leases are month-to-month.']
  const steps = [
    [l.desk.callsBack, `${l.desk.when}, to confirm what is open in ${l.city} and the price for your move-in date.`],
    bring,
    ['Get your gate code', `It works ${l.access.replace('Daily ', 'daily, ')}.`],
  ]
  return (
    <ol className="grid content-start gap-3">
      {steps.map(([title, body], i) => (
        <li className="grid grid-cols-[auto_1fr] gap-x-3" key={title}>
          <span className="grid size-6 place-items-center rounded-full bg-white font-display text-[13px] font-bold text-lime-deep" aria-hidden="true">
            {i + 1}
          </span>
          <p className="text-[14.5px] leading-[1.45]">
            <strong className="block font-display">{title}</strong>
            <span className="text-slate">{body}</span>
          </p>
        </li>
      ))}
    </ol>
  )
}

// "Check availability": a short form that reaches this facility's office, with the size
// group picked from a row of the price list. It asks what the visitor is after (to rent,
// to look round, or a question), so the office knows how to answer. src/scripts/facility-page.js checks and sends it. Without the
// script, or without a mail endpoint, it opens the visitor's own mail app with the
// request written out.
//   stock     the facility's sizes (src/lib/inventory.js)
//   live      the site has a Cubby key, so its prices come from Cubby
//   brand     company email, for the mail-app fallback
//   endpoint  address the script sends to; empty means "open the mail app instead"
//   checkKey  the spam check's site key (delivery in src/lib/contactMessage.js)
export default function RequestForm({ location: l, stock, live, brand, endpoint, checkKey }) {
  return (
    <section className={cx(section, 'scroll-mt-[var(--spacing-header)]')} id="request">
      <div className={wrap}>
      {/* One card: the form on the left, what happens next in a small panel on the right. */}
      <div className={CARD}>
        <div className="grid content-start gap-4" data-request-card="">
          <h2 className="text-h-md">Check availability in {l.city}</h2>
          <p className="max-w-[56ch] text-slate">
            Tell us what you need and when. {l.desk.willCall} with what is open and the price. No payment, no obligation.
          </p>
          <div data-request-status="" role="status" aria-live="polite"></div>
          <form
            method="post"
            action={`mailto:${brand.email}?subject=${encodeURIComponent(`${SUBJECT} · ${l.city}`)}`}
            encType="text/plain"
            noValidate
            className="request-form grid justify-items-start gap-4"
            data-endpoint={endpoint}
            data-check-key={checkKey}
            data-email={brand.email}
            data-subject={SUBJECT}
            data-city={l.city}
            data-phone={l.phone}
            data-max-lengths={JSON.stringify(MAX_LENGTH)}
          >
            {/* Honeypot: people never see this field, bots fill it in. */}
            <label className="sr-only" aria-hidden="true">
              Leave this field empty <input type="text" name="gs_hp" tabIndex={-1} autoComplete="off" />
            </label>
            <fieldset className="grid w-full gap-1.5">
              <legend className={cx(LABEL, 'mb-1.5')}>What would you like to do?</legend>
              <div className="flex flex-wrap gap-2">
                {WANTS.map((want, i) => (
                  <label className={WANT} key={want}>
                    <input type="radio" name="want" value={want} defaultChecked={i === 0} className="size-[18px] accent-lime-deep" />
                    {want}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="grid w-full grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-4 max-[560px]:grid-cols-1">
              <Field name="size" label="What do you need?">
                <select id="request-size" name="size" className={cx(CONTROL, 'h-12')} aria-describedby="request-size-fee" data-live-options={live ? l.slug : undefined}>
                  <SizeOptions stock={stock} live={live} />
                </select>
              </Field>
              <Field name="date" label="Move-in date" hint="(optional)" error="Pick today or a later date.">
                {/* appearance-none: an iPhone's own date field ignores our width and height, and ran off the card. */}
                <input id="request-date" name="date" type="date" aria-describedby="request-date-error" className={cx(CONTROL, 'h-12 min-w-0 appearance-none py-0 [&::-webkit-date-and-time-value]:text-left')} />
              </Field>
              {/* A choice in a list cannot carry a second line, so the fee goes under the row. */}
              <FeeNote id="request-size-fee" className="col-span-full -mt-2" />
            </div>
            <div className="grid w-full grid-cols-3 gap-4 max-[760px]:grid-cols-1">
              <Field name="name" label="Name" error="Enter your name.">
                <input id="request-name" required name="name" autoComplete="name" maxLength={MAX_LENGTH.name} className={CONTROL} aria-describedby="request-name-error" />
              </Field>
              <Field name="phone" label="Phone" error="Enter a phone number we can call.">
                <input id="request-phone" required name="phone" type="tel" autoComplete="tel" inputMode="tel" maxLength={MAX_LENGTH.phone} className={CONTROL} aria-describedby="request-phone-error" />
              </Field>
              <Field name="email" label="Email" error="Enter an email address, like name@example.com.">
                <input id="request-email" required name="email" type="email" autoComplete="email" maxLength={MAX_LENGTH.email} className={CONTROL} aria-describedby="request-email-error" />
              </Field>
            </div>
            <Field name="note" label="Anything we should know?" hint="(optional)">
              <textarea id="request-note" rows={2} name="note" maxLength={MAX_LENGTH.note} className={cx(CONTROL, 'resize-y')} placeholder="For a vehicle: what it is and how long, bumper to hitch."></textarea>
            </Field>
            <div className="empty:hidden" data-human-check=""></div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <Button type="submit" data-send="">
                <SendLock /> <span data-send-label="">Send request</span>
              </Button>
              <p className="text-[14.5px] text-slate">No payment, no obligation.</p>
            </div>
          </form>
          <p className="sr-only" role="status" data-check-note=""></p>
          {/* Results, copied into the live region above by src/scripts/facility-page.js. */}
          <template data-request-message="sent">
            <div className="rounded-[14px] bg-lime-wash p-5" tabIndex={-1} data-request-focus="">
              <p className="font-display text-[19px] font-bold">Request sent.</p>
              <p className="text-slate">
                {l.desk.willCall} {l.desk.when.toLowerCase()}. In a hurry? Call <a href={tel(l.phone)} className="font-semibold text-ink underline">{l.phone}</a>.
              </p>
            </div>
          </template>
          <template data-request-message="mail">
            <p className="rounded-[14px] bg-lime-wash p-4 text-[15.5px]">
              Your mail app should have opened with the request written out. Press send there to reach us. Nothing opened? Call{' '}
              <a href={tel(l.phone)} className="font-semibold underline">{l.phone}</a>.
            </p>
          </template>
          <template data-request-message="busy">
            <p className="rounded-[14px] bg-paper-2 p-4 text-[15.5px]">
              We are getting a lot of requests right now and this one was not sent. Please try again in a minute or call{' '}
              <a href={tel(l.phone)} className="font-semibold underline">{l.phone}</a>.
            </p>
          </template>
          <template data-request-message="failed">
            <p className="rounded-[14px] bg-paper-2 p-4 text-[15.5px]">
              That did not go through, so {l.desk.notReceived}. Please try again or call{' '}
              <a href={tel(l.phone)} className="font-semibold underline">{l.phone}</a>.
            </p>
          </template>
        </div>
        <div className="grid content-start gap-4 rounded-card bg-lime-wash p-[clamp(18px,2vw,26px)] min-[901px]:sticky min-[901px]:top-[calc(var(--spacing-header)_+_24px)]">
          <h2 className="text-[19px] font-bold">What happens next</h2>
          <Next location={l} hasVehicles={stock.hasVehicles} />
          <p className="border-t border-lime/30 pt-3 text-[14.5px]">
            Rather talk to someone?{' '}
            <a href={tel(l.phone)} className="font-semibold text-lime-deep underline-offset-4 hover:underline">
              {l.desk.callAt} {l.phone}
            </a>
            .
          </p>
        </div>
      </div>
      </div>
    </section>
  )
}
