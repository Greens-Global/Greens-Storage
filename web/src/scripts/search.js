// Location search box (any <form data-search>): live results as you type, "Near me",
// and jumping straight to a single match. Without this script the form still works
// as a plain link to /locations/?q=…. Loaded on every page by app.js.
import { GS } from './gs.js'

const miles = ([a, b], [c, d]) => {
  const r = (x) => (x * Math.PI) / 180
  const h = Math.sin(r(c - a) / 2) ** 2 + Math.cos(r(a)) * Math.cos(r(c)) * Math.sin(r(d - b) / 2) ** 2
  return 3958.8 * 2 * Math.asin(Math.sqrt(h))
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

// Classes for the result rows, which are built as HTML strings below. The two icons
// come ready-made from the page (GS.icons), so the row styles them from outside: the
// pin at the start is green, and the arrow (class "go") slides in when the row is hovered.
const ROW =
  'flex w-full items-center gap-3 rounded-[14px] px-3.5 py-3 text-left [transition:background_0.25s] hover:bg-paper ' +
  '[&>svg:first-child]:flex-none [&>svg:first-child]:text-lime-deep ' +
  '[&_.go]:-translate-x-1.5 [&_.go]:opacity-0 [&_.go]:[transition:all_0.3s_var(--ease-brand)] hover:[&_.go]:translate-x-0 hover:[&_.go]:opacity-100'
const ROW_TEXT = 'grid flex-1'
const ROW_ADDRESS = 'text-[13px] text-slate'
const NO_MATCH = 'none block p-3.5 text-[15px] text-slate'
// Turns the "Near me" icon while the browser looks up the position.
const SPIN = 'animate-spin'

const resultRow = (l, icons) =>
  `<li><button type="button" class="${ROW}" data-url="${esc(l.url)}">${icons.mapPin || ''}` +
  `<span class="${ROW_TEXT}"><strong>Greens Storage ${esc(l.city)}</strong><small class="${ROW_ADDRESS}">${esc(l.address)}, ${esc(l.cityLine)}</small></span>` +
  `${icons.arrowRight || ''}</button></li>`

// Matches city, ZIP, region or a served town; shared with the locations page filter.
GS.findLocations = (query) => {
  const q = query.trim().toLowerCase()
  const all = GS.locations || []
  if (!q) return all
  return all.filter(
    (l) =>
      l.zip.startsWith(q) ||
      l.city.toLowerCase().includes(q) ||
      l.region.toLowerCase().includes(q) ||
      l.serves.some((s) => s.toLowerCase().includes(q)),
  )
}

document.querySelectorAll('[data-search]').forEach((form) => {
  const field = form.querySelector('.search-field')
  const input = form.querySelector('input[name=q]')
  const list = form.querySelector('.search-results')
  const msg = form.querySelector('.search-msg')
  const near = form.querySelector('[data-near-me]')
  const icons = GS.icons || {}
  let focus = false

  const render = () => {
    const q = input.value.trim()
    field.classList.toggle('focus', focus)
    if (!focus || !q) return (list.hidden = true)
    const results = GS.findLocations(q)
    list.innerHTML = results.length
      ? results.map((l) => resultRow(l, icons)).join('')
      : `<li class="${NO_MATCH}">No location matches “${esc(q)}”. Press Enter to see all.</li>`
    list.hidden = false
  }
  input.addEventListener('input', render)
  input.addEventListener('focus', () => ((focus = true), render()))
  // The list stays open while focus moves from the box to a result, so a result can be
  // reached with Tab; it closes once focus leaves the search form altogether.
  form.addEventListener('focusout', (e) => {
    if (form.contains(e.relatedTarget)) return
    setTimeout(() => ((focus = false), render()), 150)
  })
  // Enter or Space on a focused result (a click with no mouse press behind it).
  list.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-url]')
    if (b && e.detail === 0) GS.go(b.dataset.url)
  })
  list.addEventListener('mousedown', (e) => {
    const b = e.target.closest('button[data-url]')
    if (b) GS.go(b.dataset.url)
  })
  form.addEventListener('submit', (e) => {
    e.preventDefault()
    const q = input.value.trim()
    const results = q ? GS.findLocations(q) : []
    if (results.length === 1) return GS.go(results[0].url)
    GS.go(GS.locationsUrl + (q ? '?q=' + encodeURIComponent(q) : ''))
  })

  const say = (text) => {
    msg.textContent = text
    msg.hidden = !text
  }
  near?.addEventListener('click', () => {
    if (!navigator.geolocation) return say('Location is not available in this browser.')
    near.disabled = true
    near.querySelector('svg')?.classList.add(SPIN)
    near.querySelector('span').textContent = 'Locating…'
    say('')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const here = [coords.latitude, coords.longitude]
        const nearest = [...GS.locations].sort((a, b) => miles(here, a.coords) - miles(here, b.coords))[0]
        GS.go(nearest.url)
      },
      () => {
        near.disabled = false
        near.querySelector('svg')?.classList.remove(SPIN)
        near.querySelector('span').textContent = 'Near me'
        say('We could not get your location. Try a city or ZIP instead.')
      },
      { timeout: 8000 },
    )
  })
})
