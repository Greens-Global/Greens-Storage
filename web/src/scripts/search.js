// Location search box (any <form data-search>): live results as you type, "Near me",
// and jumping straight to a single match. A California ZIP code or town lists the yards
// nearest first, with the miles to each. Without this script the form still works as a
// plain link to /locations/?q=…. Loaded on every page by app.js.
import { byDistance, miles, milesText, placeFor } from '../lib/nearby.js'
import { GS } from './gs.js'

// How many yards the drop-down lists for a place (the Locations page lists them all).
const NEAREST_SHOWN = 3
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
const HEADING = 'block px-3.5 pb-1 pt-2.5 text-[13px] font-semibold text-slate'
// Turns the "Near me" icon while the browser looks up the position.
const SPIN = 'animate-spin'

const resultRow = (l, icons) =>
  `<li><button type="button" class="${ROW}" data-url="${esc(l.url)}">${icons.mapPin || ''}` +
  `<span class="${ROW_TEXT}"><strong>Greens Storage ${esc(l.city)}</strong><small class="${ROW_ADDRESS}">` +
  (l.miles === undefined ? '' : `${esc(milesText(l.miles))} · `) +
  `${esc(l.address)}, ${esc(l.cityLine)}</small></span>` +
  `${icons.arrowRight || ''}</button></li>`

// The California ZIP codes and towns, fetched once, the first time someone searches.
// GS.places is undefined until the file has been read, then the places, or null when
// it cannot be read: the search then matches names only.
let placesLoad = null
GS.loadPlaces = () =>
  (placesLoad ||= fetch('/data/ca-places.json')
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null)
    .then((places) => (GS.places = places)))

// What a search finds: { place, list }. A ZIP code or town (once the places are loaded)
// gives every location, nearest first, each with its `miles`; anything else is matched
// by name and `place` is null. Shared with the locations page filter.
GS.searchLocations = (query) => {
  const place = placeFor(query, GS.places)
  if (place) return { place, list: byDistance(GS.locations || [], place.coords) }
  return { place: null, list: GS.findLocations(query) }
}

// Matches city, ZIP, region or a served town.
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
  // The full placeholder ("…, e.g. Temecula or 92026") is cut off on a phone.
  if (input.dataset.shortPlaceholder && window.matchMedia('(max-width: 600px)').matches) {
    input.placeholder = input.dataset.shortPlaceholder
  }

  const render = () => {
    const q = input.value.trim()
    field.classList.toggle('focus', focus)
    if (!focus || !q) return (list.hidden = true)
    const { place, list: results } = GS.searchLocations(q)
    if (place) {
      list.innerHTML =
        `<li class="${HEADING}">Nearest to ${esc(place.name)}</li>` +
        results
          .slice(0, NEAREST_SHOWN)
          .map((l) => resultRow(l, icons))
          .join('')
    } else {
      list.innerHTML = results.length
        ? results.map((l) => resultRow(l, icons)).join('')
        : `<li class="${NO_MATCH}">No location matches “${esc(q)}”. Try a ZIP code, or press Enter to see all.</li>`
    }
    list.hidden = false
  }
  input.addEventListener('input', render)
  input.addEventListener('focus', () => {
    focus = true
    render()
    GS.loadPlaces().then(render)
  })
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
  // A place goes to the list, nearest first; a name that matches one yard goes
  // straight to it.
  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    const q = input.value.trim()
    if (q) await GS.loadPlaces()
    const { place, list: results } = q ? GS.searchLocations(q) : { place: null, list: [] }
    if (!place && results.length === 1) return GS.go(results[0].url)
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
