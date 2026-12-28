// Cubby's live rates and specials for every page that shows a "from" price outside a
// facility's own price list. With a Cubby key those pages are printed with no price at all
// (12/28/2026: the saved ones went out of date); this reads each facility from Cubby's
// storefront (the same answer the facility pages' unit lists use, checked by the same rule in
// src/lib/cubbyUnits.js, worked out in src/lib/liveFigures.js) and puts the figures in:
//   [data-live-top="<slug>"]      "Storage units from $79 a month. ..." at the top of a facility page
//   [data-live-cost="<slug>"]     the first sentence of its "How much does storage cost?" answer
//   [data-live-options="<slug>"]  "(from $84 a month)" on each size group of its request form
//   [data-live-rate="<kind>"]     one rate in a card or a table (src/components/LiveRate.jsx)
//   [data-live-fit="<feet>"]      a vehicle's closest open space, in the size guide's table
//   [data-live-from="<slug>"]     "From $84 a month" in the home page's list
//   [data-live-offer="<slug>"]    "Storage units from $79 · Vehicle parking from ..." on a card
//   [data-live-special="<slug>"]  each special in Cubby's words with its sizes (hidden without one)
//   [data-live-deals="<slug>"]    the sizes on special as prices: regular rent crossed out, the
//                                 special rent under it (src/scripts/deals.js; hidden without one)
//   [data-live-special-tag="<slug>"]  a short "Special" tag, on a facility's photo card
// and in GS.locations for the map's pins and preview cards and the RV fit finder, then tells
// them with a "gs:prices" event. Where Cubby has nothing open to rent, or does not answer, the
// words the page was printed with stay, without a price. Until then those places
// (.live-slot in src/styles/global.css) are blank.
import { ADMIN_FEE, adminFeeLine } from '../data/brand.js'
import { cleanCubbyKey } from '../lib/cubby.js'
import { dollars, facilitySummary } from '../lib/cubbyUnits.js'
import { closestSpace, liveFigures, lowestAcross } from '../lib/liveFigures.js'
import { offerNodes } from '../lib/offer.js'
import { costWords, facilityLine, groupOption, priceLines, specialParts } from '../lib/priceLines.js'
import { dealStrip } from './deals.js'
import { GS } from './gs.js'
import { keepPlace } from './keep-place.js'

const API = 'https://api.cubbystorage.com/sf'
// After this long the pages stay without prices.
const WAIT_MS = 10000
const FULL = 'Full right now'

// A rent in cents as words, or null when there is none.
const priceText = (cents) => (cents == null ? null : dollars(cents))

async function summaryOf(l, key, signal) {
  if (!l.cubbyId) return null
  const response = await fetch(`${API}/facilities/${encodeURIComponent(l.cubbyId)}`, { headers: { Authorization: `Bearer ${key}` }, signal })
  if (!response.ok) return null
  const data = await response.json()
  const { specials, deals } = facilitySummary(data, ADMIN_FEE * 100)
  return { specials, deals, figures: liveFigures(data, ADMIN_FEE * 100, l.garages) }
}

// The only vehicle storage with a price right now is an enclosed garage.
const garagesOnly = (rates) => rates.spaces == null && rates.garages != null

// One facility's prices with Cubby's in them. A kind with no price right now is still named.
function withLive(prices, live) {
  if (!live) return prices
  const { rates } = live.figures
  const [units, vehicles] = [rates.units, rates.vehicles].map(priceText)
  const vehicleKind = garagesOnly(rates) ? 'RV garages' : 'Vehicle parking'
  const parts = { ...prices, units, vehicles, vehicleLabel: vehicles ? vehicleKind : prices.vehicleLabel }
  const cents = [rates.units, rates.vehicles].filter((c) => c != null)
  return {
    ...parts,
    from: cents.length ? dollars(Math.min(...cents)) : null,
    // The rate each storage type's pins show (src/scripts/map.js).
    byType: { 'rv-boat': vehicles, 'drive-up': priceText(rates['drive-up']), 'climate-controlled': priceText(rates['climate-controlled']), commercial: units },
    lines: priceLines(parts),
    fee: cents.length ? adminFeeLine : '',
    specials: live.specials,
    deals: live.deals,
  }
}

// A facility's specials as cards (.special-card in src/styles/facility.css): the offer in
// Cubby's words, the discount largest, then the sizes it is on. Each is a button that leads to
// those sizes in the list below (src/scripts/special-pick.js). Built as text: nothing Cubby
// sends is read as markup.
const CARD = 'special-card grid size-full grid-cols-[auto_1fr_auto] content-center items-center rounded-card border-2 border-lime bg-lime-wash text-left font-semibold leading-[1.3] text-ink transition-colors hover:bg-white'
const DISCOUNT = 'font-display font-extrabold uppercase leading-none tracking-[-0.03em] whitespace-nowrap'
const ARROW = 'special-arrow grid size-8 place-items-center rounded-full bg-lime'
// Up to this many are large, in one column; more are smaller, in two.
const LARGE_CARDS = 2
function specialCards(specials) {
  const make = (tag, className, text) => Object.assign(document.createElement(tag), { className, textContent: text ?? '' })
  return specials.map((special) => {
    const card = make('button', CARD)
    card.type = 'button'
    card.dataset.pickSpecial = special.name
    card.append(...offerNodes(special), make('span', 'text-[0.9em] font-normal text-slate', ` ${specialParts([special])[0].sizes}`))
    card.querySelector('.offer-off')?.classList.add(...DISCOUNT.split(' '))
    // Only a large card has room for the arrow.
    if (specials.length <= LARGE_CARDS) {
      const arrow = make('span', ARROW, '↓')
      arrow.setAttribute('aria-hidden', 'true')
      card.append(arrow)
    }
    const item = make('li', '')
    item.append(card)
    return item
  })
}

const each = (attr, slug, fn) => document.querySelectorAll(`[${attr}="${CSS.escape(slug)}"]`).forEach(fn)

// A facility page's own prices: the line at its top, its cost answer and its request form.
function paintFacility({ slug, figures }) {
  if (!figures) return
  const { rates } = figures
  const [units, vehicles, spaces, garages] = [rates.units, rates.vehicles, rates.spaces, rates.garages].map(priceText)
  const top = facilityLine({ units, vehicles, garagesOnly: garagesOnly(rates) })
  const cost = costWords({ units, spaces, garages })
  if (top) each('data-live-top', slug, (el) => (el.textContent = top))
  if (cost) each('data-live-cost', slug, (el) => (el.textContent = `Right now, ${cost}.`))
  each('data-live-options', slug, (select) => {
    for (const option of select.querySelectorAll('[data-live-label]')) option.textContent = groupOption(option.dataset.liveLabel, priceText(rates[option.value]))
  })
}

// The rates that stand alone in a card or a table, each the lowest of one or more facilities.
function paintRates(locations) {
  const figures = new Map(locations.map((l) => [l.slug, l.figures ?? null]))
  for (const el of document.querySelectorAll('[data-live-rate]')) {
    const { rent, full } = lowestAcross(el.dataset.liveSlugs.split(' ').map((slug) => figures.get(slug) ?? null), el.dataset.liveRate)
    if (rent != null) el.textContent = el.dataset.liveText.replace('{}', () => dollars(rent))
    else if (full) el.textContent = FULL
  }
  for (const row of document.querySelectorAll('[data-live-fit]')) {
    const { space, full } = closestSpace([...figures.values()], Number(row.dataset.liveFit))
    if (full) row.querySelector('[data-fit-rate]').textContent = FULL
    if (!space) continue
    row.querySelector('[data-fit-space-words]').textContent = `${space.length} ft space`
    row.querySelector('[data-fit-rate]').textContent = `${dollars(Math.round(space.from * 100))} /mo`
  }
}

function paint(locations) {
  locations.forEach(paintFacility)
  paintRates(locations)
  for (const { slug, prices: p } of locations) {
    if (p.from) each('data-live-from', slug, (el) => (el.textContent = `From ${p.from} a month`))
    each('data-live-offer', slug, (el) => (el.textContent = p.lines.join(' · ')))
    each('data-live-special', slug, (el) => {
      el.replaceChildren(...specialCards(p.specials))
      for (const name of ['is-many', 'grid-cols-2']) el.classList.toggle(name, p.specials.length > LARGE_CARDS)
      el.hidden = !p.specials.length
    })
    each('data-live-deals', slug, (el) => {
      const deals = p.deals ?? []
      el.replaceChildren(...(deals.length ? [dealStrip(deals)] : []))
      el.hidden = !deals.length
    })
    each('data-live-special-tag', slug, (el) => {
      el.textContent = p.specials.length > 1 ? 'Specials' : 'Special'
      el.hidden = !p.specials.length
    })
  }
}

async function load() {
  const key = cleanCubbyKey(import.meta.env.PUBLIC_CUBBY_KEY)
  const list = GS.locations || []
  if (!key || !list.length) return
  const stop = new AbortController()
  const timer = setTimeout(() => stop.abort(), WAIT_MS)
  try {
    const answers = await Promise.allSettled(list.map((l) => summaryOf(l, key, stop.signal)))
    const live = answers.map((a) => (a.status === 'fulfilled' ? a.value : null))
    if (!live.some(Boolean)) return
    GS.locations = list.map((l, i) => ({ ...l, prices: withLive(l.prices, live[i]), figures: live[i]?.figures ?? null }))
    keepPlace(() => paint(GS.locations))
    document.dispatchEvent(new CustomEvent('gs:prices'))
  } finally {
    clearTimeout(timer)
  }
}

// Prices or not, the places kept blank for them are shown now.
load().finally(() => document.documentElement.classList.add('prices-in'))
