// "Find a unit that fits" on the self-storage page (src/components/types/UnitFinder.jsx).
// The page is printed with each facility's answer for a one-bedroom home from the snapshot;
// this redraws every lane and sentence when the visitor picks what they are storing or a
// size, and once Cubby answers it swaps in each facility's live units: the price to the
// cent, the special on that unit and a Rent button straight to the checkout. The rules
// are in src/lib/unitFit.js; Cubby's figures are checked by src/lib/cubbyUnits.js first.
// Everything from Cubby is put on the page as text, never as markup.
import { ADMIN_FEE } from '../data/brand.js'
import { cleanCubbyKey } from '../lib/cubby.js'
import { liveRows, rentHref } from '../lib/cubbyUnits.js'
import { button, cx } from '../lib/ui.js'
import { answerFor, fitLabel, lanePart, needFor, sizeText, summaryFor } from '../lib/unitFit.js'
import { rentArrow } from './rent-arrow.js'

const API = 'https://api.cubbystorage.com/sf'
const WAIT_MS = 10000
const LINK = 'text-[14.5px] font-semibold text-lime-deep underline-offset-4 hover:underline'
const SPECIAL = 'inline-flex items-center gap-2 rounded-full bg-lime px-3 py-1 text-[13px] font-bold leading-[1.3] text-ink'
const MARK = 'rounded-full bg-ink px-1.5 py-px text-[10px] font-bold uppercase tracking-[0.05em] text-lime'

const el = (tag, className, text) => Object.assign(document.createElement(tag), { className: className ?? '', textContent: text ?? '' })

// Under the sentence: the special on the unit, then Rent (live) and the facility's sizes.
function actionFor(facility, answer) {
  const unit = answer.unit
  if (!unit) return []
  const parts = []
  if (unit.special) {
    const tag = el('span', SPECIAL)
    tag.append(el('span', MARK, 'Special'), unit.special)
    parts.push(tag)
  }
  if (unit.id) {
    const rent = el('a', cx(button({ size: 'sm' }), 'gap-2'))
    rent.href = rentHref(unit.id)
    rent.setAttribute('aria-label', `Rent a ${sizeText(unit.w, unit.d)} unit in ${facility.city}`)
    rent.append('Rent', rentArrow())
    parts.push(rent)
  }
  const sizes = el('a', LINK, `See sizes and prices in ${facility.city}`)
  sizes.href = `${facility.url}#units`
  parts.push(sizes)
  return parts
}

function render(facilities, need) {
  document.querySelector('[data-unit-title]').textContent = `Units for ${need.label.toLowerCase()}`
  document.querySelector('[data-unit-summary]').textContent = summaryFor(facilities, need)
  for (const facility of facilities) {
    const row = document.querySelector(`[data-unit-results] [data-slug="${CSS.escape(facility.slug)}"]`)
    if (!row) continue
    const answer = answerFor(facility, need)
    row.dataset.fits = String(answer.fits)
    row.dataset.exact = String(answer.area === need.w * need.d)
    row.querySelector('[data-unit-tag]').textContent = fitLabel(answer, need)
    row.querySelector('[data-unit-box]').style.width = lanePart(answer.area)
    row.querySelector('[data-unit-need]').style.width = `calc(${lanePart(need.w * need.d)} - 8px)`
    row.querySelector('[data-unit-need-label]').textContent = sizeText(need.w, need.d)
    row.querySelector('[data-unit-text]').textContent = answer.text
    row.querySelector('[data-unit-action]').replaceChildren(...actionFor(facility, answer))
  }
}

// A facility's live units in the finder's shape, or null when Cubby did not answer: then its
// sizes stay as printed. One whose price cannot be proved is there without it.
async function liveUnits(facility, key, signal) {
  if (!facility.cubbyId) return null
  const response = await fetch(`${API}/facilities/${encodeURIComponent(facility.cubbyId)}`, { headers: { Authorization: `Bearer ${key}` }, signal })
  if (!response.ok) return null
  const { units } = liveRows(await response.json(), ADMIN_FEE * 100)
  return units.map((r) => ({
    w: r.width,
    d: r.depth,
    rent: r.price ? r.price.rent / 100 : null,
    promo: r.price?.promo == null ? null : r.price.promo / 100,
    months: r.price?.months ?? null,
    special: r.special?.name ?? null,
    id: r.rentable ? r.id : null,
  }))
}

// A facility with Cubby's units in place of the printed ones. One that has storage units, none
// of them open to rent, is full; one that never had any stays vehicle parking.
const withUnits = (facility, units) => ({ ...facility, live: true, units, full: units.length === 0 && facility.units.length > 0 })

async function goLive(facilities) {
  const key = cleanCubbyKey(import.meta.env.PUBLIC_CUBBY_KEY)
  if (!key) return facilities
  const stop = new AbortController()
  const timer = setTimeout(() => stop.abort(), WAIT_MS)
  try {
    const answers = await Promise.allSettled(facilities.map((f) => liveUnits(f, key, stop.signal)))
    return facilities.map((f, i) => (answers[i].status === 'fulfilled' && answers[i].value ? withUnits(f, answers[i].value) : f))
  } finally {
    clearTimeout(timer)
  }
}

const form = document.querySelector('[data-unit-fit]')
if (form) {
  let facilities = JSON.parse(form.dataset.facilities)
  const needSelect = form.elements.need
  const sizeSelect = form.elements.size
  const current = () => needFor(sizeSelect.value)
  // The two lists name the same sizes, so a choice in either moves the other.
  needSelect.addEventListener('change', () => {
    sizeSelect.value = needSelect.value
    render(facilities, current())
  })
  sizeSelect.addEventListener('change', () => {
    needSelect.value = sizeSelect.value
    render(facilities, current())
  })
  form.addEventListener('submit', (event) => event.preventDefault())
  render(facilities, current())
  goLive(facilities).then((live) => {
    facilities = live
    render(facilities, current())
  })
}
