// A special picked at the top of a facility's price list (the cards src/scripts/live-prices.js
// draws, each a button with data-pick-special): the page goes down to the first size with that
// special, and every size that has it is outlined (.is-picked in src/styles/facility.css), so
// nobody has to look for it (Neil, 12/23/2026). A filter that hides one of them is cleared.
import { GS } from './app.js'

// Room above the row for the facility's name at the top of the screen.
const ROW_CLEARANCE_PX = 96

const allRows = () => [...document.querySelectorAll('.live-row')]

const toList = () => GS.scrollTo(document.querySelector('[data-live-units]'), { offset: -ROW_CLEARANCE_PX })

function show(name) {
  const rows = allRows().filter((row) => row.dataset.special === name)
  // The cards and the list are two answers from Cubby, so a special can go in between: the
  // list itself is the next best place.
  if (!rows.length) return toList()
  if (rows.some((row) => row.hidden)) document.querySelector('[data-live-list] [data-filter=""]')?.click()
  for (const row of allRows()) row.classList.toggle('is-picked', rows.includes(row))
  // A screen reader, and the Tab key, carry on from the size the page went to.
  rows[0].tabIndex = -1
  rows[0].focus({ preventScroll: true })
  GS.scrollTo(rows[0], { offset: -ROW_CLEARANCE_PX })
}

// Picked before the list was there, or null.
let waitingFor = null

document.addEventListener('click', (event) => {
  const card = event.target.closest('[data-pick-special]')
  if (!card) return
  const { pickSpecial } = card.dataset
  if (!document.querySelector('[data-live-list][aria-busy="true"]')) return show(pickSpecial)
  // The cards can arrive before the list does: the page goes to its place at once, and to the
  // size when it is there. (If the list fails, the form and the phone are in that place.)
  waitingFor = pickSpecial
  toList()
})
document.addEventListener('gs:units', () => {
  if (waitingFor) show(waitingFor)
  waitingFor = null
})
