// The live unit list on a facility page (markup: LiveUnits in
// src/components/facility/UnitsSection.jsx). Reads the facility from Cubby's storefront,
// checks every price (src/lib/cubbyUnits.js) and draws one row per size open to rent:
// a drawing of it to scale, the size, what kind of space it is, the special on it (Cubby's name for it, in a green
// tag), the price to the cent with the fee under it, and Rent, which opens our checkout
// with that size in it, with "Only 2 left!" over it when Cubby says a size is nearly gone.
// An enclosed garage (src/data/inventory.js) is listed under parking too. Everything Cubby
// sends is put on the page as text, never as markup.
import { adminFee } from '../data/brand.js'
import { cleanCubbyKey } from '../lib/cubby.js'
import { dollars, liveRows, rentHref, withGarages } from '../lib/cubbyUnits.js'
import { looksOf, sizeIcon } from '../lib/sizeIcon.js'
import { button, cx } from '../lib/ui.js'
import { offerNodes } from '../lib/offer.js'
import { keepPlace } from './keep-place.js'
import { rentArrow } from './rent-arrow.js'

const API = 'https://api.cubbystorage.com/sf'
// After this long with no answer, the visitor gets the phone number instead.
const WAIT_MS = 10000

// Drawing and size | the special and what the space has | price | Rent: nothing floats
// alone at either edge. The row under the pointer turns white, a little past the text on
// each side, so the eye can follow it across to its price and Rent. On a phone or a tablet, two columns:
// the size and what it has on the left, the price and Rent on the right (Neil, 12/23/2026).
// That layout is in src/styles/facility.css, by the row-... names here.
const ROW =
  'live-row [&.is-wanted]:bg-lime-wash [&.is-wanted]:shadow-[0_0_0_10px_var(--color-lime-wash)] grid grid-cols-[minmax(0,clamp(15rem,24vw,21rem))_minmax(0,1fr)_auto_auto] items-center gap-x-8 gap-y-2 border-b border-line py-4 ' +
  'transition-[background-color,box-shadow] duration-150 hover:bg-white hover:shadow-[-16px_0_0_#fff,16px_0_0_#fff]'
// The middle of a row: the special, then everything Cubby lists about the space.
const ABOUT = 'row-about grid content-center justify-items-start gap-2'
// The special, in Cubby's own words, as a green tag a visitor sees while scanning the list:
// as wide as its words, on one line on a wide screen. On a phone or a tablet it is
// the top of a box around the whole size, with the discount leading (src/lib/offer.js).
const SPECIAL =
  'row-special inline-flex w-fit max-w-[22rem] items-center gap-2 rounded-full bg-lime px-3.5 py-1.5 text-[13.5px] font-bold leading-[1.25] text-ink ' +
  'min-[1100px]:max-w-none min-[1100px]:whitespace-nowrap'
// What the space has, as Cubby lists it: a ticked list that fills the row's middle in as
// many columns as fit.
// (About 156px a column: three or four beside the price on a wide screen; one list on a phone.)
const FEATURES = 'row-features group/feat grid w-full grid-cols-[repeat(auto-fill,minmax(9.75rem,1fr))] gap-x-4 gap-y-0.5 text-[13px] leading-[1.45] text-slate'
const FEATURE = 'flex items-start gap-1.5'
// On a phone a row shows PHONE_FEATURES of its features and a button for the rest;
// a computer shows them all.
const PHONE_FEATURES = 4
const FEATURE_LATER = 'max-[760px]:hidden max-[760px]:group-[.is-open]/feat:flex'
const MORE_FEATURES = 'row-more hidden min-h-11 items-center gap-1 text-[13.5px] font-bold text-lime-deep underline decoration-line underline-offset-[3px]'
const TICK = 'flex-none font-bold text-lime-deep'
// Cubby's own groupings of a facility's spaces, as filters above the lists: the same pill,
// class for class, as the filters on the locations page ("on" marks the one picked).
const FILTERS = 'flex flex-wrap gap-2'
const FILTER =
  'inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-[7px] text-[14px] font-semibold max-[760px]:min-h-11 ' +
  '[transition:border-color_0.15s,background-color_0.15s] hover:border-lime-deep ' +
  '[&.on]:border-ink [&.on]:bg-ink [&.on]:text-white [&.on]:hover:border-lime-deep'
// The x on the picked filter (aria-hidden: the button already says it is pressed).
const FILTER_X = 'hidden text-[17px] leading-none [.on>&]:inline'
const FILTERED = 'mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-[12px] bg-lime-wash py-2.5 pl-4 pr-2.5 text-[15px]'
const SHOW_ALL = button({ variant: 'ghost', size: 'sm' })
const SPECIAL_MARK = 'offer-mark flex-none rounded-full bg-ink px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.04em] text-lime'
// The size's own drawing at the left of its row, to scale (src/lib/sizeIcon.js): a little
// smaller on a phone and after the size, so every size starts at the left edge.
const NAME = 'row-name flex items-center gap-4'
const ICON = 'row-icon h-[72px] w-24 flex-none'
const DETAIL = 'row-detail text-[15px] text-slate'
const SIZE = 'font-display text-[24px] font-extrabold leading-none tracking-[-0.03em] max-[760px]:text-[21px]'
const SMALL = 'text-[13.5px] text-slate'
// Rent, with "Only 2 left!" over it when a size is nearly gone: where the eye already is.
const ACTION = 'row-action grid justify-items-end gap-1.5 justify-self-end'
// On a phone the price and Rent are one column, Rent at the foot of it; on a computer each is
// a column of the row.
const MONEY = 'row-money contents'
const FEW_LEFT = 'rounded-full bg-alert px-2.5 py-0.5 text-[12px] font-bold leading-[1.4] text-white'
const RENT = button({ size: 'sm' })

function el(tag, className, text) {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text !== undefined) node.textContent = text
  return node
}

// The drawing of a row's unit or space, built as SVG nodes from the shapes sizeIcon works
// out. It is decoration: the size is said in words beside it.
function iconFor(row) {
  const icon = sizeIcon({ width: row.width, depth: row.depth, parking: row.parking, garage: row.garage === true, ...looksOf(row.detail) })
  if (!icon) return null
  const NS = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(NS, 'svg')
  svg.setAttribute('viewBox', `0 0 ${icon.width} ${icon.height}`)
  svg.setAttribute('aria-hidden', 'true')
  svg.setAttribute('class', ICON)
  for (const [tag, attrs] of icon.shapes) {
    const shape = document.createElementNS(NS, tag)
    Object.entries(attrs).forEach(([k, v]) => shape.setAttribute(k, v))
    svg.append(shape)
  }
  return svg
}

// The price column: a promotion's regular rent struck through, the price a month, how
// long a promotion lasts, and the fee. A size whose price could not be proved says the
// checkout shows it, and nothing else.
function priceTag(row, feeWords) {
  const tag = el('p', 'row-price whitespace-nowrap text-right')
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
  tag.append(el('strong', 'row-rent font-display text-[22px] font-extrabold tracking-[-0.02em]', dollars(promo ?? rent)), el('span', SMALL, ' /mo'))
  if (promo !== null) tag.append(el('span', 'block pt-0.5 text-[13.5px] font-semibold text-lime-deep row-then', `for ${months} ${months === 1 ? 'month' : 'months'}, then ${dollars(rent)}`))
  tag.append(el('span', 'block pt-1 text-[12.5px] leading-[1.35] text-slate', feeWords))
  // The first month with the fee, the figure people ask the office for.
  const first = el('span', 'block text-[12.5px] leading-[1.35] text-slate', 'First month ')
  first.append(el('strong', 'font-semibold text-ink', dollars(row.firstMonth)))
  tag.append(first)
  return tag
}

// Which features a phone shows first: what the size line above them does not already say
// ("Indoor, ground floor · Climate controlled"), then what a space is not ("Not drive-up",
// "Storage only"), then the rest. The list keeps Cubby's order; this only picks.
function phoneFirst(features, detail) {
  const said = detail.toLowerCase()
  const rank = (f) => (said.includes(f.toLowerCase()) ? 2 : /^(not|no)\b|only$/i.test(f) ? 1 : 0)
  const order = features.map((f, i) => ({ f, i, r: rank(f) })).sort((a, b) => a.r - b.r || a.i - b.i)
  return new Set(order.slice(0, PHONE_FEATURES).map((x) => x.i))
}

// The middle of a row: the special on this size, then what the space has.
function aboutFor(row) {
  const about = el('div', ABOUT)
  if (row.special) {
    const tag = el('p', SPECIAL)
    const name = el('span', 'offer')
    name.append(...offerNodes(row.special))
    tag.append(el('span', SPECIAL_MARK, 'Special'), name)
    about.append(tag)
  }
  if (row.features.length) {
    const list = el('ul', FEATURES)
    list.setAttribute('aria-label', `What this ${row.parking && !row.garage ? 'space' : 'unit'} has`)
    const shown = phoneFirst(row.features, row.detail || '')
    list.append(
      ...row.features.map((feature, i) => {
        const item = el('li', cx(FEATURE, !shown.has(i) && FEATURE_LATER))
        const tick = el('span', TICK, '✓')
        tick.setAttribute('aria-hidden', 'true')
        item.append(tick, el('span', '', feature))
        return item
      }),
    )
    about.append(list)
    if (row.features.length > PHONE_FEATURES) {
      list.id = `features-${row.id}`
      const more = el('button', MORE_FEATURES, 'All features')
      more.type = 'button'
      more.setAttribute('aria-expanded', 'false')
      more.setAttribute('aria-controls', list.id)
      more.addEventListener('click', () => {
        const open = list.classList.toggle('is-open')
        more.setAttribute('aria-expanded', String(open))
        more.textContent = open ? 'Fewer features' : 'All features'
      })
      about.append(more)
    }
  }
  return about
}

// "Only 2 left!", or "Only 1 left!".
const leftWords = (n) => `Only ${n} left!`

function actionFor(row, { phone, city }) {
  const cell = el('div', ACTION)
  if (row.left) cell.append(el('p', FEW_LEFT, leftWords(row.left)))
  const action = row.rentable ? el('a', cx(RENT, 'gap-1.5'), 'Rent') : el('a', button({ variant: 'ghost', size: 'sm' }), 'Call to rent')
  if (row.rentable) action.append(rentArrow())
  action.href = row.rentable ? rentHref(row.id) : `tel:${phone.replace(/[^\d+]/g, '')}`
  const what = row.garage ? 'enclosed garage' : row.parking ? 'space' : 'unit'
  action.setAttribute('aria-label', `${row.rentable ? 'Rent' : 'Call to rent'} a ${row.size} ${what} in ${city}${row.left ? `, ${leftWords(row.left).toLowerCase()}` : ''}`)
  cell.append(action)
  return cell
}

// The price as one phrase, for the line under the facility's name: a special always with how
// long it lasts and the regular rent after it, never as if it were the rent.
function priceWords(price) {
  if (!price) return ''
  const { rent, promo, months } = price
  return promo === null ? `${dollars(rent)} /mo` : `${dollars(promo)} /mo for ${months} ${months === 1 ? 'month' : 'months'}, then ${dollars(rent)}`
}

function rowFor(row, context) {
  const item = el('li', cx(ROW, row.special && 'on-special'))
  item.dataset.unit = row.id
  // For src/scripts/facility-page.js, which finds the size a visitor looked at.
  item.dataset.size = row.size
  item.dataset.price = priceWords(row.price)
  item.dataset.kind = row.parking ? 'space' : 'unit'
  item.dataset.measure = String(row.parking ? row.depth : row.width * row.depth)
  item.dataset.sizeKey = row.parking ? `p${row.depth}` : [row.width, row.depth].sort((a, b) => a - b).join('x')
  item.dataset.collections = JSON.stringify(row.collections)
  // For src/scripts/special-pick.js, which finds the sizes a special is on.
  if (row.special) item.dataset.special = row.special.name
  const words = el('div', 'row-words grid min-w-0 gap-1')
  words.append(el('p', SIZE, row.size), el('p', DETAIL, row.detail))
  const name = el('div', NAME)
  const icon = iconFor(row)
  if (icon) name.append(icon)
  name.append(words)
  const money = el('div', MONEY)
  money.append(priceTag(row, context.feeWords), actionFor(row, context))
  item.append(name, aboutFor(row), money)
  return item
}

// Cubby's groupings as a row of filters: "All", then each of Cubby's own names. Picking one
// keeps the rows in it and hides the rest, and a whole list with nothing left in it. So nobody
// wonders where the other sizes went, the picked filter wears an x that takes it off, and a
// band under the row says in words that the list is filtered, with a button to show it all.
function filtersFor(names, listBox) {
  const bar = el('div', FILTERS)
  bar.setAttribute('role', 'group')
  bar.setAttribute('aria-label', 'Show a kind of space')
  const status = el('div')
  status.setAttribute('role', 'status')
  const band = el('div', FILTERED)
  const words = el('p')
  const showAll = el('button', SHOW_ALL, 'Show all sizes')
  showAll.type = 'button'
  showAll.addEventListener('click', () => show(''))
  band.append(words, showAll)
  band.hidden = true
  status.append(band)
  const show = (name) => {
    for (const button of bar.children) {
      button.setAttribute('aria-pressed', String(button.dataset.filter === name))
      button.classList.toggle('on', button.dataset.filter === name)
    }
    for (const block of listBox.querySelectorAll('[data-live-block]')) {
      let shown = 0
      for (const row of block.querySelectorAll('.live-row')) {
        row.hidden = name !== '' && !JSON.parse(row.dataset.collections).includes(name)
        if (!row.hidden) shown++
      }
      block.hidden = shown === 0
    }
    band.hidden = name === ''
    words.replaceChildren('Showing only ', el('b', 'font-bold', name), '. The other sizes are hidden.')
  }
  for (const name of ['', ...names]) {
    const button = el('button', FILTER, name || 'All')
    button.type = 'button'
    button.dataset.filter = name
    button.setAttribute('aria-pressed', String(name === ''))
    button.classList.toggle('on', name === '')
    // The picked filter's x: a second click on it shows every size again.
    if (name) {
      const x = el('span', FILTER_X, '×')
      x.setAttribute('aria-hidden', 'true')
      button.append(x)
    }
    button.addEventListener('click', () => show(name && button.classList.contains('on') ? '' : name))
    bar.append(button)
  }
  return [bar, status]
}

function listFor(title, note, rows, context) {
  const block = el('div', 'grid')
  block.dataset.liveBlock = ''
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
    const { units, spaces, collections } = withGarages(liveRows(await response.json(), fee), JSON.parse(box.dataset.garages || '[]'))
    if (units.length + spaces.length === 0) return fail()
    const city = box.closest('section')?.querySelector('h2')?.textContent.replace(/^Sizes and prices in /, '') || ''
    const context = { feeWords: `+ ${adminFee}`, phone: box.dataset.phone || '', city }
    const lists = [
      units.length && listFor('Storage units', 'Width × depth in feet. Sizes are approximate.', units, context),
      spaces.length && listFor('RV, boat and vehicle parking', 'By the longest vehicle a space takes, bumper to hitch.', spaces, context),
    ].filter(Boolean)
    if (box.dataset.lead === 'parking') lists.reverse()
    // A facility with one grouping, or none, needs no filters.
    keepPlace(() => listBox.replaceChildren(...(collections.length > 1 ? filtersFor(collections, listBox) : []), ...lists))
    listBox.setAttribute('aria-busy', 'false')
    document.dispatchEvent(new CustomEvent('gs:units'))
  } catch {
    fail()
  } finally {
    clearTimeout(timer)
  }
}

document.querySelectorAll('[data-live-units]').forEach(load)
