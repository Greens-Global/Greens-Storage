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
import { offerParts } from '../lib/offer.js'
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

// A facility's specials, one line each: the discount, the rest of Cubby's name for it, and the
// sizes it is on. Built as text: nothing Cubby sends is read as markup.
const OFFER = 'grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4'
const DISCOUNT = 'grid font-display text-[34px] font-extrabold leading-[0.95] tracking-[-0.03em] text-marigold'
function specialLine(special) {
  const make = (tag, className, text) => Object.assign(document.createElement(tag), { className, textContent: text ?? '' })
  const { off, parts } = offerParts(special)
  const line = make('span', OFFER)
  const words = make('span', off ? 'grid' : 'col-span-2 grid')
  words.append(...parts.map((text) => make('strong', 'text-[15.5px] font-bold leading-[1.35]', text)), make('span', 'pt-0.5 text-[13.5px] leading-[1.4] text-white/75', specialParts([special])[0].sizes))
  if (off) {
    const discount = make('strong', DISCOUNT)
    const [percent, word] = off.split(' ')
    discount.append(make('span', '', percent), ' ', make('span', 'text-[17px] tracking-[0.02em]', word))
    line.append(discount)
  }
  line.append(words)
  return line
}

const each = (attr, slug, fn) => document.querySelectorAll(`[${attr}="${CSS.escape(slug)}"]`).forEach(fn)

function paint(locations) {
  for (const { slug, prices: p } of locations) {
    each('data-live-from', slug, (el) => (el.textContent = p.from ? `From ${p.from} a month` : ''))
    each('data-live-offer', slug, (el) => (el.textContent = p.lines.join(' · ')))
    each('data-live-special', slug, (el) => {
      el.replaceChildren(...p.specials.map(specialLine))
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
