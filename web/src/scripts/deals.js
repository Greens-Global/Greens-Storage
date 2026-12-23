// A facility's specials as prices, the way a price tag shows a sale: the size, its regular
// rent crossed out, and the special rent under it with how long it lasts. Shown on the
// location cards, the home page's list and the map's preview card, in place of a sentence
// per special. The first three sizes are shown (two on the map's narrow card, which is
// all it has room for) and the rest are counted ("+2 more"); every one is on the
// facility's own page. Built as text nodes: nothing Cubby sends is markup.
//   deals  [{ size, parking, rent, promo, months }] in cents, from facilitySummary
import { dollars } from '../lib/cubbyUnits.js'

const SHOWN = 3
const SHOWN_COMPACT = 2
const STRIP = 'flex flex-wrap items-stretch gap-1.5'
const MARK = 'self-center rounded-full bg-special px-2 py-0.5 text-[10.5px] font-bold uppercase leading-[1.5] tracking-[0.05em] text-marigold'
const TILE = 'grid justify-items-center rounded-[10px] border border-marigold/60 bg-marigold/10 px-2.5 py-1 text-center leading-[1.25]'
const MORE = 'self-center pl-0.5 text-[12.5px] font-semibold text-slate'
// On the map's narrow preview card: the mark on a line of its own and two tags sharing
// the row under it.
const COMPACT = { strip: 'gap-1', tile: 'min-w-0 flex-1 px-1.5', now: 'text-[13px]', more: 'basis-full pt-0.5' }

const make = (tag, className, text) => Object.assign(document.createElement(tag), { className, textContent: text ?? '' })
const months = (n) => `${n} ${n === 1 ? 'month' : 'months'}`

function tile(deal, compact) {
  const box = make('span', compact ? `${TILE} ${COMPACT.tile}` : TILE)
  // Read as one sentence; the crossed-out price would otherwise be heard as the price.
  box.setAttribute('role', 'img')
  box.setAttribute('aria-label', `${deal.size}${deal.parking ? ' space' : ' unit'}: ${dollars(deal.promo)} a month for ${months(deal.months)}, regularly ${dollars(deal.rent)}`)
  const now = make('span', `${compact ? COMPACT.now : 'text-[14px]'} font-extrabold text-special`, dollars(deal.promo))
  now.append(make('span', 'text-[11px] font-semibold', '/mo'))
  box.append(make('span', 'text-[12.5px] font-bold text-ink', deal.size), make('s', 'text-[12px] text-slate', dollars(deal.rent)), now, make('span', 'text-[10.5px] text-slate', compact ? months(deal.months) : `for ${months(deal.months)}`))
  return box
}

//   compact  for a narrow card (the map's preview)
export function dealStrip(deals = [], { compact = false } = {}) {
  const strip = make('span', compact ? `${STRIP} ${COMPACT.strip}` : STRIP)
  const shown = compact ? SHOWN_COMPACT : SHOWN
  const rest = deals.length - shown
  const mark = make('span', MARK, deals.length > 1 ? 'Specials' : 'Special')
  // On the narrow card the mark has its own line: a full-width break follows it.
  strip.append(mark, ...(compact ? [make('span', 'basis-full')] : []), ...deals.slice(0, shown).map((deal) => tile(deal, compact)))
  if (rest > 0) strip.append(make('span', compact ? `${MORE} ${COMPACT.more}` : MORE, `+${rest} more ${rest === 1 ? 'size' : 'sizes'} on special`))
  return strip
}
