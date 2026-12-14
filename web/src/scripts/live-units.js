// The live unit list on a facility page (markup: LiveUnits in
// src/components/facility/UnitsSection.jsx). Reads the facility from Cubby's storefront,
// checks every price (src/lib/cubbyUnits.js) and draws one row per size open to rent:
// the size, what kind of space it is, the special on it (Cubby's name for it, in a green
// tag), the price to the cent with the fee under it, and
// Rent, which opens our checkout with that size in it. Everything Cubby sends is put on
// the page as text, never as markup.
import { adminFee } from '../data/brand.js'
import { cleanCubbyKey } from '../lib/cubby.js'
import { dollars, liveRows, rentHref } from '../lib/cubbyUnits.js'
import { button, cx } from '../lib/ui.js'
import { keyTag } from './key-tag.js'

const API = 'https://api.cubbystorage.com/sf'
// After this long with no answer, the visitor gets the phone number instead.
const WAIT_MS = 10000

// Size | special (when there is one) | price | Rent. On a phone: the size, the special
// under it, then the price and Rent.
const ROW =
  'live-row grid grid-cols-[minmax(0,1fr)_minmax(0,auto)_minmax(13rem,auto)_auto] items-center gap-x-8 gap-y-2 border-b border-line py-4 ' +
  'max-[760px]:grid-cols-[minmax(0,1fr)_auto] max-[760px]:items-start max-[760px]:gap-x-4'
// The special, in Cubby's own words, as a green tag a visitor sees while scanning the list.
const SPECIAL =
  'inline-flex max-w-[22rem] items-center gap-2 justify-self-end rounded-full bg-lime px-3.5 py-1.5 text-[13.5px] font-bold leading-[1.25] text-ink ' +
  'max-[760px]:col-span-2 max-[760px]:justify-self-start'
const SPECIAL_MARK = 'flex-none rounded-full bg-ink px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.04em] text-lime'
const SIZE = 'font-display text-[24px] font-extrabold leading-none tracking-[-0.03em] max-[760px]:text-[21px]'
const SMALL = 'text-[13.5px] text-slate'
const RENT = cx(button({ size: 'sm' }), 'justify-self-end max-[760px]:col-span-2 max-[760px]:justify-self-start')

function el(tag, className, text) {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text !== undefined) node.textContent = text
  return node
}

// The price column: a promotion's regular rent struck through, the price a month, how
// long a promotion lasts, and the fee. A size whose price could not be proved says the
// checkout shows it, and nothing else.
function priceTag(row, feeWords) {
  const tag = el('p', 'whitespace-nowrap text-right max-[760px]:text-left max-[760px]:col-start-1')
  if (!row.price) {
    tag.append(el('span', SMALL, 'Price shown at checkout'))
    return tag
  }
  const { rent, promo, months } = row.price
  if (promo !== null) {
    const was = el('s', 'mr-2 text-[15px] text-slate', dollars(rent))
    was.setAttribute('aria-label', `Regular rent ${dollars(rent)} a month`)
    tag.append(was)
  }
  tag.append(el('strong', 'font-display text-[22px] font-extrabold tracking-[-0.02em]', dollars(promo ?? rent)), el('span', SMALL, ' /mo'))
  if (promo !== null) tag.append(el('span', 'block pt-0.5 text-[13.5px] font-semibold text-lime-deep', `for ${months} ${months === 1 ? 'month' : 'months'}, then ${dollars(rent)}`))
  tag.append(el('span', 'block pt-1 text-[12.5px] leading-[1.35] text-slate', feeWords))
  return tag
}

// The middle of a row: the special on this size, or an empty cell that keeps the columns.
function specialTag(row) {
  if (!row.special) return el('span', 'max-[760px]:hidden')
  const tag = el('p', SPECIAL)
  tag.append(el('span', SPECIAL_MARK, 'Special'), el('span', '', row.special.name))
  return tag
}

function rowFor(row, { feeWords, phone, city }) {
  const item = el('li', ROW)
  item.dataset.unit = row.id
  const name = el('div', 'grid gap-1')
  name.append(el('p', SIZE, row.size), el('p', 'text-[15px] text-slate', row.detail))
  if (row.fewLeft) name.append(el('p', 'text-[13.5px] font-semibold text-lime-deep', 'Only a few left'))
  const action = row.rentable ? el('a', cx(RENT, 'gap-2')) : el('a', cx(button({ variant: 'ghost', size: 'sm' }), RENT), 'Call to rent')
  if (row.rentable) action.append(keyTag(), 'Rent')
  action.href = row.rentable ? rentHref(row.id) : `tel:${phone.replace(/[^\d+]/g, '')}`
  action.setAttribute('aria-label', `${row.rentable ? 'Rent' : 'Call to rent'} a ${row.size} ${row.parking ? 'space' : 'unit'} in ${city}`)
  item.append(name, specialTag(row), priceTag(row, feeWords), action)
  return item
}

function listFor(title, note, rows, context) {
  const block = el('div', 'grid')
  const head = el('div', 'flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 pb-3')
  head.append(el('h3', 'text-h-sm', title), el('p', cx(SMALL, 'max-w-[60ch]'), note))
  const list = el('ul', 'border-t border-ink/70')
  list.append(...rows.map((row) => rowFor(row, context)))
  block.append(head, list)
  return block
}

async function load(box) {
  const listBox = box.querySelector('[data-live-list]')
  const failed = box.querySelector('[data-live-failed]')
  const fail = () => {
    listBox.hidden = true
    listBox.setAttribute('aria-busy', 'false')
    failed.hidden = false
  }
  const key = cleanCubbyKey(import.meta.env.PUBLIC_CUBBY_KEY)
  const fee = Number(box.dataset.fee)
  if (!key || !Number.isInteger(fee)) return fail()
  const stop = new AbortController()
  const timer = setTimeout(() => stop.abort(), WAIT_MS)
  try {
    const response = await fetch(`${API}/facilities/${encodeURIComponent(box.dataset.facility)}`, {
      headers: { Authorization: `Bearer ${key}` },
      signal: stop.signal,
    })
    if (!response.ok) return fail()
    const { units, spaces } = liveRows(await response.json(), fee)
    if (units.length + spaces.length === 0) return fail()
    const city = box.closest('section')?.querySelector('h2')?.textContent.replace(/^Sizes and prices in /, '') || ''
    const context = { feeWords: `+ ${adminFee}`, phone: box.dataset.phone || '', city }
    const lists = [
      units.length && listFor('Storage units', 'Width × depth in feet. Sizes are approximate.', units, context),
      spaces.length && listFor('RV, boat and vehicle parking', 'By the longest vehicle a space takes, bumper to hitch.', spaces, context),
    ].filter(Boolean)
    if (box.dataset.lead === 'parking') lists.reverse()
    listBox.replaceChildren(...lists)
    listBox.setAttribute('aria-busy', 'false')
  } catch {
    fail()
  } finally {
    clearTimeout(timer)
  }
}

document.querySelectorAll('[data-live-units]').forEach(load)
