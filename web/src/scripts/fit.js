// "Find a space that fits" on the RV and boat page (src/components/types/FitFinder.jsx).
// The page already shows every facility's answer for a 30 ft vehicle; this redraws each
// lane and rewrites each sentence when the visitor picks a kind of vehicle or types a
// length. The rules are in src/lib/fit.js, the same ones the page was printed with. Once
// Cubby answers (src/scripts/live-prices.js says so with "gs:prices"), a facility's lane and
// prices come from the spaces open to rent right now.
import { CHIP, answerFor, fitLabel, lanePart, summaryFor } from '../lib/fit.js'
import { GS } from './gs.js'

const el = (tag, className, text) => Object.assign(document.createElement(tag), { className: className ?? '', textContent: text ?? '' })

// The same as Options in FitFinder.jsx: a chip per kind of space, or the sentence.
function optionChips(answer) {
  if (!answer.fits) return el('p', 'text-[15px] text-slate', answer.text)
  const list = el('ul', 'flex flex-wrap gap-2')
  list.setAttribute('aria-label', answer.text)
  for (const o of answer.options) {
    const chip = el('li', CHIP)
    chip.append(el('span', 'text-slate', `${o.kind} · ${o.size}`))
    if (o.price) chip.append(el('strong', 'font-semibold', `${o.price}/mo`))
    list.append(chip)
  }
  return list
}

// The facilities with Cubby's spaces in place of the saved ones, where Cubby answered.
function withLive(facilities) {
  const figures = new Map((GS.locations ?? []).map((l) => [l.slug, l.figures]))
  return facilities.map((f) => (figures.get(f.slug) ? { ...f, ...figures.get(f.slug).fit, live: true } : f))
}

function render(form, length) {
  const facilities = withLive(JSON.parse(form.dataset.facilities))
  document.querySelector('[data-fit-title]').textContent = `Spaces for a ${length} ft vehicle`
  document.querySelector('[data-fit-summary]').textContent = summaryFor(facilities, length)
  for (const facility of facilities) {
    const row = document.querySelector(`[data-fit-results] [data-slug="${facility.slug}"]`)
    if (!row) continue
    const answer = answerFor(facility, length)
    row.dataset.fits = String(answer.fits)
    row.dataset.exact = String(answer.space === length)
    row.querySelector('[data-fit-tag]').textContent = fitLabel(answer, length)
    row.querySelector('[data-fit-space]').style.width = lanePart(answer.space)
    row.querySelector('[data-fit-vehicle]').style.width = `calc(${lanePart(length)} - 8px)`
    row.querySelector('[data-fit-vehicle-label]').textContent = `${length} ft`
    row.querySelector('[data-fit-text]').replaceChildren(optionChips(answer))
  }
}

const form = document.querySelector('[data-fit]')
if (form) {
  const min = Number(form.dataset.min)
  const max = Number(form.dataset.max)
  const kind = form.elements.kind
  const input = form.elements.feet
  // A length past the form's range still gets an answer: every facility then says how long
  // its longest space is, rather than the list keeping the answer for the last length.
  const update = () => {
    const length = Math.round(Number(input.value))
    if (Number.isFinite(length) && length >= min && length <= max * 3) render(form, length)
  }
  kind.addEventListener('change', () => {
    input.value = kind.value
    update()
  })
  input.addEventListener('input', update)
  document.addEventListener('gs:prices', update)
  form.addEventListener('submit', (event) => event.preventDefault())
}
