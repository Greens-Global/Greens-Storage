// "Find a space that fits" on the RV and boat page (src/components/types/FitFinder.jsx).
// The page already shows every facility's answer for a 30 ft vehicle; this redraws each
// lane and rewrites each sentence when the visitor picks a kind of vehicle or types a
// length. The rules are in src/lib/fit.js, the same ones the page was printed with.
import { answerFor, lanePart, summaryFor } from '../lib/fit.js'

function render(form, length) {
  const facilities = JSON.parse(form.dataset.facilities)
  document.querySelector('[data-fit-title]').textContent = `Spaces for a ${length} ft vehicle`
  document.querySelector('[data-fit-summary]').textContent = summaryFor(facilities, length)
  for (const facility of facilities) {
    const row = document.querySelector(`[data-fit-results] [data-slug="${facility.slug}"]`)
    if (!row) continue
    const answer = answerFor(facility, length)
    row.dataset.fits = String(answer.fits)
    row.querySelector('[data-fit-space]').style.width = lanePart(answer.space)
    row.querySelector('[data-fit-vehicle]').style.width = `calc(${lanePart(length)} - 6px)`
    row.querySelector('[data-fit-text]').textContent = answer.text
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
  form.addEventListener('submit', (event) => event.preventDefault())
}
