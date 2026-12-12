// Locations page: filter the cards by city/ZIP and storage type without a reload,
// keep the address in sync, and keep the map showing only what is listed. The page
// is the same static file for everyone, so the filters in the address
// (/locations/?q=temecula&type=rv-boat&size=10x10) are read and applied here.
import { milesText } from '../lib/nearby.js'
import { findSize } from '../lib/units.js'
import { GS } from './app.js'
import { createMap } from './map.js'
import { FAR_MILES } from './search.js'

// Arriving from a search: wait for the door to lift off the new page before scrolling.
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

// The picture of the chosen size in the note (src/components/locations/SizeNote.jsx).
const SIZE_PICTURE = 'w-[72px] flex-none rounded-xl bg-white p-1'

// Shows the note for someone who picked a size in the size guide, and returns its
// dismiss link (null when the address names no size we know).
function showSizeNote(root, size) {
  const note = root.querySelector('[data-size-note]')
  if (!note || !size) return null
  // The picture is made here, not printed empty in the page: an image with no address
  // is not valid HTML.
  const picture = Object.assign(new Image(), { src: size.img, alt: '', className: SIZE_PICTURE })
  note.querySelector('[data-size-pic]').replaceChildren(picture)
  note.querySelector('[data-size-label]').textContent = size.kind === 'parking' ? `${size.label} parking space` : size.label
  note.hidden = false
  // Pressing Enter in the filter box reloads the page; this carries the size along.
  const keep = Object.assign(document.createElement('input'), { type: 'hidden', name: 'size', value: size.id })
  root.querySelector('form').append(keep)
  return note.querySelector('[data-size-dismiss]')
}

// The chosen size goes along to whichever facility is opened: /locations/temecula/?size=10x10.
function carrySize(cards, size) {
  cards.forEach((card) =>
    card.querySelectorAll('a[href^="/locations/"]').forEach((link) => {
      const url = new URL(link.href)
      url.searchParams.set('size', size.id)
      link.href = url.pathname + url.search
    }),
  )
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

// The line above the cards: what the search did, or nothing.
//   list      the facilities on show, after the storage type filter
//   typeName  the chosen storage type as its pill names it, or ''
function searchNote({ place, unmatched, query, list, typeName }) {
  // Nothing to list: the "no match" row says so in place of the cards, and offers all of them.
  if (!list.length) return ''
  if (place) {
    // From far away "nearest first" would mislead, so say how far the nearest one is.
    if (list[0].miles > FAR_MILES) return `Our nearest facility is ${esc(milesText(list[0].miles))} from <strong>${esc(place.name)}</strong>.`
    return `Nearest to <strong>${esc(place.name)}</strong> first.`
  }
  if (!unmatched) return ''
  const showing = list.length === 1 ? 'the one facility' : `all ${list.length}`
  return `No facility matches “${esc(query)}”. Showing ${showing}${typeName ? ` with ${esc(typeName)}` : ''}. Try a ZIP code or a town.`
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
  const typeName = pills.find((p) => p.dataset.filterType === type)?.textContent.trim() ?? ''
  const words = searchNote({ ...result, query: input.value.trim(), typeName })
  if (note) {
    note.innerHTML = words
    note.hidden = !words
  }
  empty.hidden = list.length > 0
  clear.hidden = !input.value
  showOffers(cards, type)
  pills.forEach((p) => {
    const on = p.dataset.filterType === type
    p.classList.toggle('on', on)
    p.setAttribute('aria-pressed', String(on))
  })
}

// The storage type a picked pill is about: vehicle parking for RV & Boat Storage, storage
// units for every other type, both when nothing is picked.
const VEHICLE_TYPES = new Set(['rv-boat'])
const offerFor = (type) => (!type ? '' : VEHICLE_TYPES.has(type) ? 'vehicles' : 'units')

// Each card's price line keeps only the half that answers the picked type, so someone
// looking for a unit is not shown RV garages, and the other way round. A card with only
// the other half keeps it: the facility is still listed, and says what it has.
function showOffers(cards, type) {
  const want = offerFor(type)
  cards.forEach((card) => {
    const halves = [...card.querySelectorAll('[data-offer]')]
    const keep = want && halves.some((h) => h.dataset.offer === want) ? want : ''
    halves.forEach((h) => (h.hidden = Boolean(keep) && h.dataset.offer !== keep))
    const sep = card.querySelector('[data-offer-sep]')
    if (sep) sep.hidden = Boolean(keep)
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

// The list and the map answer each other: pointing at a card, or tabbing into it, lights
// its pin, and pointing at a pin marks its card.
function linkCardsAndMap(cards, mapEl, locations, type) {
  if (!mapEl) return null
  const map = createMap(mapEl, {
    locations,
    type,
    onHover: (slug) => {
      cards.forEach((c) => c.classList.toggle('on', c.dataset.slug === slug))
      map.setActive(slug)
    },
  })
  cards.forEach((c) => {
    c.addEventListener('mouseenter', () => map.setActive(c.dataset.slug))
    c.addEventListener('mouseleave', () => map.setActive(null))
    c.addEventListener('focusin', () => map.setActive(c.dataset.slug))
    c.addEventListener('focusout', () => map.setActive(null))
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
  const size = findSize(params.get('size'))
  const dismissSize = showSizeNote(root, size)
  if (dismissSize) dismissSize.href = addressWith(input.value, type, 'size')
  if (size) carrySize(els.cards, size)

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
  const map = linkCardsAndMap(els.cards, root.querySelector('[data-map]'), first.list, type)

  // Runs after every change to the text or the chosen type.
  const apply = () => {
    const result = visible()
    showResults(els, result, type)
    // After a place search the map frames the nearest facility's area.
    map?.setLocations(result.list, { focus: result.place ? result.list[0]?.slug : null, type })
    history.replaceState(null, '', addressWith(input.value, type))
    if (dismissSize) dismissSize.href = addressWith(input.value, type, 'size')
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
