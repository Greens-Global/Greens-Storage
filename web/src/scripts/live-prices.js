// Cubby's live rates and specials for the pages that list every facility (home and
// locations). The pages are built with the snapshot in src/data/inventory.js; this reads
// each facility from Cubby's storefront (the same answer the facility pages' unit lists
// use, checked by the same rule in src/lib/cubbyUnits.js) and puts the live figures in
// their place:
//   [data-live-from="<slug>"]     "From $84 a month" in the home page's list
//   [data-live-offer="<slug>"]    "Storage units from $79 · Vehicle parking from ..." on a card
//   [data-live-special="<slug>"]  each special in Cubby's words with its sizes (hidden without one)
//   [data-live-deals="<slug>"]    the sizes on special as prices: regular rent crossed out, the
//                                 special rent under it (src/scripts/deals.js; hidden without one)
//   [data-live-special-tag="<slug>"]  a short "Special" tag, on a facility's photo card
// and in GS.locations for the map's pins and preview cards, then tells the map with a
// "gs:prices" event. A rate Cubby does not send (or that cannot be proved) keeps the
// snapshot's figure; with no key, or no answer, the page stays as built.
import { ADMIN_FEE, adminFeeLine } from '../data/brand.js'
import { cleanCubbyKey } from '../lib/cubby.js'
import { dollars, facilitySummary } from '../lib/cubbyUnits.js'
import { offerNodes } from '../lib/offer.js'
import { priceLines, specialParts } from '../lib/priceLines.js'
import { dealStrip } from './deals.js'
import { GS } from './gs.js'
import { keepPlace } from './keep-place.js'

const API = 'https://api.cubbystorage.com/sf'
// After this long the snapshot's prices simply stay.
const WAIT_MS = 10000

// "$1,100" or "$499.50" → cents.
const toCents = (text) => (text ? Math.round(Number(text.replace(/[$,]/g, '')) * 100) : null)

async function summaryOf(l, key, signal) {
  if (!l.cubbyId) return null
  const response = await fetch(`${API}/facilities/${encodeURIComponent(l.cubbyId)}`, { headers: { Authorization: `Bearer ${key}` }, signal })
  return response.ok ? facilitySummary(await response.json(), ADMIN_FEE * 100) : null
}

// One facility's prices with Cubby's figures where it has them.
function withLive(prices, live) {
  if (!live) return prices
  const units = live.units != null ? dollars(live.units) : prices.units
  const vehicles = live.vehicles != null ? dollars(live.vehicles) : prices.vehicles
  const parts = { ...prices, units, vehicles }
  const cents = [units, vehicles].map(toCents).filter((c) => c != null)
  const lines = priceLines(parts)
  return { ...parts, from: cents.length ? dollars(Math.min(...cents)) : null, lines, fee: lines.length ? adminFeeLine : '', specials: live.specials, deals: live.deals }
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

function paint(locations) {
  for (const { slug, prices: p } of locations) {
    each('data-live-from', slug, (el) => (el.textContent = p.from ? `From ${p.from} a month` : ''))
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
    GS.locations = list.map((l, i) => ({ ...l, prices: withLive(l.prices, live[i]) }))
    keepPlace(() => paint(GS.locations))
    document.dispatchEvent(new CustomEvent('gs:prices'))
  } finally {
    clearTimeout(timer)
  }
}

load()
