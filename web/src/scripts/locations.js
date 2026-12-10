// Locations page: filter the cards by city/ZIP and storage type without a reload,
// keep the address in sync, and keep the map showing only what is listed. The page
// is the same static file for everyone, so the filters in the address
// (/locations/?q=temecula&type=rv-boat&size=10x10) are read and applied here.
import { milesText } from '../lib/nearby.js'
import { findSize } from '../lib/units.js'
import { GS, ScrollTrigger } from './app.js'
import { createMap } from './map.js'

// Arriving from a search: wait for the page-change door to lift before scrolling.
const RESULTS_SCROLL_DELAY_MS = 450
// Further down than this, the visitor has already scrolled; leave the page where it is.
const AT_TOP_PX = 50

// "RV Boat!" → "rvboat": a type in the address can only be a storage type's slug.
const toSlug = (text) => (text ?? '').toLowerCase().replace(/[^a-z0-9-]/g, '')

// This page's address with the current filters; `drop` names a parameter to leave out.
function addressWith(q, type, drop) {
  const url = new URL(location.href)
  q ? url.searchParams.set('q', q) : url.searchParams.delete('q')
  type ? url.searchParams.set('type', type) : url.searchParams.delete('type')
  if (drop) url.searchParams.delete(drop)
  return url
}

// Shows the note for someone who picked a size in the size guide, and returns its
// dismiss link (null when the address names no size we know).
function showSizeNote(root, sizeId) {
  const note = root.querySelector('[data-size-note]')
  const size = findSize(sizeId)
  if (!note || !size) return null
  note.querySelector('[data-size-img]').src = size.img
  note.querySelector('[data-size-label]').textContent = size.kind === 'parking' ? `${size.label} parking space` : size.label
  note.hidden = false
  // Pressing Enter in the filter box reloads the page; this carries the size along.
  const keep = Object.assign(document.createElement('input'), { type: 'hidden', name: 'size', value: size.id })
  root.querySelector('form').append(keep)
  return note.querySelector('[data-size-dismiss]')
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

// The line above the cards: what the search did, or nothing.
function searchNote({ place, unmatched, query, count }) {
  if (place) return `Nearest to <strong>${esc(place.name)}</strong> first.`
  if (unmatched) return `No location matches “${esc(query)}”. Showing all ${count}. Try a ZIP code or a town.`
  return ''
}

// Shows the cards on the list (nearest first after a place search, with their miles),
// the note above them, the "no match" row when a type leaves none, the clear button
// when there is text to clear, and which pill is on.
function showResults({ cards, empty, clear, pills, input, note }, result, type) {
  const { list } = result
  const order = new Map(list.map((l, i) => [l.slug, i]))
  cards.forEach((c) => {
    const i = order.get(c.dataset.slug)
    c.hidden = i === undefined
    // The list is a grid, so order moves a card without touching the HTML.
    c.style.order = result.place && i !== undefined ? String(i) : ''
    const milesEl = c.querySelector('[data-miles]')
    const l = list[i]
    if (milesEl) {
      milesEl.hidden = !(result.place && l)
      milesEl.textContent = result.place && l ? milesText(l.miles) : ''
    }
  })
  const words = searchNote({ ...result, query: input.value.trim(), count: list.length })
  if (note) {
    note.innerHTML = words
    note.hidden = !words
  }
  empty.hidden = list.length > 0
  clear.hidden = !input.value
  pills.forEach((p) => {
    const on = p.dataset.filterType === type
    p.classList.toggle('on', on)
    p.setAttribute('aria-pressed', String(on))
  })
}

// Each pill calls onPick with its storage type when clicked.
function bindPills(pills, onPick) {
  pills.forEach((p) => {
    p.addEventListener('click', (e) => {
      e.preventDefault()
      onPick(p.dataset.filterType)
    })
    // They are announced as buttons, so Space toggles them like one (Enter already clicks).
    p.addEventListener('keydown', (e) => {
      if (e.key !== ' ') return
      e.preventDefault()
      p.click()
    })
  })
}

// Hovering a card lights its pin; hovering a pin marks its card and lights the pin.
function linkCardsAndMap(cards, mapEl, locations) {
  if (!mapEl) return null
  const map = createMap(mapEl, {
    locations,
    onHover: (slug) => {
      cards.forEach((c) => c.classList.toggle('on', c.dataset.slug === slug))
      map.setActive(slug)
    },
  })
  cards.forEach((c) => {
    c.addEventListener('mouseenter', () => map.setActive(c.dataset.slug))
    c.addEventListener('mouseleave', () => map.setActive(null))
  })
  return map
}

function init(root) {
  const els = {
    input: root.querySelector('[data-filter-q]'),
    clear: root.querySelector('[data-filter-clear]'),
    pills: [...root.querySelectorAll('[data-filter-type]')],
    cards: [...root.querySelectorAll('.loc-cards > li[data-slug]')],
    empty: root.querySelector('[data-empty]'),
    note: root.querySelector('[data-search-note]'),
  }
  const { input } = els
  const params = new URLSearchParams(location.search)
  input.value = params.get('q') ?? ''
  let type = toSlug(params.get('type'))
  const dismissSize = showSizeNote(root, params.get('size'))
  if (dismissSize) dismissSize.href = addressWith(input.value, type, 'size')

  // What to list: a place gives every location nearest first; a name gives its
  // matches, or every location (with a note) when nothing matches. Then the type.
  const ofType = (list) => list.filter((l) => !type || l.types.includes(type))
  const visible = () => {
    const query = input.value.trim()
    const { place, list } = GS.searchLocations(query)
    // Until the places have been read, an unknown word may still be a town: show every
    // location without the "no match" note rather than flash it.
    const unmatched = Boolean(query) && !place && list.length === 0
    if (unmatched && GS.places === undefined) return { place, unmatched: false, list: ofType(GS.locations) }
    return { place, unmatched, list: ofType(unmatched ? GS.locations : list) }
  }
  const first = visible()
  showResults(els, first, type)
  const map = linkCardsAndMap(els.cards, root.querySelector('[data-map]'), first.list)

  // Runs after every change to the text or the chosen type.
  const apply = () => {
    const result = visible()
    showResults(els, result, type)
    // After a place search the map frames the nearest yard's area.
    map?.setLocations(result.list, { focus: result.place ? result.list[0]?.slug : null })
    history.replaceState(null, '', addressWith(input.value, type))
    if (dismissSize) dismissSize.href = addressWith(input.value, type, 'size')
    // The page just changed height; anything pinned or measured needs to re-check.
    ScrollTrigger.refresh()
  }
  const clearFilters = ({ keepType }) => {
    input.value = ''
    if (!keepType) type = ''
    apply()
  }
  input.addEventListener('input', apply)
  // The ZIP codes and towns arrive after the page: re-run the search they can answer.
  GS.loadPlaces?.().then(() => input.value.trim() && apply())
  els.clear.addEventListener('click', () => {
    clearFilters({ keepType: true })
    input.focus()
  })
  bindPills(els.pills, (picked) => {
    type = picked === type ? '' : picked
    apply()
  })
  root.querySelector('[data-filter-reset]')?.addEventListener('click', (e) => {
    e.preventDefault()
    clearFilters({ keepType: false })
  })

  // Arriving from a search (?q=, ?type= or ?size=): bring the results up past the
  // page title instead of leaving them below the fold.
  const filtered = ['q', 'type', 'size'].some((k) => params.get(k))
  if (filtered && window.scrollY < AT_TOP_PX) setTimeout(() => GS.scrollTo(root), RESULTS_SCROLL_DELAY_MS)
}

const root = document.querySelector('[data-locations]')
if (root) init(root)
